package com.camsmaleo.scanner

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
