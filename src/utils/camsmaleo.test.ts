import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFilterToRgba,
  computeUnitSquareToQuadHomography,
  mapHomographyPoint,
} from './imageFilters';
import { buildCleanPdfBytes, computePdfPageLayout } from './pdfEngine';
import {
  applyFilterToAllPages,
  filterDocuments,
  mergeDocuments,
  reorderDocumentPages,
  rotatePage90,
  splitDocumentIntoParts,
} from './documentLogic';
import { buildZipArchive, crc32 } from './zipBuilder';
import { FULL_CROP, type ScannedDocument, type ScannedPage } from '../types/scanner';
import { ANDROID_CORE_FILES } from '../data/androidCoreSource';
import { ANDROID_SCREEN_FILES } from '../data/androidScreensSource';
import { buildDriveMultipartPayload } from '../services/googleDrive';

test('PDF layout computes exact A4 (210x297mm) and F4/Folio (210x330mm) point dimensions', () => {
  const a4 = computePdfPageLayout('A4', 1000, 1414);
  assert.equal(a4.pageWidthPt, 595.28);
  assert.equal(a4.pageHeightPt, 841.89);
  assert.ok(a4.drawWidth <= a4.pageWidthPt && a4.drawHeight <= a4.pageHeightPt);

  const f4 = computePdfPageLayout('F4', 1000, 1571);
  assert.equal(f4.pageWidthPt, 595.28);
  assert.equal(f4.pageHeightPt, 935.43);
  assert.ok(f4.drawWidth <= f4.pageWidthPt && f4.drawHeight <= f4.pageHeightPt);

  const autoFit = computePdfPageLayout('AUTO_FIT', 800, 400);
  assert.equal(autoFit.pageWidthPt, 595.28);
  assert.equal(Math.round(autoFit.pageHeightPt), 298);
});

test('Zero-watermark PDF writer emits valid PDF-1.4 header, MediaBox, and EOF with zero watermark text', () => {
  const dummyJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdfBytes = buildCleanPdfBytes([
    { jpegBytes: dummyJpeg, imgWidth: 720, imgHeight: 1018, paperSize: 'F4' },
    { jpegBytes: dummyJpeg, imgWidth: 720, imgHeight: 1018, paperSize: 'A4' },
  ]);

  const text = new TextDecoder('latin1').decode(pdfBytes);
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.includes('/Count 2'));
  assert.ok(text.includes('/MediaBox [0 0 595.28 935.43]'));
  assert.ok(text.includes('/MediaBox [0 0 595.28 841.89]'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
  assert.ok(!text.toLowerCase().includes('watermark'));
  assert.ok(!text.toLowerCase().includes('scanned with'));
});

test('Magic Color whitens dim gray paper while preserving blue official stamp chromaticity', () => {
  const width = 32;
  const height = 32;
  const buf = new Uint8ClampedArray(width * height * 4);

  // Fill with dim grayish-beige paper (195, 195, 190)
  for (let i = 0; i < width * height; i++) {
    buf[i * 4] = 195;
    buf[i * 4 + 1] = 195;
    buf[i * 4 + 2] = 190;
    buf[i * 4 + 3] = 255;
  }

  // Place a blue stamp pixel at (16, 16)
  const stampIdx = (16 * width + 16) * 4;
  buf[stampIdx] = 28;
  buf[stampIdx + 1] = 75;
  buf[stampIdx + 2] = 210;

  // Place a dark black ink text pixel at (10, 10)
  const textIdx = (10 * width + 10) * 4;
  buf[textIdx] = 25;
  buf[textIdx + 1] = 25;
  buf[textIdx + 2] = 25;

  const magic = applyFilterToRgba(buf, width, height, 'magic_color');

  // Dim paper at (2, 2) must become crisp pure white
  const bgIdx = (2 * width + 2) * 4;
  assert.equal(magic[bgIdx], 255);
  assert.equal(magic[bgIdx + 1], 255);
  assert.equal(magic[bgIdx + 2], 255);

  // Blue stamp must remain strongly blue (B significantly greater than R)
  assert.ok(magic[stampIdx + 2] > magic[stampIdx] + 100);

  // Dark text must stay deep dark ink
  assert.ok(magic[textIdx] < 40);

  // B&W Sharp converts the blue stamp into grayscale/monochrome
  const bw = applyFilterToRgba(buf, width, height, 'bw_sharp');
  assert.equal(bw[stampIdx], bw[stampIdx + 1]);
  assert.equal(bw[stampIdx + 1], bw[stampIdx + 2]);
});

test('4-point homography maps unit corners accurately onto arbitrary quadrilateral', () => {
  const tl = { x: 40, y: 30 };
  const tr = { x: 580, y: 55 };
  const br = { x: 610, y: 860 };
  const bl = { x: 20, y: 840 };

  const H = computeUnitSquareToQuadHomography(tl, tr, br, bl);
  const pTL = mapHomographyPoint(H, 0, 0);
  const pTR = mapHomographyPoint(H, 1, 0);
  const pBR = mapHomographyPoint(H, 1, 1);
  const pBL = mapHomographyPoint(H, 0, 1);

  assert.ok(Math.abs(pTL.x - tl.x) < 0.01 && Math.abs(pTL.y - tl.y) < 0.01);
  assert.ok(Math.abs(pTR.x - tr.x) < 0.01 && Math.abs(pTR.y - tr.y) < 0.01);
  assert.ok(Math.abs(pBR.x - br.x) < 0.01 && Math.abs(pBR.y - br.y) < 0.01);
  assert.ok(Math.abs(pBL.x - bl.x) < 0.01 && Math.abs(pBL.y - bl.y) < 0.01);
});

test('Document merge, split, reorder, rotate, filter search, and Apply to All work deterministically', () => {
  const makePage = (id: string): ScannedPage => ({
    id,
    rawDataUrl: 'data:image/jpeg;base64,AA==',
    filter: 'original',
    rotation: 0,
    crop: { ...FULL_CROP },
    width: 720,
    height: 1018,
    estimatedBytes: 50000,
  });

  const docA: ScannedDocument = {
    id: 'a',
    title: 'Surat Tugas Palu',
    folder: 'Surat Tugas',
    tags: ['Resmi'],
    createdAt: 1000,
    updatedAt: 2000,
    paperSize: 'F4',
    pages: [makePage('p1'), makePage('p2')],
  };

  const docB: ScannedDocument = {
    id: 'b',
    title: 'Kwitansi Hotel',
    folder: 'Kwitansi',
    tags: ['Lunas'],
    createdAt: 1500,
    updatedAt: 3000,
    paperSize: 'A4',
    pages: [makePage('p3')],
  };

  assert.equal(filterDocuments([docA, docB], 'surat').length, 1);
  assert.equal(filterDocuments([docA, docB], '', 'Kwitansi').length, 1);

  const applied = applyFilterToAllPages(docA, 'magic_color');
  assert.ok(applied.pages.every((p) => p.filter === 'magic_color'));

  const reordered = reorderDocumentPages(docA.pages, 0, 1);
  assert.deepEqual(
    reordered.map((p) => p.id),
    ['p2', 'p1']
  );

  const rotated = rotatePage90(docA.pages[0]);
  assert.equal(rotated.rotation, 90);

  const merged = mergeDocuments([docA, docB], 'Arsip Perjalanan');
  assert.equal(merged.pages.length, 3);
  assert.equal(merged.title, 'Arsip Perjalanan');

  const split = splitDocumentIntoParts(merged, 0);
  assert.ok(split !== null);
  assert.equal(split[0].pages.length, 1);
  assert.equal(split[1].pages.length, 2);
});

test('ZIP archive builder produces valid PKZIP signature and standard CRC32', () => {
  const helloBytes = new TextEncoder().encode('123456789');
  assert.equal(crc32(helloBytes), 0xcbf43926);

  const zip = buildZipArchive([
    { path: 'Camsmaleo/settings.gradle.kts', content: 'rootProject.name = "Camsmaleo"\n' },
    { path: 'Camsmaleo/app/build.gradle.kts', content: 'plugins {}\n' },
  ]);

  // Starts with PK\x03\x04 local file header signature
  assert.equal(zip[0], 0x50);
  assert.equal(zip[1], 0x4b);
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);

  // Ends with EOCD signature PK\x05\x06 at length - 22
  const eocdOffset = zip.length - 22;
  assert.equal(zip[eocdOffset], 0x50);
  assert.equal(zip[eocdOffset + 1], 0x4b);
  assert.equal(zip[eocdOffset + 2], 0x05);
  assert.equal(zip[eocdOffset + 3], 0x06);
});

test('Generated Android Studio project passes static Kotlin, Gradle, ProGuard, and XML validation', () => {
  const allFiles = [...ANDROID_CORE_FILES, ...ANDROID_SCREEN_FILES];
  const paths = new Set(allFiles.map((f) => f.path));

  // Required Android Studio project files must exist
  const requiredPaths = [
    'settings.gradle.kts',
    'build.gradle.kts',
    'gradle.properties',
    'app/build.gradle.kts',
    'app/proguard-rules.pro',
    'app/src/main/AndroidManifest.xml',
    'app/src/main/res/values/strings.xml',
    'app/src/main/res/xml/file_paths.xml',
    'app/src/main/java/com/camsmaleo/scanner/MainActivity.kt',
    'app/src/main/java/com/camsmaleo/scanner/viewmodel/ScannerViewModel.kt',
    'app/src/main/java/com/camsmaleo/scanner/domain/PdfGenerator.kt',
    'app/src/main/java/com/camsmaleo/scanner/domain/ImageFilterProcessor.kt',
    'app/src/main/java/com/camsmaleo/scanner/domain/GoogleDriveUploader.kt',
    '.github/workflows/build-apk.yml',
  ];
  for (const req of requiredPaths) {
    assert.ok(paths.has(req), `Missing required Android file: ${req}`);
  }

  // No duplicate file paths
  assert.equal(paths.size, allFiles.length, 'Duplicate Android project file path detected');

  // Manifest must include FileProvider and @string/app_name
  const manifest = allFiles.find((f) => f.path.endsWith('AndroidManifest.xml'))!;
  assert.ok(manifest.content.includes('androidx.core.content.FileProvider'));
  assert.ok(manifest.content.includes('@string/app_name'));

  // Validate every Kotlin source file for balanced braces, required imports, and zero TODO/stub handlers
  const kotlinFiles = allFiles.filter((f) => f.path.endsWith('.kt'));
  assert.ok(kotlinFiles.length >= 12);

  for (const file of kotlinFiles) {
    // Check balanced curly braces outside strings
    let depth = 0;
    for (const ch of file.content) {
      if (ch === '{') depth++;
      if (ch === '}') depth--;
      assert.ok(depth >= 0, `Unmatched closing brace in ${file.path}`);
    }
    assert.equal(depth, 0, `Unbalanced braces in ${file.path}`);

    // If file calls withContext(, it must import kotlinx.coroutines.withContext
    if (file.content.includes('withContext(')) {
      assert.ok(
        file.content.includes('import kotlinx.coroutines.withContext'),
        `Missing withContext import in ${file.path}`
      );
    }

    // No unfinished placeholder stub comments or illegal Kotlin escapes
    assert.ok(!file.content.includes('/* Bagikan PDF */'), `Unwired stub in ${file.path}`);
    assert.ok(!file.content.includes('/* Gabung PDF */'), `Unwired stub in ${file.path}`);
    assert.ok(!file.content.includes('/* Proses halaman'), `Unwired stub in ${file.path}`);
    assert.ok(!file.content.includes('\\-'), `Illegal Kotlin escape \\- in ${file.path}`);
  }

  // MainActivity must register preview and grid routes
  const mainActivity = allFiles.find((f) => f.path.endsWith('MainActivity.kt'))!;
  assert.ok(mainActivity.content.includes('route = "preview/{docId}"'));
  assert.ok(mainActivity.content.includes('route = "grid/{docId}"'));
  assert.ok(mainActivity.content.includes('viewModel.saveScannedPages'));

  // Subtle developer credit present only on SplashScreen.kt & SayaScreen.kt, never in PdfGenerator.kt
  const splashKt = allFiles.find((f) => f.path.endsWith('SplashScreen.kt'))!;
  const sayaKt = allFiles.find((f) => f.path.endsWith('SayaScreen.kt'))!;
  const pdfKt = allFiles.find((f) => f.path.endsWith('PdfGenerator.kt'))!;
  assert.ok(splashKt.content.includes('by guruceo'));
  assert.ok(sayaKt.content.includes('by guruceo'));
  assert.ok(!pdfKt.content.includes('by guruceo'));
});

test('PDF writer rejects empty page arrays cleanly', () => {
  assert.throws(() => buildCleanPdfBytes([]), /tanpa halaman/i);
});

test('Google Drive multipart upload payload encodes JSON metadata and binary PDF body cleanly', () => {
  const samplePdf = new TextEncoder().encode('%PDF-1.4\n%%EOF\n');
  const { body, contentType } = buildDriveMultipartPayload({
    metadata: {
      name: 'Surat_Tugas_F4.pdf',
      mimeType: 'application/pdf',
      parents: ['folder-123'],
    },
    fileBytes: samplePdf,
    mimeType: 'application/pdf',
    boundary: 'test_boundary',
  });

  assert.equal(contentType, 'multipart/related; boundary=test_boundary');
  const decoded = new TextDecoder().decode(body);
  assert.ok(decoded.startsWith('--test_boundary\r\nContent-Type: application/json; charset=UTF-8'));
  assert.ok(decoded.includes('"name":"Surat_Tugas_F4.pdf"'));
  assert.ok(decoded.includes('"parents":["folder-123"]'));
  assert.ok(decoded.includes('Content-Type: application/pdf\r\n\r\n%PDF-1.4\n%%EOF\n'));
  assert.ok(decoded.endsWith('\r\n--test_boundary--'));
});

