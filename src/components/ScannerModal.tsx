import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FilePlus2,
  ImagePlus,
  Layers,
  X,
} from 'lucide-react';
import {
  DEFAULT_CROP,
  FULL_CROP,
  type FilterMode,
  type ScannedPage,
} from '../types/scanner';
import {
  generateSampleDocumentDataUrl,
  type SampleTemplateId,
} from '../utils/sampleDocuments';

interface ScannerModalProps {
  defaultFilter: FilterMode;
  initialMode?: 'camera' | 'import' | 'id_card';
  titleHint?: string;
  isAppendMode?: boolean;
  onClose: () => void;
  onFinishBatch: (pages: ScannedPage[], suggestedTitle: string, suggestedFolder: string) => void;
}

export function ScannerModal({
  defaultFilter,
  initialMode = 'camera',
  titleHint,
  isAppendMode = false,
  onClose,
  onFinishBatch,
}: ScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPages, setCapturedPages] = useState<ScannedPage[]>([]);
  const [flashActive, setFlashActive] = useState(false);
  const [docTitle, setDocTitle] = useState(
    titleHint || (initialMode === 'id_card' ? 'Scan Kartu Identitas' : `Scan Camsmaleo ${new Date().toLocaleDateString('id-ID')}`)
  );

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let cancelled = false;

    async function initCamera() {
      if (initialMode === 'import') {
        setCameraError('Mode impor galeri aktif. Pilih satu atau banyak gambar sekaligus.');
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Kamera perangkat tidak tersedia di peramban ini. Gunakan tombol Impor Gambar atau Contoh Dokumen di bawah.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        activeStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError('Izin kamera belum aktif atau perangkat tidak memiliki kamera. Anda tetap dapat mengimpor banyak gambar atau menguji Batch Scan dengan contoh dokumen resmi.');
        }
      }
    }

    initCamera();
    return () => {
      cancelled = true;
      activeStream?.getTracks().forEach((t) => t.stop());
    };
  }, [initialMode]);

  const triggerShutterFeedback = () => {
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 160);
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !cameraReady) return;

    const w = video.videoWidth || 960;
    const h = video.videoHeight || 1280;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

    triggerShutterFeedback();
    setCapturedPages((prev) => [
      ...prev,
      {
        id: `scan-${Date.now()}-${prev.length + 1}`,
        rawDataUrl: dataUrl,
        filter: defaultFilter,
        rotation: 0,
        crop: { ...DEFAULT_CROP },
        width: w,
        height: h,
        estimatedBytes: Math.round(dataUrl.length * 0.74),
      },
    ]);
  };

  const captureSamplePage = (template: SampleTemplateId) => {
    const nextNum = capturedPages.length + 1;
    const sample = generateSampleDocumentDataUrl(template, nextNum);
    triggerShutterFeedback();
    setCapturedPages((prev) => [
      ...prev,
      {
        id: `sample-${Date.now()}-${prev.length + 1}`,
        rawDataUrl: sample.dataUrl,
        filter: defaultFilter,
        rotation: 0,
        crop: { ...FULL_CROP },
        ocrText: sample.ocrText,
        width: sample.width,
        height: sample.height,
        estimatedBytes: Math.round(sample.dataUrl.length * 0.74),
      },
    ]);
  };

  const handleImportFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imported: ScannedPage[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;

      const dataUrl = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
      if (!dataUrl) continue;

      const dims = await new Promise<{ w: number; h: number }>((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.width || 720, h: img.height || 1018 });
        img.onerror = () => resolve({ w: 720, h: 1018 });
        img.src = dataUrl;
      });

      imported.push({
        id: `imp-${Date.now()}-${i}`,
        rawDataUrl: dataUrl,
        filter: defaultFilter,
        rotation: 0,
        crop: { ...FULL_CROP },
        width: dims.w,
        height: dims.h,
        estimatedBytes: Math.max(file.size, Math.round(dataUrl.length * 0.74)),
      });
    }

    if (imported.length > 0) {
      setCapturedPages((prev) => [...prev, ...imported]);
    }
  };

  const lastThumb = capturedPages[capturedPages.length - 1]?.rawDataUrl;
  const suggestedFolder =
    initialMode === 'id_card' ? 'KTP/Identitas' : 'Umum';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/90 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Pemindai Batch Multi-Halaman"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-700 bg-[#0F172A] text-[#F8FAFC] shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-bold text-[#F8FAFC]">
              {initialMode === 'id_card'
                ? 'Pemindai Kartu ID (KTP / Identitas)'
                : 'Batch Scan · Auto-Edge Detection'}
            </h2>
            <p className="text-[11px] text-[#94A3B8]">
              Dukungan multi-halaman (50+ halaman) · Diproses lokal tanpa watermark
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemindai"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Viewfinder / Batch Stage */}
        <div className="relative flex-1 overflow-y-auto p-5">
          <div className="relative mx-auto flex min-h-[280px] max-w-xl flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-[#1E293B]">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-[300px] w-full object-cover ${cameraReady ? 'block' : 'hidden'}`}
            />

            {cameraReady && (
              <div className="pointer-events-none absolute inset-6 rounded-xl border-2 border-[#14B8A6]/80">
                <span className="absolute -left-1 -top-1 h-5 w-5 border-l-4 border-t-4 border-[#14B8A6]" />
                <span className="absolute -right-1 -top-1 h-5 w-5 border-r-4 border-t-4 border-[#14B8A6]" />
                <span className="absolute -bottom-1 -left-1 h-5 w-5 border-b-4 border-l-4 border-[#14B8A6]" />
                <span className="absolute -bottom-1 -right-1 h-5 w-5 border-b-4 border-r-4 border-[#14B8A6]" />
              </div>
            )}

            {!cameraReady && (
              <div className="flex flex-col items-center justify-center p-6 text-center">
                <Camera className="h-10 w-10 text-[#14B8A6]" aria-hidden="true" />
                <p className="mt-3 max-w-md text-xs leading-relaxed text-[#94A3B8]">
                  {cameraError || 'Menyiapkan kamera perangkat...'}
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#14B8A6] px-4 text-xs font-semibold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    Impor Banyak Gambar
                  </button>
                </div>
              </div>
            )}

            {flashActive && (
              <div className="pointer-events-none absolute inset-0 bg-white/60 transition-opacity" />
            )}
          </div>

          {/* Instant Realistic Sample Batch Capture Bar */}
          <div className="mx-auto mt-4 max-w-xl rounded-2xl border border-slate-800 bg-[#1E293B]/80 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#F8FAFC]">
                Tangkap Halaman Contoh (Uji Batch Scan &amp; Magic Color)
              </p>
              <span className="font-mono text-[11px] tabular-nums text-[#14B8A6]">
                {capturedPages.length} hal siap
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => captureSamplePage('surat_tugas')}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0F172A] px-2.5 text-xs font-medium text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                Surat Tugas
              </button>
              <button
                type="button"
                onClick={() => captureSamplePage('surat_lampiran')}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0F172A] px-2.5 text-xs font-medium text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
              >
                <Layers className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                Lampiran
              </button>
              <button
                type="button"
                onClick={() => captureSamplePage('kwitansi')}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0F172A] px-2.5 text-xs font-medium text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                Kwitansi
              </button>
              <button
                type="button"
                onClick={() => captureSamplePage('ktp_id')}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0F172A] px-2.5 text-xs font-medium text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                Kartu ID
              </button>
            </div>

            {isAppendMode ? (
              <p className="mt-3 rounded-xl border border-[#14B8A6]/30 bg-[#14B8A6]/10 px-3 py-2 text-[11px] text-[#F8FAFC]">
                Mode sisip halaman: halaman yang dipindai akan ditambahkan langsung ke dokumen yang sedang dibuka.
              </p>
            ) : (
              <div className="mt-3">
                <label htmlFor="batch-doc-title" className="block text-[11px] text-[#94A3B8]">
                  Nama Dokumen Hasil Scan
                </label>
                <input
                  id="batch-doc-title"
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-700 bg-[#0F172A] px-3 text-xs text-[#F8FAFC] focus:border-[#14B8A6] focus:outline-none"
                />
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleImportFiles(e.target.files);
              e.currentTarget.value = '';
            }}
          />
        </div>

        {/* Bottom Camera Controls Bar: Last Thumbnail + Page Badge | Shutter | Finish */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-800 bg-[#1E293B] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-10 overflow-hidden rounded-lg border border-slate-600 bg-[#0F172A]">
              {lastThumb ? (
                <img
                  src={lastThumb}
                  alt="Halaman terakhir dipindai"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-500">
                  0
                </div>
              )}
              <span
                data-testid="batch-page-count"
                className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#14B8A6] px-1 font-mono text-[10px] font-bold tabular-nums text-[#0F172A]"
              >
                {capturedPages.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700 px-3 text-xs font-medium text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
            >
              <ImagePlus className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
              Galeri
            </button>
          </div>

          {cameraReady && (
            <button
              type="button"
              onClick={captureFromCamera}
              aria-label="Jepret halaman dokumen"
              className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#14B8A6]/40 bg-[#14B8A6] text-[#0F172A] shadow-lg active:scale-95"
            >
              <Camera className="h-6 w-6" />
            </button>
          )}

          <button
            type="button"
            disabled={capturedPages.length === 0}
            onClick={() =>
              onFinishBatch(
                capturedPages,
                docTitle.trim() || `Scan Camsmaleo (${capturedPages.length} Hal)`,
                suggestedFolder
              )
            }
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#14B8A6] px-5 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#0D9488] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Selesai ({capturedPages.length})
          </button>
        </div>
      </div>
    </div>
  );
}
