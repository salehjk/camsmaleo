package com.camsmaleo.scanner.ui.screens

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
