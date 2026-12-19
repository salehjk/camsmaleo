package com.camsmaleo.scanner.domain

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.pdf.PdfDocument
import com.camsmaleo.scanner.data.local.CompressionLevel
import com.camsmaleo.scanner.data.local.DocumentPageEntity
import com.camsmaleo.scanner.data.local.PaperSize
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import kotlin.math.max
import kotlin.math.min

object PdfGenerator {

    /**
     * Mengekspor puluhan halaman (20-50+ halaman) secara bertahap (chunked/stream)
     * menggunakan Dispatchers.IO + bitmap.recycle() segera per halaman agar bebas OOM.
     * Hasil 100% bersih TANPA WATERMARK.
     */
    suspend fun exportToCleanPdf(
        context: Context,
        title: String,
        pages: List<DocumentPageEntity>,
        paperSize: PaperSize,
        compression: CompressionLevel,
        onProgress: (current: Int, total: Int) -> Unit
    ): File = withContext(Dispatchers.IO) {
        require(pages.isNotEmpty()) { "Tidak ada halaman untuk diekspor ke PDF." }

        val pdfDocument = PdfDocument()
        val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
        val safeName = title.replace(Regex("[^a-zA-Z0-9._\- ]"), "_").ifBlank { "Camsmaleo_Doc" }
        val exportDir = File(context.filesDir, "exports").apply { mkdirs() }
        val outFile = File(exportDir, "$safeName.pdf")
        var writtenPages = 0

        try {
            pages.forEachIndexed { index, pageEntity ->
                onProgress(index + 1, pages.size)

                val decoded = ImageFilterProcessor.decodeSampledBitmap(
                    filePath = pageEntity.processedFilePath,
                    maxLongEdge = compression.maxLongEdgePx
                ) ?: return@forEachIndexed

                // Pastikan sisi terpanjang sesuai batas kompresi terpilih
                val longest = max(decoded.width, decoded.height)
                val bitmap = if (longest > compression.maxLongEdgePx) {
                    val ratio = compression.maxLongEdgePx.toFloat() / longest.toFloat()
                    Bitmap.createScaledBitmap(
                        decoded,
                        (decoded.width * ratio).toInt().coerceAtLeast(1),
                        (decoded.height * ratio).toInt().coerceAtLeast(1),
                        true
                    ).also {
                        if (it != decoded) decoded.recycle()
                    }
                } else {
                    decoded
                }

                val pageWidth: Int
                val pageHeight: Int
                if (paperSize == PaperSize.AUTO_FIT) {
                    pageWidth = 595
                    pageHeight = ((bitmap.height.toFloat() / bitmap.width.toFloat()) * 595f).toInt().coerceAtLeast(200)
                } else {
                    // A4: 595 x 842 pt (210 x 297 mm) | F4/Folio: 595 x 935 pt (210 x 330 mm)
                    pageWidth = paperSize.widthPt
                    pageHeight = paperSize.heightPt
                }

                writtenPages += 1
                val pageInfo = PdfDocument.PageInfo.Builder(pageWidth, pageHeight, writtenPages).create()
                val pdfPage = pdfDocument.startPage(pageInfo)
                val canvas = pdfPage.canvas
                canvas.drawColor(Color.WHITE)

                val margin = if (paperSize == PaperSize.AUTO_FIT) 0f else 10f
                val availW = pageWidth - margin * 2
                val availH = pageHeight - margin * 2
                val scale = min(availW / bitmap.width.toFloat(), availH / bitmap.height.toFloat())
                val drawW = bitmap.width * scale
                val drawH = bitmap.height * scale
                val left = (pageWidth - drawW) / 2f
                val top = (pageHeight - drawH) / 2f

                canvas.drawBitmap(bitmap, null, RectF(left, top, left + drawW, top + drawH), paint)
                pdfDocument.finishPage(pdfPage)

                // Wajib recycle langsung untuk menjaga penggunaan RAM tetap rendah
                bitmap.recycle()
            }

            check(writtenPages > 0) { "Tidak ada halaman gambar valid yang dapat dibaca." }

            FileOutputStream(outFile).use { stream ->
                pdfDocument.writeTo(stream)
            }
        } finally {
            pdfDocument.close()
        }

        outFile
    }
}
