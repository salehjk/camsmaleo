package com.camsmaleo.scanner.data.local

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

enum class FilterMode {
    MAGIC_COLOR, ORIGINAL, GRAYSCALE, BW_SHARP, REMOVE_SHADOW
}

enum class PaperSize(val widthMm: Int, val heightMm: Int, val widthPt: Int, val heightPt: Int) {
    A4(210, 297, 595, 842),
    F4(210, 330, 595, 935),
    AUTO_FIT(210, 297, 595, 842)
}

enum class CompressionLevel(val jpegQuality: Int, val maxLongEdgePx: Int) {
    HIGH(92, 2200),
    MEDIUM(78, 1650),
    LOW(58, 1150)
}

@Entity(tableName = "documents")
data class DocumentEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0L,
    val title: String,
    val folder: String = "Umum",
    val tagsCsv: String = "",
    val paperSize: String = PaperSize.A4.name,
    val pageCount: Int = 0,
    val totalSizeBytes: Long = 0L,
    val thumbnailPath: String? = null,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "document_pages",
    foreignKeys = [
        ForeignKey(
            entity = DocumentEntity::class,
            parentColumns = ["id"],
            childColumns = ["documentId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("documentId")]
)
data class DocumentPageEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0L,
    val documentId: Long,
    val pageIndex: Int,
    val rawFilePath: String,
    val processedFilePath: String,
    val filterMode: String = FilterMode.MAGIC_COLOR.name,
    val rotationDegrees: Int = 0
)
