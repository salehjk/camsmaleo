export type FilterMode =
  | 'magic_color'
  | 'original'
  | 'grayscale'
  | 'bw_sharp'
  | 'remove_shadow';

export type PaperSize = 'A4' | 'F4' | 'AUTO_FIT';

export type CompressionLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export type ThemeMode = 'dark' | 'light';

export type MainTab = 'beranda' | 'file' | 'alat' | 'saya';

export type ToolCategory = 'scan' | 'impor' | 'konversi' | 'edit' | 'utilitas';

export interface Point2D {
  /** Normalized 0..1 coordinates relative to image width/height */
  x: number;
  y: number;
}

export interface CropQuad {
  topLeft: Point2D;
  topRight: Point2D;
  bottomRight: Point2D;
  bottomLeft: Point2D;
}

export interface SignatureOverlay {
  dataUrl: string;
  /** Normalized position & size 0..1 */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ScannedPage {
  id: string;
  /** Raw unedited capture data URL (JPEG/PNG) */
  rawDataUrl: string;
  /** Cached processed preview data URL */
  processedDataUrl?: string;
  filter: FilterMode;
  rotation: 0 | 90 | 180 | 270;
  crop: CropQuad;
  signature?: SignatureOverlay;
  timestampOverlay?: string;
  ocrText?: string;
  width: number;
  height: number;
  estimatedBytes: number;
}

export interface ScannedDocument {
  id: string;
  title: string;
  folder: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  paperSize: PaperSize;
  pages: ScannedPage[];
}

export interface AppSettings {
  defaultPaperSize: PaperSize;
  defaultFilter: FilterMode;
  theme: ThemeMode;
}

export const DEFAULT_CROP: CropQuad = {
  topLeft: { x: 0.03, y: 0.03 },
  topRight: { x: 0.97, y: 0.03 },
  bottomRight: { x: 0.97, y: 0.97 },
  bottomLeft: { x: 0.03, y: 0.97 },
};

export const FULL_CROP: CropQuad = {
  topLeft: { x: 0, y: 0 },
  topRight: { x: 1, y: 0 },
  bottomRight: { x: 1, y: 1 },
  bottomLeft: { x: 0, y: 1 },
};

export const FILTER_LABELS: Record<FilterMode, string> = {
  magic_color: 'Magic Color',
  original: 'Asli',
  grayscale: 'Grayscale',
  bw_sharp: 'B&W Sharp',
  remove_shadow: 'Hapus Bayangan',
};

export const PAPER_SIZE_INFO: Record<
  PaperSize,
  { label: string; shortLabel: string; mmWidth: number; mmHeight: number; ptWidth: number; ptHeight: number }
> = {
  A4: {
    label: 'A4 (210 × 297 mm)',
    shortLabel: 'A4',
    mmWidth: 210,
    mmHeight: 297,
    ptWidth: 595.28,
    ptHeight: 841.89,
  },
  F4: {
    label: 'F4 / Folio (210 × 330 mm)',
    shortLabel: 'F4',
    mmWidth: 210,
    mmHeight: 330,
    ptWidth: 595.28,
    ptHeight: 935.43,
  },
  AUTO_FIT: {
    label: 'Sesuai Rasio Foto (Auto-Fit)',
    shortLabel: 'Auto-Fit',
    mmWidth: 210,
    mmHeight: 297,
    ptWidth: 595.28,
    ptHeight: 841.89,
  },
};

export const COMPRESSION_INFO: Record<
  CompressionLevel,
  { label: string; description: string; jpegQuality: number; maxLongEdge: number }
> = {
  HIGH: {
    label: 'Tinggi (Cetak)',
    description: 'Resolusi cetak tajam, ideal untuk arsip resmi',
    jpegQuality: 0.92,
    maxLongEdge: 1800,
  },
  MEDIUM: {
    label: 'Sedang (Standar)',
    description: 'Seimbang antara kejernihan teks dan ukuran file',
    jpegQuality: 0.78,
    maxLongEdge: 1400,
  },
  LOW: {
    label: 'Kecil (Hemat Kuota WA)',
    description: 'Ringan & cepat dikirim lewat WhatsApp/Email',
    jpegQuality: 0.56,
    maxLongEdge: 1020,
  },
};

export const DEFAULT_FOLDERS = [
  'Umum',
  'Surat Tugas',
  'Kwitansi',
  'KTP/Identitas',
];
