package com.camsmaleo.scanner.viewmodel

import android.app.Application
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.camsmaleo.scanner.data.local.*
import com.camsmaleo.scanner.domain.ImageFilterProcessor
import com.camsmaleo.scanner.domain.PdfGenerator
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class ExportProgressState(
    val isExporting: Boolean = false,
    val currentPage: Int = 0,
    val totalPages: Int = 0,
    val lastExportedFile: File? = null,
    val errorMessage: String? = null
)

data class AppPreferencesState(
    val defaultPaperSize: PaperSize = PaperSize.A4,
    val defaultFilter: FilterMode = FilterMode.MAGIC_COLOR,
    val darkHybridTheme: Boolean = true
)

class ScannerViewModel(application: Application) : AndroidViewModel(application) {
    private val dao = AppDatabase.getInstance(application).documentDao()

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _selectedFolder = MutableStateFlow("Semua")
    val selectedFolder: StateFlow<String> = _selectedFolder.asStateFlow()

    private val _preferences = MutableStateFlow(AppPreferencesState())
    val preferences: StateFlow<AppPreferencesState> = _preferences.asStateFlow()

    private val _exportProgress = MutableStateFlow(ExportProgressState())
    val exportProgress: StateFlow<ExportProgressState> = _exportProgress.asStateFlow()

    val documents: StateFlow<List<DocumentEntity>> = combine(
        dao.observeAllDocuments(),
        _searchQuery,
        _selectedFolder
    ) { docs, query, folder ->
        docs.filter { doc ->
            val matchFolder = folder == "Semua" || doc.folder.equals(folder, ignoreCase = true)
            val matchQuery = query.isBlank() ||
                doc.title.contains(query, ignoreCase = true) ||
                doc.folder.contains(query, ignoreCase = true) ||
                doc.tagsCsv.contains(query, ignoreCase = true)
            matchFolder && matchQuery
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    fun onSearchQueryChange(query: String) {
        _searchQuery.value = query
    }

    fun selectFolder(folder: String) {
        _selectedFolder.value = folder
    }

    fun setDefaultPaperSize(size: PaperSize) {
        _preferences.update { it.copy(defaultPaperSize = size) }
    }

    fun setDefaultFilter(filter: FilterMode) {
        _preferences.update { it.copy(defaultFilter = filter) }
    }

    fun toggleDarkTheme(dark: Boolean) {
        _preferences.update { it.copy(darkHybridTheme = dark) }
    }

    fun observePages(docId: Long): Flow<List<DocumentPageEntity>> = dao.observePages(docId)

    fun clearExportState() {
        _exportProgress.value = ExportProgressState()
    }

    /**
     * Menyimpan seluruh URI hasil scan ML Kit secara lokal ke Context.filesDir + Room Database
     * dan langsung memproses filter default (Magic Color / B&W Sharp / Asli).
     */
    fun saveScannedPages(
        pageUris: List<Uri>,
        folder: String = "Umum",
        onSaved: (Long) -> Unit = {}
    ) {
        if (pageUris.isEmpty()) return
        viewModelScope.launch {
            val docId = withContext(Dispatchers.IO) {
                val ctx = getApplication<Application>()
                val now = System.currentTimeMillis()
                val stamp = SimpleDateFormat("dd MMM HH:mm", Locale("id", "ID")).format(Date(now))
                val docDir = File(ctx.filesDir, "documents/doc_$now").apply { mkdirs() }
                val prefs = _preferences.value

                val newDocId = dao.insertDocument(
                    DocumentEntity(
                        title = "Scan Camsmaleo $stamp",
                        folder = folder,
                        paperSize = prefs.defaultPaperSize.name,
                        pageCount = pageUris.size,
                        createdAt = now,
                        updatedAt = now
                    )
                )

                val pageEntities = mutableListOf<DocumentPageEntity>()
                pageUris.forEachIndexed { index, uri ->
                    val rawFile = File(docDir, "raw_$index.jpg")
                    val processedFile = File(docDir, "proc_$index.jpg")

                    ctx.contentResolver.openInputStream(uri)?.use { input ->
                        FileOutputStream(rawFile).use { output -> input.copyTo(output) }
                    }

                    if (rawFile.exists()) {
                        ImageFilterProcessor.processPageFile(
                            rawPath = rawFile.absolutePath,
                            outputPath = processedFile.absolutePath,
                            filter = prefs.defaultFilter,
                            rotationDegrees = 0
                        )
                        pageEntities.add(
                            DocumentPageEntity(
                                documentId = newDocId,
                                pageIndex = index,
                                rawFilePath = rawFile.absolutePath,
                                processedFilePath = processedFile.absolutePath,
                                filterMode = prefs.defaultFilter.name,
                                rotationDegrees = 0
                            )
                        )
                    }
                }

                if (pageEntities.isNotEmpty()) {
                    dao.insertPages(pageEntities)
                    dao.updateDocumentPageCount(newDocId, pageEntities.size, System.currentTimeMillis())
                }
                newDocId
            }
            onSaved(docId)
        }
    }

    fun renameDocument(doc: DocumentEntity, newTitle: String) {
        val clean = newTitle.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch(Dispatchers.IO) {
            dao.updateDocument(doc.copy(title = clean, updatedAt = System.currentTimeMillis()))
        }
    }

    fun mergeDocuments(docIds: List<Long>) {
        if (docIds.size < 2) return
        viewModelScope.launch(Dispatchers.IO) {
            val allPages = mutableListOf<DocumentPageEntity>()
            docIds.forEach { id ->
                allPages.addAll(dao.getPagesSync(id))
            }
            if (allPages.isEmpty()) return@launch

            val now = System.currentTimeMillis()
            val mergedDocId = dao.insertDocument(
                DocumentEntity(
                    title = "Gabungan PDF (${docIds.size} Dokumen)",
                    folder = _selectedFolder.value.takeUnless { it == "Semua" } ?: "Umum",
                    paperSize = _preferences.value.defaultPaperSize.name,
                    pageCount = allPages.size,
                    createdAt = now,
                    updatedAt = now
                )
            )
            val clonedPages = allPages.mapIndexed { idx, p ->
                p.copy(id = 0L, documentId = mergedDocId, pageIndex = idx)
            }
            dao.insertPages(clonedPages)
        }
    }

    fun deleteDocuments(docIds: List<Long>) {
        if (docIds.isEmpty()) return
        viewModelScope.launch(Dispatchers.IO) {
            dao.deleteDocumentsByIds(docIds)
        }
    }

    fun rotatePage(page: DocumentPageEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            val nextRot = (page.rotationDegrees + 90) % 360
            val mode = runCatching { FilterMode.valueOf(page.filterMode) }.getOrDefault(FilterMode.MAGIC_COLOR)
            ImageFilterProcessor.processPageFile(
                rawPath = page.rawFilePath,
                outputPath = page.processedFilePath,
                filter = mode,
                rotationDegrees = nextRot
            )
            dao.updatePage(page.copy(rotationDegrees = nextRot))
        }
    }

    fun deletePage(page: DocumentPageEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            val siblings = dao.getPagesSync(page.documentId)
            if (siblings.size <= 1) return@launch
            dao.deletePageById(page.id)
            dao.updateDocumentPageCount(page.documentId, siblings.size - 1, System.currentTimeMillis())
        }
    }

    fun applyFilterToAll(docId: Long, filter: FilterMode) {
        viewModelScope.launch(Dispatchers.IO) {
            val pages = dao.getPagesSync(docId)
            pages.forEach { page ->
                ImageFilterProcessor.processPageFile(
                    rawPath = page.rawFilePath,
                    outputPath = page.processedFilePath,
                    filter = filter,
                    rotationDegrees = page.rotationDegrees
                )
            }
            dao.applyFilterToAllPages(docId, filter.name)
        }
    }

    fun exportPdf(
        doc: DocumentEntity,
        paperSize: PaperSize,
        compression: CompressionLevel,
        onComplete: ((File) -> Unit)? = null
    ) {
        viewModelScope.launch {
            val pages = withContext(Dispatchers.IO) { dao.getPagesSync(doc.id) }
            if (pages.isEmpty()) {
                _exportProgress.value = ExportProgressState(errorMessage = "Dokumen belum memiliki halaman.")
                return@launch
            }
            _exportProgress.value = ExportProgressState(isExporting = true, currentPage = 0, totalPages = pages.size)

            try {
                val file = PdfGenerator.exportToCleanPdf(
                    context = getApplication(),
                    title = doc.title,
                    pages = pages,
                    paperSize = paperSize,
                    compression = compression,
                    onProgress = { cur, tot ->
                        _exportProgress.value = ExportProgressState(
                            isExporting = true,
                            currentPage = cur,
                            totalPages = tot
                        )
                    }
                )
                _exportProgress.value = ExportProgressState(
                    isExporting = false,
                    currentPage = pages.size,
                    totalPages = pages.size,
                    lastExportedFile = file
                )
                onComplete?.invoke(file)
            } catch (e: Exception) {
                _exportProgress.value = ExportProgressState(
                    isExporting = false,
                    errorMessage = e.message ?: "Gagal mengekspor PDF."
                )
            }
        }
    }

    fun buildSharePdfIntent(pdfFile: File): Intent {
        val ctx = getApplication<Application>()
        val uri = FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", pdfFile)
        return Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
    }
}
