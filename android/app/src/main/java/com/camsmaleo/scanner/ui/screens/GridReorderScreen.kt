package com.camsmaleo.scanner.ui.screens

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
            Text("Kelola Halaman (${pages.size})", style = MaterialTheme.typography.titleMedium)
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
                        Text("Halaman ${index + 1}", style = MaterialTheme.typography.labelMedium)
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
