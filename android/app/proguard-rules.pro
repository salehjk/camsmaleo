# Keep Room Database entities & DAO
-keep class com.camsmaleo.scanner.data.local.** { *; }

# Keep Google ML Kit Document Scanner classes
-keep class com.google.mlkit.vision.documentscanner.** { *; }
-dontwarn com.google.mlkit.vision.documentscanner.**
