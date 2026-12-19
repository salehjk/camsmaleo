# Panduan Build APK — Camsmaleo (com.camsmaleo.scanner)

## 1. Prasyarat Android Studio
- **Android Studio Meerkat / Ladybug (2024.3+)** atau terbaru
- **JDK 17** (bawaan Android Studio JBR)
- **Android SDK Platform 35** & Build-Tools 35.0.0

## 2. Membuka Proyek
1. Ekstrak file `Camsmaleo-Android-Project.zip` ke folder lokal Anda.
2. Buka Android Studio → pilih **Open** → arahkan ke folder `Camsmaleo`.
3. Tunggu proses **Gradle Sync** selesai (mengunduh Compose Material 3, ML Kit Document Scanner, Room, dan Coroutines).

## 3. Build Debug APK (Uji Cepat di HP)
- Menu atas: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
- Atau melalui Terminal Android Studio:
  ```bash
  ./gradlew assembleDebug
  ```
- File APK tersedia di: `app/build/outputs/apk/debug/app-debug.apk`.

## 4. Build Release APK (Siap Distribusi / Play Store)
1. Menu atas: **Build → Generate Signed Bundle / APK...**
2. Pilih **APK** → klik **Create new...** untuk membuat keystore (`.jks`) dan simpan password dengan aman.
3. Pilih build variant **release** (R8 minify & shrinkResources sudah aktif di `app/build.gradle.kts`).
4. File final tersedia di: `app/build/outputs/apk/release/app-release.apk`.

## 5. Catatan Privasi & Offline-First
- **Zero Watermark**: `PdfGenerator.kt` hanya menggambar halaman pindaian pada kanvas putih bersih A4 (595×842 pt) / F4 (595×935 pt).
- **100% Lokal**: Tidak ada izin `INTERNET` di `AndroidManifest.xml`. Semua dokumen tersimpan di `Context.filesDir` dan database Room lokal.
