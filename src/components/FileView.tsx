import { useState } from 'react';
import {
  CheckSquare,
  FileText,
  FolderPlus,
  Layers,
  Share2,
  Square,
  Trash2,
} from 'lucide-react';
import type { ScannedDocument } from '../types/scanner';
import { PAPER_SIZE_INFO } from '../types/scanner';
import {
  formatBytes,
  formatDocumentDate,
  getDocumentSizeBytes,
} from '../utils/documentLogic';

interface FileViewProps {
  documents: ScannedDocument[];
  folders: string[];
  activeFolder: string;
  onSelectFolder: (folder: string) => void;
  onCreateFolder: (folderName: string) => void;
  onOpenDocument: (docId: string) => void;
  onMergeSelected: (docIds: string[]) => void;
  onDeleteSelected: (docIds: string[]) => void;
  onShareSelected: (docIds: string[]) => void;
}

export function FileView({
  documents,
  folders,
  activeFolder,
  onSelectFolder,
  onCreateFolder,
  onOpenDocument,
  onMergeSelected,
  onDeleteSelected,
  onShareSelected,
}: FileViewProps) {
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addingFolder, setAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const allTabs = ['Semua', ...folders];
  const visibleDocs =
    activeFolder === 'Semua'
      ? documents
      : documents.filter((d) => d.folder === activeFolder);

  const validSelectedIds = selectedIds.filter((id) =>
    visibleDocs.some((d) => d.id === id)
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds([]);
  };

  const handleAddFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed);
    onSelectFolder(trimmed);
    setNewFolderName('');
    setAddingFolder(false);
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
            Arsip File Lokal
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
            Tersimpan offline di perangkat · {documents.length} dokumen dalam {folders.length} folder
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAddingFolder((v) => !v)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-[#14B8A6] dark:border-slate-700 dark:bg-[#1E293B] dark:text-[#F8FAFC] whitespace-nowrap"
          >
            <FolderPlus className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
            Folder Baru
          </button>
          <button
            type="button"
            onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectMode
                ? 'bg-[#14B8A6] text-[#0F172A]'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-[#14B8A6] dark:border-slate-700 dark:bg-[#1E293B] dark:text-[#F8FAFC]'
            }`}
          >
            <CheckSquare className="h-4 w-4" aria-hidden="true" />
            {selectMode ? 'Selesai Pilih' : 'Pilih Banyak'}
          </button>
        </div>
      </div>

      {/* Add Folder Inline Form */}
      {addingFolder && (
        <form
          onSubmit={handleAddFolder}
          className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-[#1E293B]"
        >
          <label htmlFor="new-folder-name" className="sr-only">
            Nama folder baru
          </label>
          <input
            id="new-folder-name"
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Contoh: Pajak 2026, Sertifikat..."
            autoFocus
            className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-[#14B8A6] focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
          />
          <button
            type="submit"
            className="h-10 rounded-xl bg-[#14B8A6] px-4 text-xs font-semibold text-[#0F172A] whitespace-nowrap"
          >
            Buat Folder
          </button>
          <button
            type="button"
            onClick={() => setAddingFolder(false)}
            className="h-10 rounded-xl px-3 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Batal
          </button>
        </form>
      )}

      {/* Folder Tabs */}
      <div
        role="tablist"
        aria-label="Filter folder dokumen"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {allTabs.map((folder) => {
          const count =
            folder === 'Semua'
              ? documents.length
              : documents.filter((d) => d.folder === folder).length;
          const active = activeFolder === folder;
          return (
            <button
              key={folder}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => {
                setSelectedIds([]);
                onSelectFolder(folder);
              }}
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#14B8A6] text-[#0F172A]'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#1E293B] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC]'
              }`}
            >
              <span>{folder}</span>
              <span className="font-mono text-[11px] tabular-nums opacity-80">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Multi-Select Batch Action Toolbar */}
      {selectMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#14B8A6]/40 bg-[#14B8A6]/10 px-4 py-3">
          <span className="text-xs font-semibold tabular-nums text-slate-900 dark:text-[#F8FAFC]">
            {validSelectedIds.length} dokumen dipilih
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={validSelectedIds.length < 2}
              onClick={() => {
                onMergeSelected(validSelectedIds);
                exitSelectMode();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#14B8A6] px-3.5 text-xs font-semibold text-[#0F172A] disabled:opacity-40 whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Gabung PDF
            </button>
            <button
              type="button"
              disabled={validSelectedIds.length === 0}
              onClick={() => {
                onShareSelected(validSelectedIds);
                exitSelectMode();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-[#1E293B] dark:text-[#F8FAFC] whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Bagikan
            </button>
            <button
              type="button"
              disabled={validSelectedIds.length === 0}
              onClick={() => {
                onDeleteSelected(validSelectedIds);
                exitSelectMode();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white disabled:opacity-40 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Hapus Massal
            </button>
          </div>
        </div>
      )}

      {/* Document Grid */}
      {visibleDocs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center dark:border-slate-700 dark:bg-[#1E293B]/60">
          <p className="text-sm font-semibold text-slate-800 dark:text-[#F8FAFC]">
            Folder &ldquo;{activeFolder}&rdquo; masih kosong
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
            Dokumen yang dipindai atau dipindahkan ke folder ini akan tampil di sini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibleDocs.map((doc) => {
            const selected = selectedIds.includes(doc.id);
            const firstPage = doc.pages[0];
            const thumb = firstPage?.processedDataUrl || firstPage?.rawDataUrl;

            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => (selectMode ? toggleSelect(doc.id) : onOpenDocument(doc.id))}
                className={`flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-colors ${
                  selected
                    ? 'border-[#14B8A6] bg-[#14B8A6]/10'
                    : 'border-slate-200/80 bg-white hover:border-[#14B8A6]/50 dark:border-slate-800 dark:bg-[#1E293B]'
                }`}
              >
                {selectMode && (
                  <span className="shrink-0 text-[#14B8A6]">
                    {selected ? (
                      <CheckSquare className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Square className="h-5 w-5 text-slate-400" aria-hidden="true" />
                    )}
                  </span>
                )}

                <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-900">
                  {thumb ? (
                    <img src={thumb} alt={doc.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <FileText className="h-5 w-5" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                    {doc.title}
                  </p>
                  <p className="mt-1 truncate text-xs tabular-nums text-slate-500 dark:text-[#94A3B8]">
                    {doc.pages.length} hal · {formatBytes(getDocumentSizeBytes(doc))} · {PAPER_SIZE_INFO[doc.paperSize].shortLabel}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                    {doc.folder}
                    {doc.tags.length > 0 ? ` · ${doc.tags.join(', ')}` : ''} · {formatDocumentDate(doc.updatedAt)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
