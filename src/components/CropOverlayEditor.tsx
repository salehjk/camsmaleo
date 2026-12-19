import { useRef, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { DEFAULT_CROP, FULL_CROP, type CropQuad, type Point2D } from '../types/scanner';

interface CropOverlayEditorProps {
  rawDataUrl: string;
  initialCrop: CropQuad;
  onCancel: () => void;
  onApply: (crop: CropQuad) => void;
}

type CornerKey = keyof CropQuad;

const CORNERS: { key: CornerKey; label: string }[] = [
  { key: 'topLeft', label: 'Sudut kiri atas' },
  { key: 'topRight', label: 'Sudut kanan atas' },
  { key: 'bottomRight', label: 'Sudut kanan bawah' },
  { key: 'bottomLeft', label: 'Sudut kiri bawah' },
];

export function CropOverlayEditor({
  rawDataUrl,
  initialCrop,
  onCancel,
  onApply,
}: CropOverlayEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [crop, setCrop] = useState<CropQuad>(initialCrop);
  const [activeCorner, setActiveCorner] = useState<CornerKey | null>(null);

  const updatePointFromEvent = (key: CornerKey, e: React.PointerEvent) => {
    const box = containerRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0 || box.height <= 0) return;
    const x = Math.max(0.01, Math.min(0.99, (e.clientX - box.left) / box.width));
    const y = Math.max(0.01, Math.min(0.99, (e.clientY - box.top) / box.height));
    setCrop((prev) => ({
      ...prev,
      [key]: { x, y } satisfies Point2D,
    }));
  };

  const polygonPoints = `${crop.topLeft.x * 100},${crop.topLeft.y * 100} ${crop.topRight.x * 100},${crop.topRight.y * 100} ${crop.bottomRight.x * 100},${crop.bottomRight.y * 100} ${crop.bottomLeft.x * 100},${crop.bottomLeft.y * 100}`;

  return (
    <div className="flex h-full flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#F8FAFC]">
            Potong &amp; Luruskan Perspektif (4 Sudut)
          </h3>
          <p className="text-[11px] text-[#94A3B8]">
            Geser 4 titik sudut teal mengikuti tepi kertas dokumen untuk meluruskan dokumen miring.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCrop(DEFAULT_CROP)}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-700 px-3 text-xs font-medium text-[#94A3B8] hover:text-white whitespace-nowrap"
          >
            Auto-Edge
          </button>
          <button
            type="button"
            onClick={() => setCrop(FULL_CROP)}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-700 px-3 text-xs font-medium text-[#94A3B8] hover:text-white whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Penuh
          </button>
        </div>
      </div>

      {/* Interactive Image + SVG Quad Overlay */}
      <div className="flex flex-1 items-center justify-center overflow-hidden">
        <div
          ref={containerRef}
          className="relative inline-block max-h-[58vh] select-none touch-none overflow-hidden rounded-xl border border-slate-700"
        >
          <img
            src={rawDataUrl}
            alt="Area potong 4 sudut"
            draggable={false}
            className="block max-h-[58vh] w-auto object-contain"
          />

          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <polygon
              points={polygonPoints}
              fill="rgba(20, 184, 166, 0.14)"
              stroke="#14B8A6"
              strokeWidth="0.9"
            />
          </svg>

          {CORNERS.map(({ key, label }) => {
            const pt = crop[key];
            return (
              <button
                key={key}
                type="button"
                aria-label={label}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setActiveCorner(key);
                  updatePointFromEvent(key, e);
                }}
                onPointerMove={(e) => {
                  if (activeCorner === key) {
                    updatePointFromEvent(key, e);
                  }
                }}
                onPointerUp={() => setActiveCorner(null)}
                onPointerCancel={() => setActiveCorner(null)}
                style={{
                  left: `${pt.x * 100}%`,
                  top: `${pt.y * 100}%`,
                }}
                className="absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-2 border-[#0F172A] bg-[#14B8A6] shadow-lg active:cursor-grabbing"
              >
                <span className="h-2 w-2 rounded-full bg-[#0F172A]" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700 px-4 text-xs font-semibold text-[#94A3B8] hover:text-white whitespace-nowrap"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          Batal
        </button>
        <button
          type="button"
          onClick={() => onApply(crop)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#14B8A6] px-4 text-xs font-bold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Terapkan Perspektif
        </button>
      </div>
    </div>
  );
}
