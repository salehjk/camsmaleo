import type { AndroidSourceFile } from './androidCoreSource';

export const ANDROID_SCREEN_FILES: AndroidSourceFile[] = [
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/screens/SplashScreen.kt',
    category: 'Compose Screens',
    language: 'kotlin',
    summary: 'Layar Splash dengan siluet burung Maleo, tagline, dan kredit subtle "by guruceo" di bagian bawah',
    content: `package com.camsmaleo.scanner.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

@Composable
fun SplashScreen(onFinished: () -> Unit) {
    LaunchedEffect(Unit) {
        delay(1600L)
        onFinished()
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .padding(24.dp)
    ) {
        Column(
            modifier = Modifier.align(Alignment.Center),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Camsmaleo",
                style = MaterialTheme.typography.headlineMedium,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onBackground
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "Scan Cepat · Bersih · Tanpa Watermark",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        // Subtle Developer Credit di bagian paling bawah Splash Screen
        Text(
            text = "by guruceo",
            fontSize = 11.sp,
            color = Color(0xFF94A3B8),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = 12.dp)
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/screens/BerandaScreen.kt',
    category: 'Compose Screens',
    language: 'kotlin',
    summary: 'Layar Beranda dengan Search Bar real-time, Grid 2×4 pintasan cepat, dan daftar dokumen Terkini',
    content: `package com.camsmaleo.scanner.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.camsmaleo.scanner.data.local.DocumentEntity
import com.camsmaleo.scanner.viewmodel.ScannerViewModel

@Composable
fun BerandaScreen(
    viewModel: ScannerViewModel,
    onScanClick: () -> Unit,
    onOpenDocument: (Long) -> Unit,
    onShareDocument: (DocumentEntity) -> Unit
) {
    val query by viewModel.searchQuery.collectAsState()
    val docs by viewModel.documents.collectAsState()

    val shortcuts = listOf(
        "Scan" to Icons.Rounded.DocumentScanner,
        "Alat PDF" to Icons.Rounded.PictureAsPdf,
        "Impor Gambar" to Icons.Rounded.PhotoLibrary,
        "Impor File" to Icons.Rounded.UploadFile,
        "Kartu ID" to Icons.Rounded.Badge,
        "Tanda Tangani" to Icons.Rounded.Draw,
        "Scan Kode QR" to Icons.Rounded.QrCodeScanner,
        "Semua" to Icons.Rounded.Apps
    )

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 96.dp)
    ) {
        item {
            OutlinedTextField(
                value = query,
                onValueChange = viewModel::onSearchQueryChange,
                placeholder = { Text("Cari dokumen, folder, atau tag...") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            )
        }

        // Grid pintasan cepat 2 baris x 4 kolom
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                shortcuts.chunked(4).forEach { rowItems ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        rowItems.forEach { (label, icon) ->
                            ElevatedCard(
                                onClick = onScanClick,
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 12.dp, horizontal = 4.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Icon(icon, contentDescription = label, tint = MaterialTheme.colorScheme.primary)
                                    Spacer(modifier = Modifier.height(6.dp))
                                    Text(label, style = MaterialTheme.typography.labelSmall, maxLines = 1)
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            Text(
                text = "Terkini",
                style = MaterialTheme.typography.titleMedium,
                modifier = Modifier.padding(top = 8.dp)
            )
        }

        items(docs, key = { it.id }) { doc ->
            Card(
                onClick = { onOpenDocument(doc.id) },
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        Icons.Rounded.Description,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(doc.title, style = MaterialTheme.typography.titleMedium)
                        Text(
                            text = "\${doc.pageCount} hal · \${doc.paperSize} · \${doc.folder}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    IconButton(onClick = { onShareDocument(doc) }) {
                        Icon(Icons.Rounded.Share, contentDescription = "Bagikan")
                    }
                }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/screens/FileScreen.kt',
    category: 'Compose Screens',
    language: 'kotlin',
    summary: 'Manajemen folder lokal & multi-select untuk Gabung PDF, Hapus Massal, atau Bagikan',
    content: `package com.camsmaleo.scanner.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.camsmaleo.scanner.viewmodel.ScannerViewModel

@Composable
fun FileScreen(
    viewModel: ScannerViewModel,
    onOpenDocument: (Long) -> Unit
) {
    val folders = listOf("Semua", "Surat Tugas", "Kwitansi", "KTP/Identitas", "Umum")
    val activeFolder by viewModel.selectedFolder.collectAsState()
    val docs by viewModel.documents.collectAsState()
    val selectedIds = remember { mutableStateListOf<Long>() }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Text("Arsip Dokumen Lokal", style = MaterialTheme.typography.headlineMedium)
        Spacer(modifier = Modifier.height(12.dp))

        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(folders) { folder ->
                FilterChip(
                    selected = activeFolder == folder,
                    onClick = {
                        selectedIds.clear()
                        viewModel.selectFolder(folder)
                    },
                    label = { Text(folder) }
                )
            }
        }

        if (selectedIds.isNotEmpty()) {
            Spacer(modifier = Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    enabled = selectedIds.size >= 2,
                    onClick = {
                        viewModel.mergeDocuments(selectedIds.toList())
                        selectedIds.clear()
                    }
                ) {
                    Text("Gabung PDF (\${selectedIds.size})")
                }
                OutlinedButton(
                    onClick = {
                        viewModel.deleteDocuments(selectedIds.toList())
                        selectedIds.clear()
                    }
                ) {
                    Text("Hapus")
                }
                TextButton(onClick = { selectedIds.clear() }) { Text("Batal") }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(docs, key = { it.id }) { doc ->
                val isSelected = selectedIds.contains(doc.id)
                Card(
                    onClick = {
                        if (selectedIds.isNotEmpty()) {
                            if (isSelected) selectedIds.remove(doc.id) else selectedIds.add(doc.id)
                        } else {
                            onOpenDocument(doc.id)
                        }
                    },
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(modifier = Modifier.padding(14.dp)) {
                        Checkbox(
                            checked = isSelected,
                            onCheckedChange = { checked ->
                                if (checked) selectedIds.add(doc.id) else selectedIds.remove(doc.id)
                            }
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Column {
                            Text(doc.title, style = MaterialTheme.typography.titleMedium)
                            Text(
                                "\${doc.folder} · \${doc.pageCount} halaman",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/screens/AlatScreen.kt',
    category: 'Compose Screens',
    language: 'kotlin',
    summary: 'Tools Hub dengan tab kategori horizontal Scan | Impor | Konversi | Edit | Utilitas',
    content: `package com.camsmaleo.scanner.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun AlatScreen(onToolClick: (String) -> Unit) {
    val categories = listOf("Scan", "Impor", "Konversi", "Edit", "Utilitas")
    var selectedTab by remember { mutableIntStateOf(0) }

    val toolsByCategory = mapOf(
        0 to listOf("Kartu ID", "Ekstrak Teks (OCR)", "Pas Foto", "Buku", "Papan Tulis", "Stempel Waktu"),
        1 to listOf("Impor Gambar", "Impor PDF Lokal", "Batch Galeri"),
        2 to listOf("PDF ke Gambar", "Gambar ke PDF A4/F4"),
        3 to listOf("Gabung PDF", "Pisah PDF", "Kompres PDF", "Tanda Tangani"),
        4 to listOf("Scan Kode QR", "Cetak Dokumen")
    )

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Text("Alat Dokumen", style = MaterialTheme.typography.headlineMedium)
        Spacer(modifier = Modifier.height(12.dp))

        ScrollableTabRow(selectedTabIndex = selectedTab, edgePadding = 0.dp) {
            categories.forEachIndexed { index, title ->
                Tab(
                    selected = selectedTab == index,
                    onClick = { selectedTab = index },
                    text = { Text(title) }
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        val itemsList = toolsByCategory[selectedTab].orEmpty()
        LazyVerticalGrid(
            columns = GridCells.Fixed(2),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(itemsList) { toolName ->
                Card(
                    onClick = { onToolClick(toolName) },
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(toolName, style = MaterialTheme.typography.titleMedium)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            "100% Lokal · Tanpa Watermark",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/screens/SayaScreen.kt',
    category: 'Compose Screens',
    language: 'kotlin',
    summary: 'Pengaturan default A4/F4, filter default, switch tema Dark Hybrid/Light & footer subtle "by guruceo"',
    content: `package com.camsmaleo.scanner.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.camsmaleo.scanner.data.local.FilterMode
import com.camsmaleo.scanner.data.local.PaperSize
import com.camsmaleo.scanner.viewmodel.ScannerViewModel

@Composable
fun SayaScreen(viewModel: ScannerViewModel) {
    val prefs by viewModel.preferences.collectAsState()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Text("Pengaturan", style = MaterialTheme.typography.headlineMedium)

            Card(shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Ukuran Kertas Default", style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = prefs.defaultPaperSize == PaperSize.A4,
                            onClick = { viewModel.setDefaultPaperSize(PaperSize.A4) },
                            label = { Text("A4 (21×29,7 cm)") }
                        )
                        FilterChip(
                            selected = prefs.defaultPaperSize == PaperSize.F4,
                            onClick = { viewModel.setDefaultPaperSize(PaperSize.F4) },
                            label = { Text("F4 (21×33 cm)") }
                        )
                    }
                }
            }

            Card(shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Filter Default", style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(
                            FilterMode.MAGIC_COLOR to "Magic Color",
                            FilterMode.BW_SHARP to "B&W Sharp",
                            FilterMode.ORIGINAL to "Asli"
                        ).forEach { (mode, label) ->
                            FilterChip(
                                selected = prefs.defaultFilter == mode,
                                onClick = { viewModel.setDefaultFilter(mode) },
                                label = { Text(label) }
                            )
                        }
                    }
                }
            }

            Card(shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Tema Dark Hybrid", style = MaterialTheme.typography.titleMedium)
                        Text(
                            if (prefs.darkHybridTheme) "Aktif (Navy Gelap · Teal)" else "Mode Terang (Light Mode)",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = prefs.darkHybridTheme,
                        onCheckedChange = viewModel::toggleDarkTheme
                    )
                }
            }
        }

        // Subtle Developer Credit di bagian paling bawah Tab Saya
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 8.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = "by guruceo",
                fontSize = 11.sp,
                color = Color(0xFF94A3B8)
            )
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/screens/PreviewScreen.kt',
    category: 'Compose Screens',
    language: 'kotlin',
    summary: 'Preview Dokumen + Filter Magic Color + Apply to All + Bottom Sheet "Lainnya" & Dialog Progres PDF',
    content: `package com.camsmaleo.scanner.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.camsmaleo.scanner.data.local.*
import com.camsmaleo.scanner.viewmodel.ScannerViewModel
import java.io.File

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PreviewScreen(
    document: DocumentEntity,
    viewModel: ScannerViewModel,
    onBack: () -> Unit,
    onOpenGridReorder: () -> Unit,
    onSharePdfFile: (File) -> Unit
) {
    var showMoreSheet by remember { mutableStateOf(false) }
    var renameInput by remember(document.id) { mutableStateOf(document.title) }
    val exportState by viewModel.exportProgress.collectAsState()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack) {
                    Icon(Icons.Rounded.ChevronLeft, contentDescription = "Kembali")
                }
                Text(document.title, style = MaterialTheme.typography.titleMedium)
            }
            Row {
                IconButton(onClick = onOpenGridReorder) {
                    Icon(Icons.Rounded.GridView, contentDescription = "Urutkan Halaman")
                }
                IconButton(onClick = { showMoreSheet = true }) {
                    Icon(Icons.Rounded.MoreVert, contentDescription = "Lainnya")
                }
            }
        }

        // Filter & Apply to All Bar
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = { viewModel.applyFilterToAll(document.id, FilterMode.MAGIC_COLOR) },
                    modifier = Modifier.weight(1f)
                ) {
                    Text("Magic Color (Semua)")
                }
                OutlinedButton(
                    onClick = {
                        viewModel.exportPdf(document, PaperSize.F4, CompressionLevel.MEDIUM) { pdf ->
                            onSharePdfFile(pdf)
                        }
                    },
                    modifier = Modifier.weight(1f)
                ) {
                    Text("Ekspor PDF F4")
                }
            }
        }
    }

    // Background Progress Indicator saat memproses 20-50+ halaman
    if (exportState.isExporting) {
        AlertDialog(
            onDismissRequest = {},
            title = { Text("Membuat PDF Tanpa Watermark") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Memproses halaman \${exportState.currentPage} dari \${exportState.totalPages}...")
                    LinearProgressIndicator(
                        progress = {
                            if (exportState.totalPages == 0) 0f
                            else exportState.currentPage.toFloat() / exportState.totalPages.toFloat()
                        },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {}
        )
    }

    exportState.errorMessage?.let { err ->
        AlertDialog(
            onDismissRequest = viewModel::clearExportState,
            title = { Text("Ekspor PDF Gagal") },
            text = { Text(err) },
            confirmButton = {
                TextButton(onClick = viewModel::clearExportState) { Text("Tutup") }
            }
        )
    }

    // Bottom Sheet "Lainnya"
    if (showMoreSheet) {
        ModalBottomSheet(onDismissRequest = { showMoreSheet = false }) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                OutlinedTextField(
                    value = renameInput,
                    onValueChange = { renameInput = it },
                    label = { Text("Ubah Nama Dokumen") },
                    trailingIcon = {
                        TextButton(onClick = {
                            viewModel.renameDocument(document, renameInput)
                            showMoreSheet = false
                        }) { Text("Simpan") }
                    },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                // 4 Tombol bulat aksi cepat
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceEvenly
                ) {
                    val quickActions = listOf(
                        Triple("Edit PDF", Icons.Rounded.GridView, {
                            showMoreSheet = false
                            onOpenGridReorder()
                        }),
                        Triple("Simpan Galeri", Icons.Rounded.Image, {
                            showMoreSheet = false
                            viewModel.applyFilterToAll(document.id, FilterMode.MAGIC_COLOR)
                        }),
                        Triple("Cetak", Icons.Rounded.Print, {
                            showMoreSheet = false
                            viewModel.exportPdf(document, PaperSize.A4, CompressionLevel.HIGH, onSharePdfFile)
                        }),
                        Triple("Bagikan", Icons.Rounded.Share, {
                            showMoreSheet = false
                            viewModel.exportPdf(document, PaperSize.A4, CompressionLevel.MEDIUM, onSharePdfFile)
                        })
                    )
                    quickActions.forEach { (label, icon, handler) ->
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            FilledTonalIconButton(onClick = handler) {
                                Icon(icon, contentDescription = label)
                            }
                            Text(label, style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }

                // Aksi lanjutan
                TextButton(
                    onClick = {
                        showMoreSheet = false
                        viewModel.exportPdf(document, PaperSize.A4, CompressionLevel.LOW, onSharePdfFile)
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Kompres PDF (Hemat Kuota WA)")
                }
                TextButton(
                    onClick = {
                        showMoreSheet = false
                        viewModel.exportPdf(document, PaperSize.F4, CompressionLevel.HIGH, onSharePdfFile)
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Ekspor PDF F4 / Folio (21×33 cm)")
                }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/screens/GridReorderScreen.kt',
    category: 'Compose Screens',
    language: 'kotlin',
    summary: 'Grid View Manajemen Halaman untuk urutkan ulang, putar 90°, sisipkan & hapus halaman',
    content: `package com.camsmaleo.scanner.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.camsmaleo.scanner.data.local.DocumentPageEntity

@Composable
fun GridReorderScreen(
    pages: List<DocumentPageEntity>,
    onRotatePage: (DocumentPageEntity) -> Unit,
    onDeletePage: (DocumentPageEntity) -> Unit,
    onAddPage: () -> Unit
) {
    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Kelola Halaman (\${pages.size})", style = MaterialTheme.typography.titleMedium)
            FilledTonalButton(onClick = onAddPage) {
                Icon(Icons.Rounded.Add, contentDescription = null)
                Spacer(modifier = Modifier.width(6.dp))
                Text("Sisipkan")
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        LazyVerticalGrid(
            columns = GridCells.Fixed(2),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            itemsIndexed(pages, key = { _, p -> p.id }) { index, page ->
                Card(shape = RoundedCornerShape(16.dp)) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text("Halaman \${index + 1}", style = MaterialTheme.typography.labelMedium)
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            IconButton(onClick = { onRotatePage(page) }) {
                                Icon(Icons.Rounded.RotateRight, contentDescription = "Putar 90°")
                            }
                            IconButton(onClick = { onDeletePage(page) }) {
                                Icon(Icons.Rounded.DeleteOutline, contentDescription = "Hapus Halaman")
                            }
                        }
                    }
                }
            }
        }
    }
}
`,
  },
  {
    path: 'README_BUILD_APK.md',
    category: 'Panduan APK',
    language: 'markdown',
    summary: 'Langkah lengkap Build Debug & Release APK di Android Studio (Kotlin 2.1 + AGP 8.9)',
    content: `# Panduan Build APK — Camsmaleo (com.camsmaleo.scanner)

## 1. Prasyarat Android Studio
- **Android Studio Meerkat / Ladybug (2024.3+)** atau terbaru
- **JDK 17** (bawaan Android Studio JBR)
- **Android SDK Platform 35** & Build-Tools 35.0.0

## 2. Membuka Proyek
1. Ekstrak file \`Camsmaleo-Android-Project.zip\` ke folder lokal Anda.
2. Buka Android Studio → pilih **Open** → arahkan ke folder \`Camsmaleo\`.
3. Tunggu proses **Gradle Sync** selesai (mengunduh Compose Material 3, ML Kit Document Scanner, Room, dan Coroutines).

## 3. Build Debug APK (Uji Cepat di HP)
- Menu atas: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
- Atau melalui Terminal Android Studio:
  \`\`\`bash
  ./gradlew assembleDebug
  \`\`\`
- File APK tersedia di: \`app/build/outputs/apk/debug/app-debug.apk\`.

## 4. Build Release APK (Siap Distribusi / Play Store)
1. Menu atas: **Build → Generate Signed Bundle / APK...**
2. Pilih **APK** → klik **Create new...** untuk membuat keystore (\`.jks\`) dan simpan password dengan aman.
3. Pilih build variant **release** (R8 minify & shrinkResources sudah aktif di \`app/build.gradle.kts\`).
4. File final tersedia di: \`app/build/outputs/apk/release/app-release.apk\`.

## 5. Catatan Privasi & Offline-First
- **Zero Watermark**: \`PdfGenerator.kt\` hanya menggambar halaman pindaian pada kanvas putih bersih A4 (595×842 pt) / F4 (595×935 pt).
- **100% Lokal**: Tidak ada izin \`INTERNET\` di \`AndroidManifest.xml\`. Semua dokumen tersimpan di \`Context.filesDir\` dan database Room lokal.
`,
  },
];
