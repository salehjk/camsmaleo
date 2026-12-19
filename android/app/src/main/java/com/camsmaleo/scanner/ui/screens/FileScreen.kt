package com.camsmaleo.scanner.ui.screens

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
                    Text("Gabung PDF (${selectedIds.size})")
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
                                "${doc.folder} · ${doc.pageCount} halaman",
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
