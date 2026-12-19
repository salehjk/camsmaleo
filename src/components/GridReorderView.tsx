import {
  ArrowLeft,
  ArrowRight,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { FILTER_LABELS, type ScannedPage } from '../types/scanner';

interface GridReorderViewProps {
  pages: ScannedPage[];
  activeIndex: number;
  onSelectPage: (index: number) => void;
  onMovePage: (fromIndex: number, toIndex: number) => void;
  onRotatePage: (index: number) => void;
  onDeletePage: (index: number) => void;
  onInsertPage: () => void;
  onClose: () => void;
}

export function GridReorderView({
  pages,
  activeIndex,
  onSelectPage,
  onMovePage,
  onRotatePage,
  onDeletePage,
  onInsertPage,
  onClose,
}: GridReorderViewProps) {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#F8FAFC]">
            Manajemen Halaman ({pages.length} Halaman)
          </h3>
          <p className="text-[11px] text-[#94A3B8]">
            Urutkan ulang halaman, putar 90°, sisipkan halaman baru, atau hapus halaman.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onInsertPage}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#14B8A6] px-3.5 text-xs font-bold text-[#0F172A] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Sisipkan Halaman
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-slate-700 px-3.5 text-xs font-semibold text-[#F8FAFC] hover:bg-slate-800 whitespace-nowrap"
          >
            Selesai
          </button>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4">
        {pages.map((page, index) => {
          const thumb = page.processedDataUrl || page.rawDataUrl;
          const isCurrent = index === activeIndex;

          return (
            <div
              key={page.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-[#1E293B] p-2.5 transition-colors ${
                isCurrent ? 'border-[#14B8A6]' : 'border-slate-700/80'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectPage(index);
                  onClose();
                }}
                className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#0F172A]"
              >
                <img
                  src={thumb}
                  alt={`Halaman ${index + 1}`}
                  className="h-full w-full object-contain"
                />
                <span className="absolute left-2 top-2 rounded-md bg-[#0F172A]/85 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#F8FAFC]">
                  {index + 1}
                </span>
              </button>

              <p className="mt-2 truncate text-[11px] text-[#94A3B8]">
                {FILTER_LABELS[page.filter]}
                {page.rotation > 0 ? ` · ${page.rotation}°` : ''}
              </p>

              <div className="mt-2 flex items-center justify-between gap-1 border-t border-slate-700/70 pt-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => onMovePage(index, index - 1)}
                    aria-label={`Geser halaman ${index + 1} ke kiri`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-slate-800 hover:text-white disabled:opacity-30"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === pages.length - 1}
                    onClick={() => onMovePage(index, index + 1)}
                    aria-label={`Geser halaman ${index + 1} ke kanan`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-slate-800 hover:text-white disabled:opacity-30"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onRotatePage(index)}
                    aria-label={`Putar halaman ${index + 1} 90 derajat`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#14B8A6] hover:bg-slate-800"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={pages.length <= 1}
                    onClick={() => onDeletePage(index)}
                    aria-label={`Hapus halaman ${index + 1}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-400 hover:bg-rose-950/60 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
