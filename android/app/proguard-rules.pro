# Keep Room Database entities & DAO
-keep class com.camsmaleo.scanner.data.local.** { *; }

# Keep Google ML Kit Document Scanner & Play Services classes
-keep class com.google.mlkit.vision.documentscanner.** { *; }
-dontwarn com.google.mlkit.**
-dontwarn com.google.android.gms.**
-dontwarn javax.annotation.**
-dontwarn org.slf4j.**
-dontwarn kotlin.annotations.**
