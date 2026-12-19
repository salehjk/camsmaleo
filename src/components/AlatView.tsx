import { useState } from 'react';
import {
  BookOpen,
  Clock,
  CreditCard,
  FileImage,
  FileOutput,
  FileText,
  Images,
  Layers,
  Minimize2,
  PenTool,
  Presentation,
  QrCode,
  ScanText,
  Scissors,
  UserSquare2,
} from 'lucide-react';
import type { ToolCategory } from '../types/scanner';

export type ToolActionId =
  | 'kartu_id'
  | 'ocr'
  | 'pas_foto'
  | 'buku'
  | 'papan_tulis'
  | 'stempel_waktu'
  | 'impor_gambar'
  | 'impor_batch'
  | 'pdf_ke_gambar'
  | 'gambar_ke_pdf'
  | 'gabung_pdf'
  | 'pisah_pdf'
  | 'kompres_pdf'
  | 'tanda_tangani'
  | 'scan_qr';

interface AlatViewProps {
  onLaunchTool: (tool: ToolActionId) => void;
}

const CATEGORIES: { id: ToolCategory; label: string }[] = [
  { id: 'scan', label: 'Scan' },
  { id: 'impor', label: 'Impor' },
  { id: 'konversi', label: 'Konversi' },
  { id: 'edit', label: 'Edit' },
  { id: 'utilitas', label: 'Utilitas' },
];

const TOOLS: {
  id: ToolActionId;
  category: ToolCategory;
  title: string;
  description: string;
  icon: typeof CreditCard;
}[] = [
  {
    id: 'kartu_id',
    category: 'scan',
    title: 'Kartu ID',
    description: 'Pindai KTP, SIM, atau Kartu Pegawai rapi dalam format A4.',
    icon: CreditCard,
  },
  {
    id: 'ocr',
    category: 'scan',
    title: 'Ekstrak Teks (OCR)',
    description: 'Salin teks dari halaman dokumen pindaian secara lokal.',
    icon: ScanText,
  },
  {
    id: 'pas_foto',
    category: 'scan',
    title: 'Pas Foto',
    description: 'Pindai pas foto resmi dengan pemotongan sudut presisi.',
    icon: UserSquare2,
  },
  {
    id: 'buku',
    category: 'scan',
    title: 'Buku',
    description: 'Mode batch multi-halaman untuk memindai bab buku beruntun.',
    icon: BookOpen,
  },
  {
    id: 'papan_tulis',
    category: 'scan',
    title: 'Papan Tulis',
    description: 'Luruskan foto papan tulis rapat dan bersihkan bayangan.',
    icon: Presentation,
  },
  {
    id: 'stempel_waktu',
    category: 'scan',
    title: 'Stempel Waktu',
    description: 'Bubuhkan tanggal & jam verifikasi pada dokumen aktif.',
    icon: Clock,
  },
  {
    id: 'impor_gambar',
    category: 'impor',
    title: 'Impor Gambar',
    description: 'Pilih banyak foto sekaligus dari galeri perangkat Anda.',
    icon: FileImage,
  },
  {
    id: 'impor_batch',
    category: 'impor',
    title: 'Batch Multi-Halaman',
    description: 'Tambahkan hingga 50+ halaman beruntun dalam satu dokumen.',
    icon: Images,
  },
  {
    id: 'pdf_ke_gambar',
    category: 'konversi',
    title: 'PDF ke Gambar',
    description: 'Unduh seluruh halaman dokumen sebagai gambar JPG tajam.',
    icon: FileOutput,
  },
  {
    id: 'gambar_ke_pdf',
    category: 'konversi',
    title: 'Gambar ke PDF A4/F4',
    description: 'Konversi foto menjadi PDF resmi A4 atau F4 tanpa watermark.',
    icon: FileText,
  },
  {
    id: 'gabung_pdf',
    category: 'edit',
    title: 'Gabung PDF',
    description: 'Satukan beberapa arsip dokumen ke dalam satu berkas PDF.',
    icon: Layers,
  },
  {
    id: 'pisah_pdf',
    category: 'edit',
    title: 'Pisah PDF',
    description: 'Pisahkan halaman dokumen multi-halaman menjadi dua berkas.',
    icon: Scissors,
  },
  {
    id: 'kompres_pdf',
    category: 'edit',
    title: 'Kompres PDF',
    description: 'Perkecil ukuran file untuk pengiriman hemat kuota WhatsApp.',
    icon: Minimize2,
  },
  {
    id: 'tanda_tangani',
    category: 'edit',
    title: 'Tanda Tangani',
    description: 'Gambar tanda tangan tinta basah dan tempelkan ke halaman.',
    icon: PenTool,
  },
  {
    id: 'scan_qr',
    category: 'utilitas',
    title: 'Scan Kode QR',
    description: 'Buka pemindai kamera lokal untuk membaca kode QR dokumen.',
    icon: QrCode,
  },
];

export function AlatView({ onLaunchTool }: AlatViewProps) {
  const [activeCategory, setActiveCategory] = useState<ToolCategory>('scan');

  const filteredTools = TOOLS.filter((t) => t.category === activeCategory);

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
          Pusat Alat Dokumen
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
          Seluruh pemrosesan berjalan 100% lokal di perangkat tanpa unggah cloud dan tanpa watermark.
        </p>
      </div>

      {/* Horizontal Category Tabs */}
      <div
        role="tablist"
        aria-label="Kategori alat dokumen"
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5 dark:border-slate-800 dark:bg-[#1E293B]"
      >
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`h-10 shrink-0 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#14B8A6] text-[#0F172A]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Tool Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filteredTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onLaunchTool(tool.id)}
              className="group flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition-all hover:border-[#14B8A6]/60 hover:bg-slate-50 active:scale-[0.99] dark:border-slate-800 dark:bg-[#1E293B] dark:hover:border-[#14B8A6]/60 dark:hover:bg-slate-800/80"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#14B8A6]/12 text-[#0D9488] transition-colors group-hover:bg-[#14B8A6] group-hover:text-[#0F172A] dark:text-[#14B8A6]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  {tool.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-[#94A3B8]">
                  {tool.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
