package com.camsmaleo.scanner.domain

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import com.camsmaleo.scanner.data.local.FilterMode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import kotlin.math.max
import kotlin.math.min

object ImageFilterProcessor {

    /**
     * Memuat bitmap secara aman dengan inSampleSize untuk mencegah OutOfMemoryError
     * saat memproses 20-50+ halaman beruntun.
     */
    fun decodeSampledBitmap(filePath: String, maxLongEdge: Int = 1800): Bitmap? {
        if (!File(filePath).exists()) return null
        val targetEdge = maxLongEdge.coerceAtLeast(256)
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(filePath, bounds)
        val rawMax = max(bounds.outWidth, bounds.outHeight)
        if (rawMax <= 0) return null
        var sampleSize = 1
        while (rawMax / (sampleSize * 2) >= targetEdge) {
            sampleSize *= 2
        }
        val opts = BitmapFactory.Options().apply {
            inSampleSize = sampleSize
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        return BitmapFactory.decodeFile(filePath, opts)
    }

    /**
     * Memproses filter dokumen secara lokal di Dispatchers.IO.
     * Magic Color membersihkan latar abu-abu/berbayang menjadi putih bersih
     * sambil mempertahankan warna asli cap/stempel, logo instansi, dan tinta tanda tangan.
     */
    suspend fun processPageFile(
        rawPath: String,
        outputPath: String,
        filter: FilterMode,
        rotationDegrees: Int = 0
    ): Boolean = withContext(Dispatchers.IO) {
        val decoded = decodeSampledBitmap(rawPath) ?: return@withContext false
        val rotated = if (rotationDegrees % 360 != 0) {
            val matrix = Matrix().apply { postRotate(rotationDegrees.toFloat()) }
            Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true).also {
                if (it != decoded) decoded.recycle()
            }
        } else {
            decoded
        }

        val result = when (filter) {
            FilterMode.ORIGINAL -> rotated
            FilterMode.MAGIC_COLOR -> applyMagicColor(rotated)
            FilterMode.BW_SHARP -> applyBwSharp(rotated)
            FilterMode.GRAYSCALE -> applyGrayscale(rotated)
            FilterMode.REMOVE_SHADOW -> applyRemoveShadow(rotated)
        }

        if (result != rotated) rotated.recycle()

        File(outputPath).parentFile?.mkdirs()
        FileOutputStream(outputPath).use { out ->
            result.compress(Bitmap.CompressFormat.JPEG, 90, out)
        }
        result.recycle()
        true
    }

    private fun applyMagicColor(src: Bitmap): Bitmap {
        val w = src.width
        val h = src.height
        val pixels = IntArray(w * h)
        src.getPixels(pixels, 0, w, 0, 0, w, h)

        for (i in pixels.indices) {
            val px = pixels[i]
            val r = Color.red(px)
            val g = Color.green(px)
            val b = Color.blue(px)

            val maxC = max(r, max(g, b))
            val minC = min(r, min(g, b))
            val chroma = maxC - minC
            val sat = if (maxC == 0) 0f else chroma.toFloat() / maxC.toFloat()
            val lum = (0.299f * r + 0.587f * g + 0.114f * b)

            pixels[i] = if (chroma >= 26 && sat >= 0.18f) {
                // Pertahankan warna asli stempel, logo, & tanda tangan
                val mean = (r + g + b) / 3f
                val nr = (mean + (r - mean) * 1.18f).toInt().coerceIn(0, 255)
                val ng = (mean + (g - mean) * 1.18f).toInt().coerceIn(0, 255)
                val nb = (mean + (b - mean) * 1.18f).toInt().coerceIn(0, 255)
                Color.rgb(nr, ng, nb)
            } else {
                // Bersihkan kertas abu-abu/redup menjadi putih bersih & pertajam tinta teks
                val v = when {
                    lum >= 178f -> 255
                    lum <= 105f -> (lum * 0.72f).toInt().coerceAtLeast(10)
                    else -> {
                        val t = (lum - 105f) / 73f
                        (75 + (t * t * 180f)).toInt().coerceIn(0, 255)
                    }
                }
                Color.rgb(v, v, v)
            }
        }
        return Bitmap.createBitmap(pixels, w, h, Bitmap.Config.ARGB_8888)
    }

    private fun applyBwSharp(src: Bitmap): Bitmap {
        val w = src.width
        val h = src.height
        val pixels = IntArray(w * h)
        src.getPixels(pixels, 0, w, 0, 0, w, h)
        for (i in pixels.indices) {
            val px = pixels[i]
            val lum = 0.299f * Color.red(px) + 0.587f * Color.green(px) + 0.114f * Color.blue(px)
            val v = when {
                lum >= 175f -> 255
                lum <= 120f -> 18
                else -> (((lum - 120f) / 55f) * 237f + 18f).toInt().coerceIn(0, 255)
            }
            pixels[i] = Color.rgb(v, v, v)
        }
        return Bitmap.createBitmap(pixels, w, h, Bitmap.Config.ARGB_8888)
    }

    private fun applyGrayscale(src: Bitmap): Bitmap {
        val w = src.width
        val h = src.height
        val pixels = IntArray(w * h)
        src.getPixels(pixels, 0, w, 0, 0, w, h)
        for (i in pixels.indices) {
            val px = pixels[i]
            val lum = 0.299f * Color.red(px) + 0.587f * Color.green(px) + 0.114f * Color.blue(px)
            val v = ((lum - 128f) * 1.2f + 132f).toInt().coerceIn(0, 255)
            pixels[i] = Color.rgb(v, v, v)
        }
        return Bitmap.createBitmap(pixels, w, h, Bitmap.Config.ARGB_8888)
    }

    private fun applyRemoveShadow(src: Bitmap): Bitmap {
        val w = src.width
        val h = src.height
        val pixels = IntArray(w * h)
        src.getPixels(pixels, 0, w, 0, 0, w, h)
        for (i in pixels.indices) {
            val px = pixels[i]
            val r = (Color.red(px) * 1.14f).toInt().coerceIn(0, 255)
            val g = (Color.green(px) * 1.14f).toInt().coerceIn(0, 255)
            val b = (Color.blue(px) * 1.14f).toInt().coerceIn(0, 255)
            pixels[i] = Color.rgb(r, g, b)
        }
        return Bitmap.createBitmap(pixels, w, h, Bitmap.Config.ARGB_8888)
    }
}
