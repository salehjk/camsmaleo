export interface AndroidSourceFile {
  path: string;
  category: 'Gradle & Manifest' | 'Theme & Branding' | 'Data & PDF Engine' | 'ViewModel & App' | 'Compose Screens' | 'Panduan APK';
  language: 'kotlin' | 'xml' | 'markdown' | 'properties' | 'yaml';
  summary: string;
  content: string;
}

export const ANDROID_CORE_FILES: AndroidSourceFile[] = [
  {
    path: 'settings.gradle.kts',
    category: 'Gradle & Manifest',
    language: 'kotlin',
    summary: 'Konfigurasi root project Android Studio untuk Camsmaleo',
    content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "Camsmaleo"
include(":app")
`,
  },
  {
    path: 'build.gradle.kts',
    category: 'Gradle & Manifest',
    language: 'kotlin',
    summary: 'Project-level Gradle Kotlin DSL (AGP, Kotlin, KSP)',
    content: `plugins {
    id("com.android.application") version "8.9.1" apply false
    id("org.jetbrains.kotlin.android") version "2.1.20" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.1.20" apply false
    id("com.google.devtools.ksp") version "2.1.20-1.0.32" apply false
}
`,
  },
  {
    path: 'app/build.gradle.kts',
    category: 'Gradle & Manifest',
    language: 'kotlin',
    summary: 'Module :app dengan Compose Material 3, ML Kit Document Scanner, Room & Coroutines',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.camsmaleo.scanner"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.camsmaleo.scanner"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables {
            useSupportLibrary = true
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2025.04.01")
    implementation(composeBom)
    androidTestImplementation(composeBom)

    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.activity:activity-compose:1.10.1")

    // Jetpack Compose Material 3
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.navigation:navigation-compose:2.8.9")

    // Google ML Kit Document Scanner API (100% On-Device / Offline)
    implementation("com.google.android.gms:play-services-mlkit-document-scanner:16.0.0-beta1")

    // Room Database (Arsip Lokal & Pencarian Cepat)
    val roomVersion = "2.7.0"
    implementation("androidx.room:room-runtime:$roomVersion")
    implementation("androidx.room:room-ktx:$roomVersion")
    ksp("androidx.room:room-compiler:$roomVersion")

    // Coroutines & Coil Image Loader (Anti-OOM Thumbnails)
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.1")
    implementation("io.coil-kt:coil-compose:2.7.0")
    implementation("androidx.datastore:datastore-preferences:1.1.4")

    debugImplementation("androidx.compose.ui:ui-tooling")
}
`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    category: 'Gradle & Manifest',
    language: 'xml',
    summary: 'Izin kamera, Scoped Storage, dan konfigurasi FileProvider aman',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission
        android:name="android.permission.READ_EXTERNAL_STORAGE"
        android:maxSdkVersion="32" />
    <uses-permission
        android:name="android.permission.WRITE_EXTERNAL_STORAGE"
        android:maxSdkVersion="28" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <!-- Opsional: hanya digunakan saat pengguna memilih ekspor langsung ke Google Drive -->
    <uses-permission android:name="android.permission.INTERNET" />

    <application
        android:allowBackup="true"
        android:icon="@drawable/ic_launcher_camsmaleo"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- FileProvider untuk berbagi PDF & Gambar tanpa watermark via Intent.ACTION_SEND -->
        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>
    </application>
</manifest>
`,
  },
  {
    path: 'gradle.properties',
    category: 'Gradle & Manifest',
    language: 'properties',
    summary: 'Konfigurasi AndroidX, JVM memory Gradle, dan style Kotlin resmi',
    content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
`,
  },
  {
    path: 'app/proguard-rules.pro',
    category: 'Gradle & Manifest',
    language: 'properties',
    summary: 'Aturan R8/ProGuard release APK untuk Room Database & ML Kit Document Scanner',
    content: `# Keep Room Database entities & DAO
-keep class com.camsmaleo.scanner.data.local.** { *; }

# Keep Google ML Kit Document Scanner & Play Services classes
-keep class com.google.mlkit.vision.documentscanner.** { *; }
-dontwarn com.google.mlkit.**
-dontwarn com.google.android.gms.**
-dontwarn javax.annotation.**
-dontwarn org.slf4j.**
-dontwarn kotlin.annotations.**
`,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    category: 'Gradle & Manifest',
    language: 'xml',
    summary: 'Resource string nama aplikasi Camsmaleo untuk AndroidManifest',
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Camsmaleo</string>
</resources>
`,
  },
  {
    path: 'app/src/main/res/xml/file_paths.xml',
    category: 'Gradle & Manifest',
    language: 'xml',
    summary: 'Deklarasi path lokal Scoped Storage untuk berbagi file PDF/JPG',
    content: `<?xml version="1.0" encoding="utf-8"?>
<paths>
    <files-path name="scanned_docs" path="documents/" />
    <files-path name="exported_pdfs" path="exports/" />
    <cache-path name="shared_cache" path="shared/" />
</paths>
`,
  },
  {
    path: 'app/src/main/res/drawable/ic_launcher_camsmaleo.xml',
    category: 'Theme & Branding',
    language: 'xml',
    summary: 'Ikon vektor aplikasi Camsmaleo (siluet burung Maleo, jambul oranye, laser teal)',
    content: `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="64"
    android:viewportHeight="64">
    <path
        android:fillColor="#0F172A"
        android:pathData="M0,0h64v64h-64z" />
    <path
        android:pathData="M12,22V14C12,12.9 12.9,12 14,12H22"
        android:strokeColor="#14B8A6"
        android:strokeWidth="3"
        android:strokeLineCap="round" />
    <path
        android:pathData="M42,12H50C51.1,12 52,12.9 52,14V22"
        android:strokeColor="#14B8A6"
        android:strokeWidth="3"
        android:strokeLineCap="round" />
    <path
        android:pathData="M12,42V50C12,51.1 12.9,52 14,52H22"
        android:strokeColor="#14B8A6"
        android:strokeWidth="3"
        android:strokeLineCap="round" />
    <path
        android:pathData="M52,42V50C52,51.1 51.1,52 50,52H42"
        android:strokeColor="#14B8A6"
        android:strokeWidth="3"
        android:strokeLineCap="round" />
    <path
        android:fillColor="#F97316"
        android:pathData="M34,15.5C37.5,14 41.5,15.8 42.5,19.2C39.2,19.4 36.4,20.6 34.4,22.4C33,20.4 32.8,17.5 34,15.5Z" />
    <path
        android:fillColor="#F8FAFC"
        android:pathData="M21,44C21.8,34.5 27.6,25.4 35.8,22.8C39.4,21.7 43,23.2 44.5,26.2L48,27.6L44.2,30.2C43.1,35.4 39.2,41.2 32.6,44H21Z" />
    <path
        android:pathData="M15,34L49,34"
        android:strokeColor="#14B8A6"
        android:strokeWidth="2.5"
        android:strokeLineCap="round" />
</vector>
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/theme/Color.kt',
    category: 'Theme & Branding',
    language: 'kotlin',
    summary: 'Palet warna Dark Hybrid (#0F172A, #1E293B, #14B8A6) & Light Mode',
    content: `package com.camsmaleo.scanner.ui.theme

import androidx.compose.ui.graphics.Color

// Dark Hybrid Theme Palette (Default)
val DarkBackground = Color(0xFF0F172A)
val DarkSurface = Color(0xFF1E293B)
val DarkSurfaceVariant = Color(0xFF283548)
val TealAccent = Color(0xFF14B8A6)
val TealDark = Color(0xFF0D9488)
val MaleoCrestOrange = Color(0xFFF97316)

val TextPrimaryDark = Color(0xFFF8FAFC)
val TextSecondaryDark = Color(0xFF94A3B8)
val DividerDark = Color(0xFF334155)

// Light Mode Palette
val LightBackground = Color(0xFFF8FAFC)
val LightSurface = Color(0xFFFFFFFF)
val LightSurfaceVariant = Color(0xFFF1F5F9)
val TextPrimaryLight = Color(0xFF0F172A)
val TextSecondaryLight = Color(0xFF475569)
val DividerLight = Color(0xFFE2E8F0)
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/theme/Type.kt',
    category: 'Theme & Branding',
    language: 'kotlin',
    summary: 'Tipografi Material 3 dengan skala baca bersih dan label kredit subtle 11sp',
    content: `package com.camsmaleo.scanner.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

val CamsmaleoTypography = Typography(
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 24.sp,
        lineHeight = 32.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 11.sp,
        lineHeight = 14.sp,
        letterSpacing = 0.3.sp
    )
)
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/ui/theme/Theme.kt',
    category: 'Theme & Branding',
    language: 'kotlin',
    summary: 'CamsmaleoTheme Material 3 dengan switch Dark Hybrid & Light Mode',
    content: `package com.camsmaleo.scanner.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val DarkHybridColorScheme = darkColorScheme(
    primary = TealAccent,
    onPrimary = DarkBackground,
    secondary = MaleoCrestOrange,
    background = DarkBackground,
    onBackground = TextPrimaryDark,
    surface = DarkSurface,
    onSurface = TextPrimaryDark,
    surfaceVariant = DarkSurfaceVariant,
    onSurfaceVariant = TextSecondaryDark,
    outline = DividerDark
)

private val LightColorScheme = lightColorScheme(
    primary = TealDark,
    onPrimary = LightSurface,
    secondary = MaleoCrestOrange,
    background = LightBackground,
    onBackground = TextPrimaryLight,
    surface = LightSurface,
    onSurface = TextPrimaryLight,
    surfaceVariant = LightSurfaceVariant,
    onSurfaceVariant = TextSecondaryLight,
    outline = DividerLight
)

@Composable
fun CamsmaleoTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) DarkHybridColorScheme else LightColorScheme
    MaterialTheme(
        colorScheme = colorScheme,
        typography = CamsmaleoTypography,
        content = content
    )
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/data/local/DocumentEntity.kt',
    category: 'Data & PDF Engine',
    language: 'kotlin',
    summary: 'Room Entity untuk dokumen & halaman pindaian lokal offline',
    content: `package com.camsmaleo.scanner.data.local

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
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/data/local/DocumentDao.kt',
    category: 'Data & PDF Engine',
    language: 'kotlin',
    summary: 'DAO Room untuk pencarian real-time, folder, dan manajemen batch halaman',
    content: `package com.camsmaleo.scanner.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface DocumentDao {
    @Query("SELECT * FROM documents ORDER BY updatedAt DESC")
    fun observeAllDocuments(): Flow<List<DocumentEntity>>

    @Query(
        """
        SELECT * FROM documents
        WHERE title LIKE '%' || :query || '%'
           OR folder LIKE '%' || :query || '%'
           OR tagsCsv LIKE '%' || :query || '%'
        ORDER BY updatedAt DESC
        """
    )
    fun searchDocuments(query: String): Flow<List<DocumentEntity>>

    @Query("SELECT * FROM documents WHERE id = :docId LIMIT 1")
    suspend fun getDocumentById(docId: Long): DocumentEntity?

    @Query("SELECT * FROM document_pages WHERE documentId = :docId ORDER BY pageIndex ASC")
    fun observePages(docId: Long): Flow<List<DocumentPageEntity>>

    @Query("SELECT * FROM document_pages WHERE documentId = :docId ORDER BY pageIndex ASC")
    suspend fun getPagesSync(docId: Long): List<DocumentPageEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertDocument(doc: DocumentEntity): Long

    @Update
    suspend fun updateDocument(doc: DocumentEntity)

    @Delete
    suspend fun deleteDocument(doc: DocumentEntity)

    @Query("DELETE FROM documents WHERE id IN (:ids)")
    suspend fun deleteDocumentsByIds(ids: List<Long>)

    @Query("UPDATE documents SET pageCount = :count, updatedAt = :updatedAt WHERE id = :docId")
    suspend fun updateDocumentPageCount(docId: Long, count: Int, updatedAt: Long)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertPages(pages: List<DocumentPageEntity>)

    @Update
    suspend fun updatePage(page: DocumentPageEntity)

    @Query("DELETE FROM document_pages WHERE id = :pageId")
    suspend fun deletePageById(pageId: Long)

    @Query("UPDATE document_pages SET filterMode = :filterMode WHERE documentId = :docId")
    suspend fun applyFilterToAllPages(docId: Long, filterMode: String)
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/data/local/AppDatabase.kt',
    category: 'Data & PDF Engine',
    language: 'kotlin',
    summary: 'Singleton Room Database lokal perangkat (100% offline)',
    content: `package com.camsmaleo.scanner.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [DocumentEntity::class, DocumentPageEntity::class],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun documentDao(): DocumentDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "camsmaleo_local.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/domain/ImageFilterProcessor.kt',
    category: 'Data & PDF Engine',
    language: 'kotlin',
    summary: 'Filter Magic Color (kertas putih bersih, stempel/logo/tinta tetap berwarna), B&W Sharp, anti-OOM',
    content: `package com.camsmaleo.scanner.domain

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
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/domain/PdfGenerator.kt',
    category: 'Data & PDF Engine',
    language: 'kotlin',
    summary: 'Ekspor PDF bersih 0-watermark ukuran A4 (210×297mm) & F4/Folio (210×330mm) anti-OOM',
    content: `package com.camsmaleo.scanner.domain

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
        val safeName = title.replace(Regex("[^a-zA-Z0-9._ -]"), "_").ifBlank { "Camsmaleo_Doc" }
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
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/domain/GoogleDriveUploader.kt',
    category: 'Data & PDF Engine',
    language: 'kotlin',
    summary: 'Unggah PDF/JPG hasil scan langsung ke folder Camsmaleo di Google Drive (drive.file)',
    content: `package com.camsmaleo.scanner.domain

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
                val safeName = file.name.replace("\\"", "")
                val metadataPart = buildString {
                    append("--$boundary\\r\\n")
                    append("Content-Type: application/json; charset=UTF-8\\r\\n\\r\\n")
                    append("{\\"name\\":\\"$safeName\\",\\"mimeType\\":\\"$mimeType\\"}\\r\\n")
                    append("--$boundary\\r\\n")
                    append("Content-Type: $mimeType\\r\\n\\r\\n")
                }

                conn.outputStream.use { out ->
                    out.write(metadataPart.toByteArray(Charsets.UTF_8))
                    file.inputStream().use { input -> input.copyTo(out) }
                    out.write("\\r\\n--$boundary--".toByteArray(Charsets.UTF_8))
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
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/viewmodel/ScannerViewModel.kt',
    category: 'ViewModel & App',
    language: 'kotlin',
    summary: 'MVVM ViewModel dengan StateFlow untuk pencarian, batch scan, Apply to All & progres PDF',
    content: `package com.camsmaleo.scanner.viewmodel

import android.app.Application
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.camsmaleo.scanner.data.local.*
import com.camsmaleo.scanner.domain.ImageFilterProcessor
import com.camsmaleo.scanner.domain.PdfGenerator
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class ExportProgressState(
    val isExporting: Boolean = false,
    val currentPage: Int = 0,
    val totalPages: Int = 0,
    val lastExportedFile: File? = null,
    val errorMessage: String? = null
)

data class AppPreferencesState(
    val defaultPaperSize: PaperSize = PaperSize.A4,
    val defaultFilter: FilterMode = FilterMode.MAGIC_COLOR,
    val darkHybridTheme: Boolean = true
)

class ScannerViewModel(application: Application) : AndroidViewModel(application) {
    private val dao = AppDatabase.getInstance(application).documentDao()

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _selectedFolder = MutableStateFlow("Semua")
    val selectedFolder: StateFlow<String> = _selectedFolder.asStateFlow()

    private val _preferences = MutableStateFlow(AppPreferencesState())
    val preferences: StateFlow<AppPreferencesState> = _preferences.asStateFlow()

    private val _exportProgress = MutableStateFlow(ExportProgressState())
    val exportProgress: StateFlow<ExportProgressState> = _exportProgress.asStateFlow()

    val documents: StateFlow<List<DocumentEntity>> = combine(
        dao.observeAllDocuments(),
        _searchQuery,
        _selectedFolder
    ) { docs, query, folder ->
        docs.filter { doc ->
            val matchFolder = folder == "Semua" || doc.folder.equals(folder, ignoreCase = true)
            val matchQuery = query.isBlank() ||
                doc.title.contains(query, ignoreCase = true) ||
                doc.folder.contains(query, ignoreCase = true) ||
                doc.tagsCsv.contains(query, ignoreCase = true)
            matchFolder && matchQuery
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    fun onSearchQueryChange(query: String) {
        _searchQuery.value = query
    }

    fun selectFolder(folder: String) {
        _selectedFolder.value = folder
    }

    fun setDefaultPaperSize(size: PaperSize) {
        _preferences.update { it.copy(defaultPaperSize = size) }
    }

    fun setDefaultFilter(filter: FilterMode) {
        _preferences.update { it.copy(defaultFilter = filter) }
    }

    fun toggleDarkTheme(dark: Boolean) {
        _preferences.update { it.copy(darkHybridTheme = dark) }
    }

    fun observePages(docId: Long): Flow<List<DocumentPageEntity>> = dao.observePages(docId)

    fun clearExportState() {
        _exportProgress.value = ExportProgressState()
    }

    /**
     * Menyimpan seluruh URI hasil scan ML Kit secara lokal ke Context.filesDir + Room Database
     * dan langsung memproses filter default (Magic Color / B&W Sharp / Asli).
     */
    fun saveScannedPages(
        pageUris: List<Uri>,
        folder: String = "Umum",
        onSaved: (Long) -> Unit = {}
    ) {
        if (pageUris.isEmpty()) return
        viewModelScope.launch {
            val docId = withContext(Dispatchers.IO) {
                val ctx = getApplication<Application>()
                val now = System.currentTimeMillis()
                val stamp = SimpleDateFormat("dd MMM HH:mm", Locale("id", "ID")).format(Date(now))
                val docDir = File(ctx.filesDir, "documents/doc_$now").apply { mkdirs() }
                val prefs = _preferences.value

                val newDocId = dao.insertDocument(
                    DocumentEntity(
                        title = "Scan Camsmaleo $stamp",
                        folder = folder,
                        paperSize = prefs.defaultPaperSize.name,
                        pageCount = pageUris.size,
                        createdAt = now,
                        updatedAt = now
                    )
                )

                val pageEntities = mutableListOf<DocumentPageEntity>()
                pageUris.forEachIndexed { index, uri ->
                    val rawFile = File(docDir, "raw_$index.jpg")
                    val processedFile = File(docDir, "proc_$index.jpg")

                    ctx.contentResolver.openInputStream(uri)?.use { input ->
                        FileOutputStream(rawFile).use { output -> input.copyTo(output) }
                    }

                    if (rawFile.exists()) {
                        ImageFilterProcessor.processPageFile(
                            rawPath = rawFile.absolutePath,
                            outputPath = processedFile.absolutePath,
                            filter = prefs.defaultFilter,
                            rotationDegrees = 0
                        )
                        pageEntities.add(
                            DocumentPageEntity(
                                documentId = newDocId,
                                pageIndex = index,
                                rawFilePath = rawFile.absolutePath,
                                processedFilePath = processedFile.absolutePath,
                                filterMode = prefs.defaultFilter.name,
                                rotationDegrees = 0
                            )
                        )
                    }
                }

                if (pageEntities.isNotEmpty()) {
                    dao.insertPages(pageEntities)
                    dao.updateDocumentPageCount(newDocId, pageEntities.size, System.currentTimeMillis())
                }
                newDocId
            }
            onSaved(docId)
        }
    }

    fun renameDocument(doc: DocumentEntity, newTitle: String) {
        val clean = newTitle.trim()
        if (clean.isEmpty()) return
        viewModelScope.launch(Dispatchers.IO) {
            dao.updateDocument(doc.copy(title = clean, updatedAt = System.currentTimeMillis()))
        }
    }

    fun mergeDocuments(docIds: List<Long>) {
        if (docIds.size < 2) return
        viewModelScope.launch(Dispatchers.IO) {
            val allPages = mutableListOf<DocumentPageEntity>()
            docIds.forEach { id ->
                allPages.addAll(dao.getPagesSync(id))
            }
            if (allPages.isEmpty()) return@launch

            val now = System.currentTimeMillis()
            val mergedDocId = dao.insertDocument(
                DocumentEntity(
                    title = "Gabungan PDF (\${docIds.size} Dokumen)",
                    folder = _selectedFolder.value.takeUnless { it == "Semua" } ?: "Umum",
                    paperSize = _preferences.value.defaultPaperSize.name,
                    pageCount = allPages.size,
                    createdAt = now,
                    updatedAt = now
                )
            )
            val clonedPages = allPages.mapIndexed { idx, p ->
                p.copy(id = 0L, documentId = mergedDocId, pageIndex = idx)
            }
            dao.insertPages(clonedPages)
        }
    }

    fun deleteDocuments(docIds: List<Long>) {
        if (docIds.isEmpty()) return
        viewModelScope.launch(Dispatchers.IO) {
            dao.deleteDocumentsByIds(docIds)
        }
    }

    fun rotatePage(page: DocumentPageEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            val nextRot = (page.rotationDegrees + 90) % 360
            val mode = runCatching { FilterMode.valueOf(page.filterMode) }.getOrDefault(FilterMode.MAGIC_COLOR)
            ImageFilterProcessor.processPageFile(
                rawPath = page.rawFilePath,
                outputPath = page.processedFilePath,
                filter = mode,
                rotationDegrees = nextRot
            )
            dao.updatePage(page.copy(rotationDegrees = nextRot))
        }
    }

    fun deletePage(page: DocumentPageEntity) {
        viewModelScope.launch(Dispatchers.IO) {
            val siblings = dao.getPagesSync(page.documentId)
            if (siblings.size <= 1) return@launch
            dao.deletePageById(page.id)
            dao.updateDocumentPageCount(page.documentId, siblings.size - 1, System.currentTimeMillis())
        }
    }

    fun applyFilterToAll(docId: Long, filter: FilterMode) {
        viewModelScope.launch(Dispatchers.IO) {
            val pages = dao.getPagesSync(docId)
            pages.forEach { page ->
                ImageFilterProcessor.processPageFile(
                    rawPath = page.rawFilePath,
                    outputPath = page.processedFilePath,
                    filter = filter,
                    rotationDegrees = page.rotationDegrees
                )
            }
            dao.applyFilterToAllPages(docId, filter.name)
        }
    }

    fun exportPdf(
        doc: DocumentEntity,
        paperSize: PaperSize,
        compression: CompressionLevel,
        onComplete: ((File) -> Unit)? = null
    ) {
        viewModelScope.launch {
            val pages = withContext(Dispatchers.IO) { dao.getPagesSync(doc.id) }
            if (pages.isEmpty()) {
                _exportProgress.value = ExportProgressState(errorMessage = "Dokumen belum memiliki halaman.")
                return@launch
            }
            _exportProgress.value = ExportProgressState(isExporting = true, currentPage = 0, totalPages = pages.size)

            try {
                val file = PdfGenerator.exportToCleanPdf(
                    context = getApplication(),
                    title = doc.title,
                    pages = pages,
                    paperSize = paperSize,
                    compression = compression,
                    onProgress = { cur, tot ->
                        _exportProgress.value = ExportProgressState(
                            isExporting = true,
                            currentPage = cur,
                            totalPages = tot
                        )
                    }
                )
                _exportProgress.value = ExportProgressState(
                    isExporting = false,
                    currentPage = pages.size,
                    totalPages = pages.size,
                    lastExportedFile = file
                )
                onComplete?.invoke(file)
            } catch (e: Exception) {
                _exportProgress.value = ExportProgressState(
                    isExporting = false,
                    errorMessage = e.message ?: "Gagal mengekspor PDF."
                )
            }
        }
    }

    fun buildSharePdfIntent(pdfFile: File): Intent {
        val ctx = getApplication<Application>()
        val uri = FileProvider.getUriForFile(ctx, "\${ctx.packageName}.fileprovider", pdfFile)
        return Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/camsmaleo/scanner/MainActivity.kt',
    category: 'ViewModel & App',
    language: 'kotlin',
    summary: 'Entry point Activity dengan Google ML Kit Document Scanner (SCANNER_MODE_FULL, 50+ hal) & Navigasi Lengkap',
    content: `package com.camsmaleo.scanner

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.*
import androidx.navigation.navArgument
import com.camsmaleo.scanner.data.local.CompressionLevel
import com.camsmaleo.scanner.data.local.PaperSize
import com.camsmaleo.scanner.ui.screens.*
import com.camsmaleo.scanner.ui.theme.CamsmaleoTheme
import com.camsmaleo.scanner.ui.theme.DarkBackground
import com.camsmaleo.scanner.ui.theme.TealAccent
import com.camsmaleo.scanner.viewmodel.ScannerViewModel
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val vm: ScannerViewModel = viewModel()
            val prefs by vm.preferences.collectAsState()

            CamsmaleoTheme(darkTheme = prefs.darkHybridTheme) {
                CamsmaleoAppRoot(activity = this, viewModel = vm)
            }
        }
    }
}

@Composable
fun CamsmaleoAppRoot(activity: ComponentActivity, viewModel: ScannerViewModel) {
    var showSplash by remember { mutableStateOf(true) }
    val navController = rememberNavController()
    val docs by viewModel.documents.collectAsState()
    val prefs by viewModel.preferences.collectAsState()

    // Konfigurasi Google ML Kit Document Scanner API (SCANNER_MODE_FULL, multi-halaman 50+)
    val scannerOptions = remember {
        GmsDocumentScannerOptions.Builder()
            .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_FULL)
            .setGalleryImportAllowed(true)
            .setPageLimit(60)
            .setResultFormats(
                GmsDocumentScannerOptions.RESULT_FORMAT_JPEG,
                GmsDocumentScannerOptions.RESULT_FORMAT_PDF
            )
            .build()
    }
    val scanner = remember { GmsDocumentScanning.getClient(scannerOptions) }

    val scannerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartIntentSenderForResult()
    ) { result ->
        if (result.resultCode == android.app.Activity.RESULT_OK) {
            val scanResult = GmsDocumentScanningResult.fromActivityResultIntent(result.data)
            val pageUris = scanResult?.pages?.map { it.imageUri }.orEmpty()
            if (pageUris.isNotEmpty()) {
                viewModel.saveScannedPages(pageUris) { savedDocId ->
                    navController.navigate("preview/$savedDocId")
                }
            }
        }
    }

    val startBatchScan: () -> Unit = {
        scanner.getStartScanIntent(activity)
            .addOnSuccessListener { intentSender ->
                scannerLauncher.launch(IntentSenderRequest.Builder(intentSender).build())
            }
    }

    val sharePdfFile: (java.io.File) -> Unit = { file ->
        val shareIntent = viewModel.buildSharePdfIntent(file)
        activity.startActivity(Intent.createChooser(shareIntent, "Bagikan PDF Camsmaleo"))
    }

    if (showSplash) {
        SplashScreen(onFinished = { showSplash = false })
        return
    }

    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route ?: "beranda"
    val showBottomBar = currentRoute in setOf("beranda", "file", "alat", "saya")

    Scaffold(
        floatingActionButton = {
            if (currentRoute == "beranda") {
                FloatingActionButton(
                    onClick = startBatchScan,
                    containerColor = TealAccent,
                    contentColor = DarkBackground
                ) {
                    Icon(Icons.Rounded.CameraAlt, contentDescription = "Scan Dokumen")
                }
            }
        },
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    val tabs = listOf(
                        Triple("beranda", "Beranda", Icons.Rounded.Home),
                        Triple("file", "File", Icons.Rounded.Folder),
                        Triple("alat", "Alat", Icons.Rounded.GridView),
                        Triple("saya", "Saya", Icons.Rounded.Person)
                    )
                    tabs.forEach { (route, label, icon) ->
                        NavigationBarItem(
                            selected = currentRoute == route,
                            onClick = {
                                navController.navigate(route) {
                                    popUpTo("beranda") { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = { Icon(icon, contentDescription = label) },
                            label = { Text(label) }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = "beranda",
            modifier = Modifier.padding(innerPadding)
        ) {
            composable("beranda") {
                BerandaScreen(
                    viewModel = viewModel,
                    onScanClick = startBatchScan,
                    onOpenDocument = { docId -> navController.navigate("preview/$docId") },
                    onShareDocument = { doc ->
                        val size = runCatching { PaperSize.valueOf(doc.paperSize) }.getOrDefault(prefs.defaultPaperSize)
                        viewModel.exportPdf(doc, size, CompressionLevel.MEDIUM) { pdfFile ->
                            sharePdfFile(pdfFile)
                        }
                    }
                )
            }
            composable("file") {
                FileScreen(
                    viewModel = viewModel,
                    onOpenDocument = { docId -> navController.navigate("preview/$docId") }
                )
            }
            composable("alat") { AlatScreen(onToolClick = { startBatchScan() }) }
            composable("saya") { SayaScreen(viewModel = viewModel) }
            composable(
                route = "preview/{docId}",
                arguments = listOf(navArgument("docId") { type = NavType.LongType })
            ) { entry ->
                val docId = entry.arguments?.getLong("docId") ?: return@composable
                val doc = docs.find { it.id == docId } ?: return@composable
                PreviewScreen(
                    document = doc,
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onOpenGridReorder = { navController.navigate("grid/$docId") },
                    onSharePdfFile = sharePdfFile
                )
            }
            composable(
                route = "grid/{docId}",
                arguments = listOf(navArgument("docId") { type = NavType.LongType })
            ) { entry ->
                val docId = entry.arguments?.getLong("docId") ?: return@composable
                val pages by viewModel.observePages(docId).collectAsState(initial = emptyList())
                GridReorderScreen(
                    pages = pages,
                    onRotatePage = viewModel::rotatePage,
                    onDeletePage = viewModel::deletePage,
                    onAddPage = startBatchScan
                )
            }
        }
    }
}
`,
  },
  {
    path: '.github/workflows/build-apk.yml',
    category: 'Panduan APK',
    language: 'yaml',
    summary: 'Workflow GitHub Actions otomatis: build APK Release kecil (~5-8 MB) & langsung ditandatangani siap instal',
    content: `name: Build APK Camsmaleo (Otomatis)

on:
  workflow_dispatch:
  push:
    branches: [ main, master ]

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Ambil kode proyek
        uses: actions/checkout@v4

      - name: Siapkan Java 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Siapkan Android SDK 35 (bawaan runner)
        run: |
          SDK_DIR="\${ANDROID_HOME:-\${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
          echo "ANDROID_HOME=$SDK_DIR" >> "$GITHUB_ENV"
          echo "ANDROID_SDK_ROOT=$SDK_DIR" >> "$GITHUB_ENV"
          SDKMANAGER=$(find "$SDK_DIR/cmdline-tools" -name sdkmanager -type f 2>/dev/null | head -n 1)
          if [ -n "$SDKMANAGER" ]; then
            yes | "$SDKMANAGER" --licenses > /dev/null 2>&1 || true
            "$SDKMANAGER" "platforms;android-35" "build-tools;35.0.0"
          fi

      - name: Siapkan Gradle 8.11.1
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.11.1'

      - name: Build APK Release (ukuran kecil + R8 shrink)
        run: gradle assembleRelease --no-daemon

      - name: Tandatangani APK agar bisa langsung diinstal di HP Android
        run: |
          SDK_DIR="\${ANDROID_HOME:-/usr/local/lib/android/sdk}"
          if [ -d "$SDK_DIR/build-tools/35.0.0" ]; then
            BUILD_TOOLS_DIR="$SDK_DIR/build-tools/35.0.0"
          else
            BUILD_TOOLS_DIR=$(ls -d "$SDK_DIR"/build-tools/* | sort -V | tail -n 1)
          fi
          UNSIGNED_APK="app/build/outputs/apk/release/app-release-unsigned.apk"
          ALIGNED_APK="app/build/outputs/apk/release/app-release-aligned.apk"
          SIGNED_APK="app/build/outputs/apk/release/Camsmaleo-release-signed.apk"

          keytool -genkeypair -v \\
            -keystore camsmaleo-temp.jks \\
            -storetype JKS \\
            -keyalg RSA \\
            -keysize 2048 \\
            -validity 10000 \\
            -alias camsmaleo \\
            -storepass camsmaleo123 \\
            -keypass camsmaleo123 \\
            -dname "CN=Camsmaleo, OU=Mobile, O=guruceo, L=Manado, ST=SulawesiUtara, C=ID"

          "$BUILD_TOOLS_DIR/zipalign" -v -p 4 "$UNSIGNED_APK" "$ALIGNED_APK"
          "$BUILD_TOOLS_DIR/apksigner" sign \\
            --ks camsmaleo-temp.jks \\
            --ks-key-alias camsmaleo \\
            --ks-pass pass:camsmaleo123 \\
            --key-pass pass:camsmaleo123 \\
            --out "$SIGNED_APK" \\
            "$ALIGNED_APK"

          "$BUILD_TOOLS_DIR/apksigner" verify "$SIGNED_APK"
          ls -lh "$SIGNED_APK"

      - name: Simpan file APK untuk diunduh
        uses: actions/upload-artifact@v4
        with:
          name: Camsmaleo-APK-Siap-Instal
          path: app/build/outputs/apk/release/Camsmaleo-release-signed.apk
          retention-days: 30
`,
  },
];
