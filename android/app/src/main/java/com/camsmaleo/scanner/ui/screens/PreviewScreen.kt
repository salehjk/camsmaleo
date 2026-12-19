package com.camsmaleo.scanner.ui.screens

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
                    Text("Memproses halaman ${exportState.currentPage} dari ${exportState.totalPages}...")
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
