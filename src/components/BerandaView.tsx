import { useState } from 'react';
import {
  Camera,
  CreditCard,
  FileImage,
  FilePlus2,
  FileText,
  FolderOpen,
  LayoutGrid,
  Pencil,
  PenTool,
  QrCode,
  Search,
  Share2,
  X,
} from 'lucide-react';
import type { ScannedDocument } from '../types/scanner';
import {
  formatBytes,
  formatDocumentDate,
  getDocumentSizeBytes,
} from '../utils/documentLogic';
import { PAPER_SIZE_INFO } from '../types/scanner';

export type QuickShortcutAction =
  | 'scan'
  | 'alat_pdf'
  | 'impor_gambar'
  | 'impor_file'
  | 'kartu_id'
  | 'tanda_tangani'
  | 'scan_qr'
  | 'semua';

interface BerandaViewProps {
  documents: ScannedDocument[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onShortcut: (action: QuickShortcutAction) => void;
  onOpenDocument: (docId: string) => void;
  onRenameDocument: (docId: string, newTitle: string) => void;
  onQuickSharePdf: (docId: string) => void;
}

const SHORTCUTS: {
  id: QuickShortcutAction;
  label: string;
  icon: typeof Camera;
}[] = [
  { id: 'scan', label: 'Scan', icon: Camera },
  { id: 'alat_pdf', label: 'Alat PDF', icon: FileText },
  { id: 'impor_gambar', label: 'Impor Gambar', icon: FileImage },
  { id: 'impor_file', label: 'Impor File', icon: FilePlus2 },
  { id: 'kartu_id', label: 'Kartu ID', icon: CreditCard },
  { id: 'tanda_tangani', label: 'Tanda Tangani', icon: PenTool },
  { id: 'scan_qr', label: 'Scan Kode QR', icon: QrCode },
  { id: 'semua', label: 'Semua', icon: LayoutGrid },
];

export function BerandaView({
  documents,
  searchQuery,
  onSearchChange,
  onShortcut,
  onOpenDocument,
  onRenameDocument,
  onQuickSharePdf,
}: BerandaViewProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const startRename = (doc: ScannedDocument) => {
    setRenamingId(doc.id);
    setRenameDraft(doc.title);
  };

  const commitRename = (docId: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) {
      onRenameDocument(docId, trimmed);
    }
    setRenamingId(null);
  };

  return (
    <div className="space-y-7 pb-24 lg:pb-10">
      {/* Search Bar */}
      <section aria-label="Pencarian dokumen">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-4 h-4 w-4 text-slate-400 dark:text-[#94A3B8]"
            aria-hidden="true"
          />
          <label htmlFor="beranda-search" className="sr-only">
            Cari dokumen, folder, atau tag
          </label>
          <input
            id="beranda-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari dokumen, folder, atau tag..."
            className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/25 dark:border-slate-700/80 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:placeholder:text-[#94A3B8]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* 2 x 4 Quick Shortcut Grid */}
      <section aria-label="Pintasan cepat">
        <div className="grid grid-cols-4 gap-2.5 sm:gap-3 lg:grid-cols-8">
          {SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onShortcut(item.id)}
                className="group flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white px-1.5 py-2.5 text-center transition-all hover:border-[#14B8A6]/60 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-[#1E293B] dark:hover:border-[#14B8A6]/60 dark:hover:bg-slate-800/90"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14B8A6]/12 text-[#0D9488] transition-colors group-hover:bg-[#14B8A6] group-hover:text-[#0F172A] dark:text-[#14B8A6]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="line-clamp-2 w-full text-[11px] font-medium leading-tight text-slate-700 dark:text-[#F8FAFC] sm:text-xs">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Terkini Document List */}
      <section aria-label="Dokumen terkini" className="space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
            Terkini
          </h2>
          <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-[#94A3B8]">
            {documents.length} dokumen lokal
          </span>
        </div>

        {documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center dark:border-slate-700 dark:bg-[#1E293B]/60">
            <FolderOpen className="h-10 w-10 text-slate-400 dark:text-[#94A3B8]" />
            <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-[#F8FAFC]">
              {searchQuery
                ? `Tidak ada dokumen cocok untuk "${searchQuery}"`
                : 'Belum ada dokumen tersimpan'}
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-[#94A3B8]">
              {searchQuery
                ? 'Coba kata kunci lain atau bersihkan kotak pencarian.'
                : 'Mulai pindai dokumen fisik atau impor gambar dari galeri. Semua diproses 100% lokal tanpa watermark.'}
            </p>
            <button
              type="button"
              onClick={() => (searchQuery ? onSearchChange('') : onShortcut('scan'))}
              className="mt-4 rounded-xl bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
            >
              {searchQuery ? 'Tampilkan Semua' : 'Mulai Scan Baru'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {documents.map((doc) => {
              const firstPage = doc.pages[0];
              const thumbSrc = firstPage?.processedDataUrl || firstPage?.rawDataUrl;
              const sizeStr = formatBytes(getDocumentSizeBytes(doc));
              const isRenaming = renamingId === doc.id;

              return (
                <article
                  key={doc.id}
                  className="flex gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 transition-colors hover:border-[#14B8A6]/50 dark:border-slate-800 dark:bg-[#1E293B]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenDocument(doc.id)}
                    aria-label={`Lihat dokumen ${doc.title}`}
                    className="relative h-24 w-[70px] shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
                  >
                    {thumbSrc ? (
                      <img
                        src={thumbSrc}
                        alt={`Pratinjau ${doc.title}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-400">
                        <FileText className="h-6 w-6" />
                      </div>
                    )}
                    <span className="absolute bottom-1 right-1 rounded-md bg-[#0F172A]/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#F8FAFC]">
                      {doc.pages.length}
                    </span>
                  </button>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      {isRenaming ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename(doc.id);
                          }}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            type="text"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            aria-label="Nama dokumen baru"
                            autoFocus
                            className="h-8 min-w-0 flex-1 rounded-lg border border-[#14B8A6] bg-slate-50 px-2.5 text-sm font-medium text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-[#F8FAFC]"
                          />
                          <button
                            type="submit"
                            className="h-8 rounded-lg bg-[#14B8A6] px-2.5 text-xs font-semibold text-[#0F172A] whitespace-nowrap"
                          >
                            Simpan
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenDocument(doc.id)}
                          className="block w-full truncate text-left text-sm font-semibold text-slate-900 hover:text-[#0D9488] dark:text-[#F8FAFC] dark:hover:text-[#14B8A6]"
                        >
                          {doc.title}
                        </button>
                      )}

                      {/* Unboxed clean tabular metadata separated by · */}
                      <p className="mt-1 truncate text-xs tabular-nums text-slate-500 dark:text-[#94A3B8]">
                        {doc.pages.length} hal · {sizeStr} · {PAPER_SIZE_INFO[doc.paperSize].shortLabel} · {doc.folder}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                        {formatDocumentDate(doc.updatedAt)}
                      </p>
                    </div>

                    {/* Quick actions: Lihat, Ubah Nama, Bagikan */}
                    <div className="mt-2.5 flex items-center gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-700/70">
                      <button
                        type="button"
                        onClick={() => onOpenDocument(doc.id)}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0D9488] hover:bg-[#14B8A6]/10 dark:text-[#14B8A6] whitespace-nowrap"
                      >
                        Lihat
                      </button>
                      <button
                        type="button"
                        onClick={() => startRename(doc)}
                        aria-label={`Ubah nama ${doc.title}`}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Ubah Nama
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickSharePdf(doc.id)}
                        aria-label={`Bagikan PDF ${doc.title}`}
                        className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Bagikan
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
