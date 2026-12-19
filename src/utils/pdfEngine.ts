import {
  COMPRESSION_INFO,
  PAPER_SIZE_INFO,
  type CompressionLevel,
  type PaperSize,
  type ScannedPage,
} from '../types/scanner';
import { renderProcessedPageCanvas } from './imageFilters';

export interface PdfPageDimensions {
  pageWidthPt: number;
  pageHeightPt: number;
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

/**
 * Computes exact PDF point dimensions (1 pt = 1/72 inch, 1 mm = 2.83464567 pt)
 * for A4 (210x297 mm), F4/Folio (210x330 mm), or Auto-Fit.
 */
export function computePdfPageLayout(
  paperSize: PaperSize,
  imgWidth: number,
  imgHeight: number
): PdfPageDimensions {
  const safeW = Math.max(1, imgWidth);
  const safeH = Math.max(1, imgHeight);

  if (paperSize === 'AUTO_FIT') {
    const targetW = 595.28;
    const targetH = Math.round((safeH / safeW) * targetW * 100) / 100;
    return {
      pageWidthPt: targetW,
      pageHeightPt: targetH,
      drawX: 0,
      drawY: 0,
      drawWidth: targetW,
      drawHeight: targetH,
    };
  }

  const spec = PAPER_SIZE_INFO[paperSize];
  const pageWidthPt = spec.ptWidth;
  const pageHeightPt = spec.ptHeight;

  // Small 10pt margin (~3.5mm) for clean physical printing without clipping borders
  const margin = 10;
  const availW = pageWidthPt - margin * 2;
  const availH = pageHeightPt - margin * 2;

  const scale = Math.min(availW / safeW, availH / safeH);
  const drawWidth = Math.round(safeW * scale * 100) / 100;
  const drawHeight = Math.round(safeH * scale * 100) / 100;
  const drawX = Math.round(((pageWidthPt - drawWidth) / 2) * 100) / 100;
  const drawY = Math.round(((pageHeightPt - drawHeight) / 2) * 100) / 100;

  return {
    pageWidthPt,
    pageHeightPt,
    drawX,
    drawY,
    drawWidth,
    drawHeight,
  };
}

export interface PdfJpegPageInput {
  jpegBytes: Uint8Array;
  imgWidth: number;
  imgHeight: number;
  paperSize: PaperSize;
}

function encodeAscii(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const result = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    result.set(c, offset);
    offset += c.length;
  }
  return result;
}

/**
 * Pure, zero-dependency, 100% watermark-free PDF 1.4 binary writer.
 * Embeds each page as an exact DCTDecode (JPEG) XObject placed cleanly
 * on A4 (210x297 mm), F4/Folio (210x330 mm), or Auto-Fit pages.
 */
export function buildCleanPdfBytes(pages: PdfJpegPageInput[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('Tidak dapat membuat PDF tanpa halaman.');
  }

  const objects: Uint8Array[] = [];
  // Object 1: Catalog
  // Object 2: Pages
  // For each page i (0..N-1):
  //   pageObjId    = 3 + i * 3
  //   contentObjId = 4 + i * 3
  //   imageObjId   = 5 + i * 3

  const kidsRefs: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    kidsRefs.push(`${3 + i * 3} 0 R`);
  }

  objects.push(encodeAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));
  objects.push(
    encodeAscii(
      `2 0 obj\n<< /Type /Pages /Kids [${kidsRefs.join(' ')}] /Count ${pages.length} >>\nendobj\n`
    )
  );

  pages.forEach((page, i) => {
    const pageObjId = 3 + i * 3;
    const contentObjId = 4 + i * 3;
    const imageObjId = 5 + i * 3;
    const layout = computePdfPageLayout(page.paperSize, page.imgWidth, page.imgHeight);

    const pageDict =
      `${pageObjId} 0 obj\n` +
      `<< /Type /Page /Parent 2 0 R ` +
      `/MediaBox [0 0 ${layout.pageWidthPt.toFixed(2)} ${layout.pageHeightPt.toFixed(2)}] ` +
      `/Resources << /XObject << /Im${i} ${imageObjId} 0 R >> >> ` +
      `/Contents ${contentObjId} 0 R >>\nendobj\n`;
    objects.push(encodeAscii(pageDict));

    // White background fill + crisp image placement; strictly zero watermark text
    const streamCmd =
      `q\n1 1 1 rg 0 0 ${layout.pageWidthPt.toFixed(2)} ${layout.pageHeightPt.toFixed(2)} re f\n` +
      `${layout.drawWidth.toFixed(2)} 0 0 ${layout.drawHeight.toFixed(2)} ${layout.drawX.toFixed(2)} ${layout.drawY.toFixed(2)} cm\n` +
      `/Im${i} Do\nQ\n`;
    const contentObj =
      `${contentObjId} 0 obj\n<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream\nendobj\n`;
    objects.push(encodeAscii(contentObj));

    const imgHeader = encodeAscii(
      `${imageObjId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image ` +
        `/Width ${Math.round(page.imgWidth)} /Height ${Math.round(page.imgHeight)} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 ` +
        `/Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
    );
    const imgFooter = encodeAscii('\nendstream\nendobj\n');
    objects.push(concatUint8Arrays([imgHeader, page.jpegBytes, imgFooter]));
  });

  const header = encodeAscii('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const offsets: number[] = [];
  let cursor = header.length;

  for (const obj of objects) {
    offsets.push(cursor);
    cursor += obj.length;
  }

  const xrefStart = cursor;
  let xrefStr = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xrefStr += `${String(off).padStart(10, '0')} 00000 n \n`;
  }

  const trailer =
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n` +
    `startxref\n${xrefStart}\n%%EOF\n`;

  return concatUint8Arrays([header, ...objects, encodeAscii(xrefStr + trailer)]);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function reencodeJpegForCompression(
  dataUrl: string,
  compression: CompressionLevel
): Promise<{ jpegBytes: Uint8Array; width: number; height: number }> {
  const spec = COMPRESSION_INFO[compression];
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  const scale = Math.min(1, spec.maxLongEdge / Math.max(1, img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const jpegDataUrl = canvas.toDataURL('image/jpeg', spec.jpegQuality);
  return {
    jpegBytes: dataUrlToUint8Array(jpegDataUrl),
    width: w,
    height: h,
  };
}

/**
 * Chunked async multi-page PDF exporter with live progress callback ("Memproses halaman X dari Y...")
 * to keep UI responsive across 20-50+ pages without memory freezes.
 */
export async function exportDocumentToPdfBlob(options: {
  pages: ScannedPage[];
  paperSize: PaperSize;
  compression: CompressionLevel;
  onProgress?: (current: number, total: number) => void;
}): Promise<{ blob: Blob; byteLength: number }> {
  const { pages, paperSize, compression, onProgress } = options;
  const spec = COMPRESSION_INFO[compression];
  const pdfPages: PdfJpegPageInput[] = [];

  for (let i = 0; i < pages.length; i++) {
    onProgress?.(i + 1, pages.length);
    // Yield to browser paint loop so progress indicator updates smoothly
    await new Promise((r) => setTimeout(r, 35));

    const page = pages[i];
    const processed = await renderProcessedPageCanvas({
      rawDataUrl: page.rawDataUrl,
      filter: page.filter,
      rotation: page.rotation,
      crop: page.crop,
      signature: page.signature,
      timestampOverlay: page.timestampOverlay,
      maxDimension: spec.maxLongEdge,
      jpegQuality: spec.jpegQuality,
    });

    const isDirectJpeg = processed.dataUrl.startsWith('data:image/jpeg');
    const encoded = isDirectJpeg
      ? {
          jpegBytes: dataUrlToUint8Array(processed.dataUrl),
          width: processed.width,
          height: processed.height,
        }
      : await reencodeJpegForCompression(processed.dataUrl, compression);

    pdfPages.push({
      jpegBytes: encoded.jpegBytes,
      imgWidth: encoded.width,
      imgHeight: encoded.height,
      paperSize,
    });
  }

  const pdfBytes = buildCleanPdfBytes(pdfPages);
  const copy = new Uint8Array(pdfBytes.length);
  copy.set(pdfBytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  return { blob, byteLength: pdfBytes.length };
}
