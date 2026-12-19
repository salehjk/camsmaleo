package com.camsmaleo.scanner.ui.screens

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
                            text = "${doc.pageCount} hal · ${doc.paperSize} · ${doc.folder}",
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
