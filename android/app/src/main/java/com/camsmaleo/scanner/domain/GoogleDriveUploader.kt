package com.camsmaleo.scanner.domain

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

object GoogleDriveUploader {
    const val DRIVE_FILE_SCOPE = "https://www.googleapis.com/auth/drive.file"
    private const val UPLOAD_URL =
        "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink"

    /**
     * Mengunggah file PDF/JPG bersih (0 watermark) ke Google Drive pengguna menggunakan
     * access token OAuth dari Google Sign-In. Pemindaian lokal tetap bekerja 100% offline.
     */
    suspend fun uploadFileToDrive(
        accessToken: String,
        file: File,
        mimeType: String = "application/pdf"
    ): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            require(file.exists()) { "File ekspor tidak ditemukan." }
            val boundary = "camsmaleo_android_boundary_2026"
            val conn = (URL(UPLOAD_URL).openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                doOutput = true
                setRequestProperty("Authorization", "Bearer $accessToken")
                setRequestProperty("Content-Type", "multipart/related; boundary=$boundary")
            }

            try {
                val safeName = file.name.replace("\"", "")
                val metadataPart = buildString {
                    append("--$boundary\r\n")
                    append("Content-Type: application/json; charset=UTF-8\r\n\r\n")
                    append("{\"name\":\"$safeName\",\"mimeType\":\"$mimeType\"}\r\n")
                    append("--$boundary\r\n")
                    append("Content-Type: $mimeType\r\n\r\n")
                }

                conn.outputStream.use { out ->
                    out.write(metadataPart.toByteArray(Charsets.UTF_8))
                    file.inputStream().use { input -> input.copyTo(out) }
                    out.write("\r\n--$boundary--".toByteArray(Charsets.UTF_8))
                    out.flush()
                }

                val code = conn.responseCode
                val body = (if (code in 200..299) conn.inputStream else conn.errorStream)
                    ?.bufferedReader()?.readText().orEmpty()
                check(code in 200..299) { "Gagal mengunggah ke Google Drive (HTTP $code): $body" }
                body
            } finally {
                conn.disconnect()
            }
        }
    }
}
