import { useRef, useState } from 'react';
import { Check, Eraser, X } from 'lucide-react';

interface SignaturePadModalProps {
  onClose: () => void;
  onApplySignature: (dataUrl: string) => void;
}

export function SignaturePadModal({ onClose, onApplySignature }: SignaturePadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [inkColor, setInkColor] = useState<'#1D4ED8' | '#0F172A'>('#1D4ED8');

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d')!;
    const pt = getCoords(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setDrawing(true);
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d')!;
    const pt = getCoords(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    setDrawing(false);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    onApplySignature(canvas.toDataURL('image/png'));
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Buat Tanda Tangan Dokumen"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-700 bg-[#1E293B] text-[#F8FAFC] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700 px-5 py-4">
          <div>
            <h3 className="text-sm font-bold">Tanda Tangani Dokumen</h3>
            <p className="text-[11px] text-[#94A3B8]">
              Goreskan tanda tangan di area putih di bawah ini
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel tanda tangan"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInkColor('#1D4ED8')}
                aria-pressed={inkColor === '#1D4ED8'}
                className={`h-9 rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                  inkColor === '#1D4ED8'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-600 text-[#94A3B8]'
                }`}
              >
                Tinta Biru
              </button>
              <button
                type="button"
                onClick={() => setInkColor('#0F172A')}
                aria-pressed={inkColor === '#0F172A'}
                className={`h-9 rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                  inkColor === '#0F172A'
                    ? 'bg-slate-950 text-white ring-1 ring-slate-400'
                    : 'border border-slate-600 text-[#94A3B8]'
                }`}
              >
                Tinta Hitam
              </button>
            </div>

            <button
              type="button"
              onClick={handleClear}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-600 px-3 text-xs font-medium text-[#94A3B8] hover:text-white whitespace-nowrap"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              Bersihkan
            </button>
          </div>

          <canvas
            ref={canvasRef}
            width={560}
            height={220}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="h-48 w-full cursor-crosshair touch-none rounded-2xl border border-slate-300 bg-white"
          />

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl px-4 text-xs font-medium text-[#94A3B8] hover:bg-slate-800 whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!hasStroke}
              onClick={handleSave}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#14B8A6] px-4 text-xs font-bold text-[#0F172A] disabled:opacity-40 whitespace-nowrap"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Tempel ke Halaman
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
