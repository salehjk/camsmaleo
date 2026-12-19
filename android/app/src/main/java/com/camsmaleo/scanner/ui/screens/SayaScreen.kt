package com.camsmaleo.scanner.ui.screens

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
