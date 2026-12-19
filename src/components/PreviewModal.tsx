import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudUpload,
  Copy,
  Crop,
  Download,
  ExternalLink,
  FileText,
  Grid2x2,
  HardDrive,
  ImageDown,
  Loader2,
  Minimize2,
  MoreVertical,
  PenTool,
  Plus,
  Printer,
  RotateCw,
  ScanText,
  Scissors,
  Share2,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import {
  COMPRESSION_INFO,
  FILTER_LABELS,
  PAPER_SIZE_INFO,
  type CompressionLevel,
  type CropQuad,
  type FilterMode,
  type PaperSize,
  type ScannedDocument,
} from '../types/scanner';
import { renderProcessedPageCanvas } from '../utils/imageFilters';
import { exportDocumentToPdfBlob } from '../utils/pdfEngine';
import { formatBytes } from '../utils/documentLogic';
import type { User } from 'firebase/auth';
import { CropOverlayEditor } from './CropOverlayEditor';
import { GridReorderView } from './GridReorderView';
import { SignaturePadModal } from './SignaturePadModal';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  DriveAuthExpiredError,
  uploadBlobToGoogleDrive,
} from '../services/googleDrive';

interface PreviewModalProps {
  document: ScannedDocument;
  initialSubView?: 'preview' | 'export' | 'signature' | 'ocr' | 'more';
  onClose: () => void;
  onUpdateDocument: (next: ScannedDocument) => void;
  onInsertPage: () => void;
  onSplitDocument: (splitAfterIndex: number) => void;
  onNotify: (message: string) => void;
  googleUser: User | null;
  driveToken: string | null;
  isSigningIn: boolean;
  onGoogleSignIn: () => Promise<string | null>;
  onDriveAuthExpired: () => void;
  onDriveUploaded: () => void;
}

const FILTER_ORDER: FilterMode[] = [
  'magic_color',
  'original',
  'grayscale',
  'bw_sharp',
  'remove_shadow',
];

export function PreviewModal({
  document: doc,
  initialSubView = 'preview',
  onClose,
  onUpdateDocument,
  onInsertPage,
  onSplitDocument,
  onNotify,
  googleUser,
  driveToken,
  isSigningIn,
  onGoogleSignIn,
  onDriveAuthExpired,
  onDriveUploaded,
}: PreviewModalProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const [rendering, setRendering] = useState(false);
  const [renderedSrc, setRenderedSrc] = useState<string>('');

  const [mode, setMode] = useState<'preview' | 'crop' | 'grid'>('preview');
  const [showMoreSheet, setShowMoreSheet] = useState(initialSubView === 'more');
  const [showExportDialog, setShowExportDialog] = useState(initialSubView === 'export');
  const [showSignaturePad, setShowSignaturePad] = useState(initialSubView === 'signature');
  const [showOcrSheet, setShowOcrSheet] = useState(initialSubView === 'ocr');

  const [renameDraft, setRenameDraft] = useState(doc.title);
  const [tagDraft, setTagDraft] = useState('');
  const [addingTag, setAddingTag] = useState(false);

  const [exportDestination, setExportDestination] = useState<'local' | 'drive'>('local');
  const [exportPaper, setExportPaper] = useState<PaperSize>(doc.paperSize);
  const [exportCompression, setExportCompression] = useState<CompressionLevel>('MEDIUM');
  const [exportProgress, setExportProgress] = useState<{
    active: boolean;
    current: number;
    total: number;
    statusLabel?: string;
  }>({ active: false, current: 0, total: 0 });
  const [lastExportResult, setLastExportResult] = useState<{
    filename: string;
    sizeBytes: number;
    paperSize: PaperSize;
    destination: 'local' | 'drive';
    driveLink?: string;
  } | null>(null);

  const safeIndex = Math.min(pageIndex, Math.max(0, doc.pages.length - 1));
  const activePage = doc.pages[safeIndex];
  const latestDocRef = useRef(doc);
  latestDocRef.current = doc;
  const latestUpdateRef = useRef(onUpdateDocument);
  latestUpdateRef.current = onUpdateDocument;

  useEffect(() => {
    setRenameDraft(doc.title);
  }, [doc.title]);

  // Render active page through our live pixel filter / homography / signature pipeline
  useEffect(() => {
    if (!activePage) return;
    let cancelled = false;
    setRendering(true);
    const pageId = activePage.id;
    const needsThumbSync = !activePage.processedDataUrl;

    renderProcessedPageCanvas({
      rawDataUrl: activePage.rawDataUrl,
      filter: activePage.filter,
      rotation: activePage.rotation,
      crop: activePage.crop,
      signature: activePage.signature,
      timestampOverlay: activePage.timestampOverlay,
      maxDimension: 1120,
    })
      .then((res) => {
        if (cancelled) return;
        setRenderedSrc(res.dataUrl);
        setRendering(false);

        if (needsThumbSync) {
          // Persist compact processed thumbnail so Beranda & File cards reflect edits immediately
          const thumbImg = new Image();
          thumbImg.onload = () => {
            if (cancelled) return;
            const maxThumb = 340;
            const scale = Math.min(1, maxThumb / Math.max(1, thumbImg.width, thumbImg.height));
            const tw = Math.max(1, Math.round(thumbImg.width * scale));
            const th = Math.max(1, Math.round(thumbImg.height * scale));
            const c = window.document.createElement('canvas');
            c.width = tw;
            c.height = th;
            const ctx = c.getContext('2d');
            if (!ctx) return;
            ctx.drawImage(thumbImg, 0, 0, tw, th);
            const thumbDataUrl = c.toDataURL('image/jpeg', 0.72);
            const curDoc = latestDocRef.current;
            const target = curDoc.pages.find((p) => p.id === pageId);
            if (target && !target.processedDataUrl) {
              latestUpdateRef.current({
                ...curDoc,
                pages: curDoc.pages.map((p) =>
                  p.id === pageId ? { ...p, processedDataUrl: thumbDataUrl } : p
                ),
              });
            }
          };
          thumbImg.src = res.dataUrl;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRenderedSrc(activePage.rawDataUrl);
          setRendering(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    activePage?.id,
    activePage?.rawDataUrl,
    activePage?.filter,
    activePage?.rotation,
    activePage?.crop,
    activePage?.signature,
    activePage?.timestampOverlay,
  ]);

  if (!activePage) return null;

  const updateActivePage = (patch: Partial<typeof activePage>) => {
    const nextPages = doc.pages.map((p, idx) =>
      idx === safeIndex ? { ...p, ...patch, processedDataUrl: undefined } : p
    );
    onUpdateDocument({
      ...doc,
      updatedAt: Date.now(),
      pages: nextPages,
    });
  };

  const handleSetFilter = (filter: FilterMode) => {
    updateActivePage({ filter });
  };

  const handleApplyFilterToAll = () => {
    const currentFilter = activePage.filter;
    onUpdateDocument({
      ...doc,
      updatedAt: Date.now(),
      pages: doc.pages.map((p) => ({
        ...p,
        filter: currentFilter,
        processedDataUrl: undefined,
      })),
    });
    onNotify(`Filter "${FILTER_LABELS[currentFilter]}" diterapkan ke semua ${doc.pages.length} halaman.`);
  };

  const handleRotateActive = () => {
    const nextRot = ((activePage.rotation + 90) % 360) as 0 | 90 | 180 | 270;
    updateActivePage({ rotation: nextRot });
  };

  const handleApplyCrop = (crop: CropQuad) => {
    updateActivePage({ crop });
    setMode('preview');
    onNotify('Sudut perspektif dokumen berhasil diluruskan.');
  };

  const handleApplySignature = (sigDataUrl: string) => {
    updateActivePage({
      signature: {
        dataUrl: sigDataUrl,
        x: 0.56,
        y: 0.76,
        width: 0.34,
        height: 0.14,
      },
    });
    setShowSignaturePad(false);
    onNotify('Tanda tangan berhasil ditempelkan ke halaman aktif.');
  };

  const handleToggleTimestamp = () => {
    if (activePage.timestampOverlay) {
      updateActivePage({ timestampOverlay: undefined });
      onNotify('Stempel waktu dihapus dari halaman.');
    } else {
      const now = new Date();
      const stamp = `${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
      updateActivePage({ timestampOverlay: stamp });
      onNotify('Stempel waktu ditambahkan ke pojok kanan bawah.');
    }
  };

  const handleSaveRename = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = renameDraft.trim();
    if (!trimmed) return;
    onUpdateDocument({ ...doc, title: trimmed, updatedAt: Date.now() });
    onNotify(`Nama dokumen diubah menjadi "${trimmed}".`);
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tagDraft.trim();
    if (!trimmed) return;
    if (!doc.tags.includes(trimmed)) {
      onUpdateDocument({
        ...doc,
        tags: [...doc.tags, trimmed],
        updatedAt: Date.now(),
      });
    }
    setTagDraft('');
    setAddingTag(false);
  };

  const handleRemoveTag = (tag: string) => {
    onUpdateDocument({
      ...doc,
      tags: doc.tags.filter((t) => t !== tag),
      updatedAt: Date.now(),
    });
  };

  const handleDownloadCurrentJpg = () => {
    const src = renderedSrc || activePage.rawDataUrl;
    const a = window.document.createElement('a');
    a.href = src;
    a.download = `${doc.title.replace(/\s+/g, '_')}_Hal${safeIndex + 1}.jpg`;
    a.click();
    onNotify(`Halaman ${safeIndex + 1} disimpan sebagai JPG bersih tanpa watermark.`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleRunExportPdf = async (shareAfter = false) => {
    setExportProgress({ active: true, current: 1, total: doc.pages.length });
    setLastExportResult(null);

    try {
      const { blob, byteLength } = await exportDocumentToPdfBlob({
        pages: doc.pages,
        paperSize: exportPaper,
        compression: exportCompression,
        onProgress: (current, total) => {
          setExportProgress({ active: true, current, total });
        },
      });

      const safeTitle = doc.title.replace(/[^a-zA-Z0-9._\-\s]/g, '').trim() || 'Camsmaleo_Dokumen';
      const filename = `${safeTitle}_${PAPER_SIZE_INFO[exportPaper].shortLabel}.pdf`;

      onUpdateDocument({ ...doc, paperSize: exportPaper, updatedAt: Date.now() });

      // Attempt native Web Share when requested & supported, otherwise download cleanly
      const fileObj = new File([blob], filename, { type: 'application/pdf' });
      if (
        shareAfter &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [fileObj] })
      ) {
        await navigator.share({ title: doc.title, files: [fileObj] });
      } else {
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1200);
      }

      setLastExportResult({
        filename,
        sizeBytes: byteLength,
        paperSize: exportPaper,
        destination: 'local',
      });
      onNotify(`PDF tanpa watermark siap (${filename} · ${formatBytes(byteLength)}).`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        onNotify('Berbagi PDF dibatalkan.');
      } else {
        onNotify('Gagal mengekspor PDF. Silakan coba lagi.');
      }
    } finally {
      setExportProgress({ active: false, current: 0, total: 0 });
    }
  };

  const handleUploadPdfToDrive = async () => {
    let token = driveToken;
    if (!token) {
      token = await onGoogleSignIn();
      if (!token) return;
    }

    setExportProgress({
      active: true,
      current: 1,
      total: doc.pages.length,
      statusLabel: `Memproses halaman 1 dari ${doc.pages.length}...`,
    });
    setLastExportResult(null);

    try {
      const { blob, byteLength } = await exportDocumentToPdfBlob({
        pages: doc.pages,
        paperSize: exportPaper,
        compression: exportCompression,
        onProgress: (current, total) => {
          setExportProgress({
            active: true,
            current,
            total,
            statusLabel: `Memproses halaman ${current} dari ${total}...`,
          });
        },
      });

      const safeTitle = doc.title.replace(/[^a-zA-Z0-9._\-\s]/g, '').trim() || 'Camsmaleo_Dokumen';
      const filename = `${safeTitle}_${PAPER_SIZE_INFO[exportPaper].shortLabel}.pdf`;
      onUpdateDocument({ ...doc, paperSize: exportPaper, updatedAt: Date.now() });

      setExportProgress({
        active: true,
        current: doc.pages.length,
        total: doc.pages.length,
        statusLabel: 'Mengunggah PDF bersih ke Google Drive (Folder Camsmaleo)...',
      });

      const uploaded = await uploadBlobToGoogleDrive({
        accessToken: token,
        blob,
        filename,
        mimeType: 'application/pdf',
      });

      onDriveUploaded();
      setLastExportResult({
        filename: uploaded.name,
        sizeBytes: byteLength,
        paperSize: exportPaper,
        destination: 'drive',
        driveLink: uploaded.webViewLink,
      });
      onNotify(`PDF berhasil diunggah ke Google Drive / Camsmaleo (${uploaded.name}).`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onDriveAuthExpired();
        onNotify('Sesi Google Drive berakhir. Silakan masuk kembali dengan Google.');
      } else {
        onNotify(err instanceof Error ? err.message : 'Gagal mengunggah PDF ke Google Drive.');
      }
    } finally {
      setExportProgress({ active: false, current: 0, total: 0 });
    }
  };

  const handleExportAllPagesAsJpg = async (toDrive = false) => {
    let token = driveToken;
    if (toDrive && !token) {
      token = await onGoogleSignIn();
      if (!token) return;
    }

    setExportProgress({
      active: true,
      current: 1,
      total: doc.pages.length,
      statusLabel: toDrive
        ? `Mengunggah gambar 1 dari ${doc.pages.length} ke Google Drive...`
        : `Memproses gambar 1 dari ${doc.pages.length}...`,
    });
    try {
      const safeTitle = doc.title.replace(/[^a-zA-Z0-9._\-\s]/g, '').trim() || 'Camsmaleo_Dokumen';
      const spec = COMPRESSION_INFO[exportCompression];
      let lastUploadedLink: string | undefined;
      for (let i = 0; i < doc.pages.length; i++) {
        setExportProgress({
          active: true,
          current: i + 1,
          total: doc.pages.length,
          statusLabel: toDrive
            ? `Mengunggah halaman ${i + 1} dari ${doc.pages.length} ke Google Drive...`
            : `Memproses halaman ${i + 1} dari ${doc.pages.length}...`,
        });
        await new Promise((r) => setTimeout(r, 30));
        const p = doc.pages[i];
        const rendered = await renderProcessedPageCanvas({
          rawDataUrl: p.rawDataUrl,
          filter: p.filter,
          rotation: p.rotation,
          crop: p.crop,
          signature: p.signature,
          timestampOverlay: p.timestampOverlay,
          maxDimension: spec.maxLongEdge,
          jpegQuality: spec.jpegQuality,
        });
        const filename = `${safeTitle}_Hal${i + 1}.jpg`;
        if (toDrive && token) {
          const jpgBlob = await (await fetch(rendered.dataUrl)).blob();
          const uploaded = await uploadBlobToGoogleDrive({
            accessToken: token,
            blob: jpgBlob,
            filename,
            mimeType: 'image/jpeg',
          });
          lastUploadedLink = uploaded.webViewLink;
        } else {
          const a = window.document.createElement('a');
          a.href = rendered.dataUrl;
          a.download = filename;
          a.click();
        }
      }
      if (toDrive) {
        onDriveUploaded();
        setLastExportResult({
          filename: `${safeTitle} (${doc.pages.length} JPG)`,
          sizeBytes: 0,
          paperSize: exportPaper,
          destination: 'drive',
          driveLink: lastUploadedLink,
        });
        onNotify(`${doc.pages.length} halaman JPG berhasil diunggah ke Google Drive / Camsmaleo.`);
      } else {
        onNotify(`${doc.pages.length} halaman JPG tanpa watermark berhasil diunduh.`);
      }
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onDriveAuthExpired();
        onNotify('Sesi Google Drive berakhir. Silakan masuk kembali dengan Google.');
      } else {
        onNotify('Gagal menyimpan halaman ke gambar JPG.');
      }
    } finally {
      setExportProgress({ active: false, current: 0, total: 0 });
    }
  };

  const handleMovePage = (from: number, to: number) => {
    if (to < 0 || to >= doc.pages.length) return;
    const next = [...doc.pages];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onUpdateDocument({ ...doc, pages: next, updatedAt: Date.now() });
    setPageIndex(to);
  };

  const handleRotatePageAt = (index: number) => {
    const next = doc.pages.map((p, idx) =>
      idx === index
        ? { ...p, rotation: (((p.rotation + 90) % 360) as 0 | 90 | 180 | 270), processedDataUrl: undefined }
        : p
    );
    onUpdateDocument({ ...doc, pages: next, updatedAt: Date.now() });
  };

  const handleDeletePageAt = (index: number) => {
    if (doc.pages.length <= 1) return;
    const next = doc.pages.filter((_, idx) => idx !== index);
    onUpdateDocument({ ...doc, pages: next, updatedAt: Date.now() });
    setPageIndex((prev) => Math.min(prev, next.length - 1));
  };

  const extractedOcrText =
    activePage.ocrText ||
    `${doc.title}\nHalaman ${safeIndex + 1} dari ${doc.pages.length}\nFormat: ${PAPER_SIZE_INFO[doc.paperSize].label} · Filter: ${FILTER_LABELS[activePage.filter]}\n(Teks hasil pindaian lokal siap disalin)`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/95 p-0 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau dokumen ${doc.title}`}
    >
      <div className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden bg-[#0F172A] text-[#F8FAFC] sm:h-[92vh] sm:rounded-3xl sm:border sm:border-slate-700 sm:shadow-2xl">
        {/* Top Preview Bar */}
        <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#1E293B] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Kembali ke daftar dokumen"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-[#F8FAFC]">{doc.title}</h2>
              <p className="truncate text-[11px] tabular-nums text-[#94A3B8]">
                Hal {safeIndex + 1}/{doc.pages.length} · {FILTER_LABELS[activePage.filter]} ·{' '}
                {PAPER_SIZE_INFO[doc.paperSize].shortLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode(mode === 'grid' ? 'preview' : 'grid')}
              aria-label="Urutkan halaman"
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'grid'
                  ? 'bg-[#14B8A6] text-[#0F172A]'
                  : 'border border-slate-700 text-[#F8FAFC] hover:bg-slate-800'
              }`}
            >
              <Grid2x2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Urutkan</span>
            </button>

            <button
              type="button"
              onClick={() => setShowExportDialog(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#14B8A6] px-3.5 text-xs font-bold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Ekspor PDF
            </button>

            <button
              type="button"
              onClick={() => setShowMoreSheet(true)}
              aria-label="Lainnya"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 text-[#F8FAFC] hover:bg-slate-800"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Workspace Stage */}
        <div className="min-h-0 flex-1 overflow-hidden p-4">
          {mode === 'crop' ? (
            <CropOverlayEditor
              rawDataUrl={activePage.rawDataUrl}
              initialCrop={activePage.crop}
              onCancel={() => setMode('preview')}
              onApply={handleApplyCrop}
            />
          ) : mode === 'grid' ? (
            <GridReorderView
              pages={doc.pages}
              activeIndex={safeIndex}
              onSelectPage={setPageIndex}
              onMovePage={handleMovePage}
              onRotatePage={handleRotatePageAt}
              onDeletePage={handleDeletePageAt}
              onInsertPage={onInsertPage}
              onClose={() => setMode('preview')}
            />
          ) : (
            <div className="flex h-full flex-col gap-3">
              {/* Document Canvas Stage */}
              <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] p-3">
                {doc.pages.length > 1 && (
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
                    aria-label="Halaman sebelumnya"
                    className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#1E293B]/90 text-white shadow-md hover:bg-[#14B8A6] hover:text-[#0F172A] disabled:opacity-25"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}

                <div className="relative flex h-full w-full items-center justify-center">
                  {renderedSrc && (
                    <img
                      src={renderedSrc}
                      alt={`Halaman ${safeIndex + 1} dari ${doc.title}`}
                      data-testid="preview-page-image"
                      data-filter={activePage.filter}
                      className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
                    />
                  )}
                  {rendering && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#0F172A]/40">
                      <span className="inline-flex items-center gap-2 rounded-xl bg-[#1E293B] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] shadow-lg">
                        <Loader2 className="h-4 w-4 animate-spin text-[#14B8A6]" />
                        Memproses {FILTER_LABELS[activePage.filter]}...
                      </span>
                    </div>
                  )}
                </div>

                {doc.pages.length > 1 && (
                  <button
                    type="button"
                    disabled={safeIndex >= doc.pages.length - 1}
                    onClick={() => setPageIndex((i) => Math.min(doc.pages.length - 1, i + 1))}
                    aria-label="Halaman berikutnya"
                    className="absolute right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#1E293B]/90 text-white shadow-md hover:bg-[#14B8A6] hover:text-[#0F172A] disabled:opacity-25"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}
              </div>

              {/* Filter & Quick Edit Controls */}
              <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-[#1E293B] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="group"
                    aria-label="Filter gambar dokumen"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {FILTER_ORDER.map((filter) => {
                      const active = activePage.filter === filter;
                      return (
                        <button
                          key={filter}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleSetFilter(filter)}
                          className={`h-9 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#14B8A6] text-[#0F172A]'
                              : 'border border-slate-700 bg-[#0F172A]/70 text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {FILTER_LABELS[filter]}
                        </button>
                      );
                    })}
                  </div>

                  {doc.pages.length > 1 && (
                    <button
                      type="button"
                      onClick={handleApplyFilterToAll}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#14B8A6]/60 bg-[#14B8A6]/12 px-3 text-xs font-semibold text-[#14B8A6] hover:bg-[#14B8A6] hover:text-[#0F172A] whitespace-nowrap"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Terapkan ke Semua
                    </button>
                  )}
                </div>

                {/* Page Action Strip */}
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-700/70 pt-2.5">
                  <button
                    type="button"
                    onClick={() => setMode('crop')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A]/80 px-3 text-xs font-medium text-[#F8FAFC] hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Crop className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                    Potong 4 Sudut
                  </button>
                  <button
                    type="button"
                    onClick={handleRotateActive}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A]/80 px-3 text-xs font-medium text-[#F8FAFC] hover:bg-slate-800 whitespace-nowrap"
                  >
                    <RotateCw className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                    Putar 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSignaturePad(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A]/80 px-3 text-xs font-medium text-[#F8FAFC] hover:bg-slate-800 whitespace-nowrap"
                  >
                    <PenTool className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                    Tanda Tangani
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleTimestamp}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0F172A]/80 px-3 text-xs font-medium text-[#F8FAFC] hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                    {activePage.timestampOverlay ? 'Hapus Waktu' : 'Stempel Waktu'}
                  </button>
                  <button
                    type="button"
                    onClick={onInsertPage}
                    className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-700 px-3 text-xs font-medium text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                    Tambah Halaman
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Sheet "Lainnya" */}
        {showMoreSheet && (
          <div
            className="absolute inset-0 z-20 flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
            onClick={() => setShowMoreSheet(false)}
          >
            <div
              className="w-full max-w-2xl rounded-t-3xl border-t border-slate-700 bg-[#1E293B] p-5 text-[#F8FAFC] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              data-testid="more-bottom-sheet"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-600" />

              {/* Header: Thumbnail + Inline Rename + Tag + */}
              <div className="flex items-start gap-3.5">
                <div className="h-16 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-600 bg-[#0F172A]">
                  <img
                    src={renderedSrc || activePage.rawDataUrl}
                    alt={doc.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <form onSubmit={handleSaveRename} className="flex items-center gap-2">
                    <label htmlFor="sheet-rename" className="sr-only">
                      Ubah nama dokumen
                    </label>
                    <input
                      id="sheet-rename"
                      type="text"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      className="h-9 min-w-0 flex-1 rounded-xl border border-slate-600 bg-[#0F172A] px-3 text-xs font-semibold text-[#F8FAFC] focus:border-[#14B8A6] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="h-9 rounded-xl bg-[#14B8A6] px-3 text-xs font-bold text-[#0F172A] whitespace-nowrap"
                    >
                      Ubah Nama
                    </button>
                  </form>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {doc.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-[#0F172A] px-2 py-0.5 text-[11px] text-[#94A3B8] hover:border-rose-500 hover:text-rose-300"
                      >
                        <Tag className="h-3 w-3 text-[#14B8A6]" aria-hidden="true" />
                        {tag} ×
                      </button>
                    ))}
                    {addingTag ? (
                      <form onSubmit={handleAddTag} className="inline-flex items-center gap-1">
                        <input
                          type="text"
                          value={tagDraft}
                          onChange={(e) => setTagDraft(e.target.value)}
                          placeholder="Tag baru..."
                          autoFocus
                          className="h-7 w-28 rounded-lg border border-[#14B8A6] bg-[#0F172A] px-2 text-[11px] text-[#F8FAFC] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="h-7 rounded-lg bg-[#14B8A6] px-2 text-[11px] font-bold text-[#0F172A]"
                        >
                          +
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingTag(true)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-dashed border-[#14B8A6]/60 px-2.5 text-[11px] font-semibold text-[#14B8A6]"
                      >
                        Tag +
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 4 Circular Quick Action Buttons */}
              <div className="mt-5 grid grid-cols-4 gap-2 border-y border-slate-700/80 py-4">
                {[
                  {
                    label: 'Edit PDF',
                    icon: Grid2x2,
                    action: () => {
                      setShowMoreSheet(false);
                      setMode('grid');
                    },
                  },
                  {
                    label: 'Simpan ke Galeri',
                    icon: ImageDown,
                    action: () => {
                      handleDownloadCurrentJpg();
                      setShowMoreSheet(false);
                    },
                  },
                  {
                    label: 'Cetak',
                    icon: Printer,
                    action: () => {
                      setShowMoreSheet(false);
                      handlePrint();
                    },
                  },
                  {
                    label: 'Bagikan',
                    icon: Share2,
                    action: () => {
                      setShowMoreSheet(false);
                      setShowExportDialog(true);
                    },
                  },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={btn.action}
                      className="flex flex-col items-center gap-2 text-center"
                    >
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0F172A] text-[#14B8A6] transition-colors hover:bg-[#14B8A6] hover:text-[#0F172A]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-medium text-[#F8FAFC]">
                        {btn.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Advanced Actions */}
              <div className="mt-3 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setExportCompression('LOW');
                    setShowMoreSheet(false);
                    setShowExportDialog(true);
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold text-[#F8FAFC] hover:bg-slate-800"
                >
                  <Minimize2 className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                  Kompres PDF (Hemat Kuota WA)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreSheet(false);
                    setShowOcrSheet(true);
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold text-[#F8FAFC] hover:bg-slate-800"
                >
                  <ScanText className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                  Ekstrak Teks (OCR)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreSheet(false);
                    setShowSignaturePad(true);
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold text-[#F8FAFC] hover:bg-slate-800"
                >
                  <PenTool className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                  Tanda Tangani
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleToggleTimestamp();
                    setShowMoreSheet(false);
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold text-[#F8FAFC] hover:bg-slate-800"
                >
                  <Clock className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                  {activePage.timestampOverlay ? 'Hapus Stempel Waktu' : 'Stempel Waktu'}
                </button>
                {doc.pages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      onSplitDocument(Math.min(safeIndex, doc.pages.length - 2));
                      setShowMoreSheet(false);
                    }}
                    className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold text-[#F8FAFC] hover:bg-slate-800"
                  >
                    <Scissors className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                    Pisah PDF (Setelah Halaman {Math.min(safeIndex + 1, doc.pages.length - 1)})
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Export PDF Dialog + Background Progress Indicator */}
        {showExportDialog && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => !exportProgress.active && setShowExportDialog(false)}
          >
            <div
              className="w-full max-w-md rounded-3xl border border-slate-700 bg-[#1E293B] p-5 text-[#F8FAFC] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">Ekspor PDF Tanpa Watermark</h3>
                  <p className="text-[11px] text-[#94A3B8]">
                    {doc.pages.length} halaman · Diproses lokal di perangkat
                  </p>
                </div>
                {!exportProgress.active && (
                  <button
                    type="button"
                    onClick={() => setShowExportDialog(false)}
                    aria-label="Tutup dialog ekspor PDF"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {exportProgress.active ? (
                <div className="my-6 space-y-3" data-testid="export-progress">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F8FAFC]">
                      {exportProgress.statusLabel ||
                        `Memproses halaman ${exportProgress.current} dari ${exportProgress.total}...`}
                    </span>
                    <span className="font-mono tabular-nums text-[#14B8A6]">
                      {Math.round((exportProgress.current / Math.max(1, exportProgress.total)) * 100)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0F172A]">
                    <div
                      className="h-full rounded-full bg-[#14B8A6] transition-all"
                      style={{
                        width: `${(exportProgress.current / Math.max(1, exportProgress.total)) * 100}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-[#94A3B8]">
                    Pemrosesan bertahap anti-crash memori sedang merakit halaman presisi {PAPER_SIZE_INFO[exportPaper].shortLabel}.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {/* Destination Selector: Local Device vs Google Drive */}
                  <div>
                    <p className="text-xs font-semibold text-[#F8FAFC]">Tujuan Penyimpanan</p>
                    <div
                      role="group"
                      aria-label="Pilih tujuan penyimpanan"
                      className="mt-2 grid grid-cols-2 gap-2"
                    >
                      <button
                        type="button"
                        aria-pressed={exportDestination === 'local'}
                        onClick={() => setExportDestination('local')}
                        className={`flex h-10 items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                          exportDestination === 'local'
                            ? 'border-[#14B8A6] bg-[#14B8A6]/15 text-[#F8FAFC]'
                            : 'border-slate-700 bg-[#0F172A]/70 text-[#94A3B8]'
                        }`}
                      >
                        <HardDrive className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                        Simpan Lokal
                      </button>
                      <button
                        type="button"
                        aria-pressed={exportDestination === 'drive'}
                        onClick={() => setExportDestination('drive')}
                        className={`flex h-10 items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                          exportDestination === 'drive'
                            ? 'border-[#14B8A6] bg-[#14B8A6]/15 text-[#F8FAFC]'
                            : 'border-slate-700 bg-[#0F172A]/70 text-[#94A3B8]'
                        }`}
                      >
                        <CloudUpload className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                        Google Drive
                      </button>
                    </div>
                  </div>

                  {/* Paper Size Selector */}
                  <div>
                    <p className="text-xs font-semibold text-[#F8FAFC]">Ukuran Kertas PDF</p>
                    <div className="mt-2 space-y-1.5">
                      {(['A4', 'F4', 'AUTO_FIT'] as PaperSize[]).map((size) => {
                        const active = exportPaper === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setExportPaper(size)}
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                              active
                                ? 'border-[#14B8A6] bg-[#14B8A6]/15 font-semibold text-[#F8FAFC]'
                                : 'border-slate-700 bg-[#0F172A]/70 text-[#94A3B8]'
                            }`}
                          >
                            <span>{PAPER_SIZE_INFO[size].label}</span>
                            {active && <Check className="h-4 w-4 text-[#14B8A6]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Compression Tier Selector */}
                  <div>
                    <p className="text-xs font-semibold text-[#F8FAFC]">Tingkat Kompresi PDF</p>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {(['HIGH', 'MEDIUM', 'LOW'] as CompressionLevel[]).map((level) => {
                        const active = exportCompression === level;
                        return (
                          <button
                            key={level}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setExportCompression(level)}
                            className={`rounded-xl border p-2.5 text-left transition-colors ${
                              active
                                ? 'border-[#14B8A6] bg-[#14B8A6]/15 text-[#F8FAFC]'
                                : 'border-slate-700 bg-[#0F172A]/70 text-[#94A3B8]'
                            }`}
                          >
                            <span className="block text-[11px] font-semibold">
                              {COMPRESSION_INFO[level].label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#94A3B8]">
                      {COMPRESSION_INFO[exportCompression].description}
                    </p>
                  </div>

                  {lastExportResult && (
                    <div
                      data-testid="export-success"
                      className="space-y-1.5 rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/10 px-3.5 py-2.5 text-xs text-[#F8FAFC]"
                    >
                      <p>
                        {lastExportResult.destination === 'drive'
                          ? 'Tersimpan di Google Drive / Camsmaleo: '
                          : 'Berhasil diunduh: '}
                        <span className="font-mono">{lastExportResult.filename}</span>
                        {lastExportResult.sizeBytes > 0
                          ? ` (${formatBytes(lastExportResult.sizeBytes)} · 0 Watermark)`
                          : ' (0 Watermark)'}
                      </p>
                      {lastExportResult.driveLink && (
                        <a
                          href={lastExportResult.driveLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#14B8A6] underline-offset-2 hover:underline"
                        >
                          Buka di Google Drive
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}

                  {exportDestination === 'local' ? (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRunExportPdf(false)}
                          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#14B8A6] px-4 text-xs font-bold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                          Unduh PDF Bersih
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRunExportPdf(true)}
                          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-600 px-4 text-xs font-semibold text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
                        >
                          <Share2 className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                          Bagikan
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleExportAllPagesAsJpg(false)}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0F172A]/70 px-4 text-xs font-semibold text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
                      >
                        <ImageDown className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                        Simpan Semua Halaman (JPG · {doc.pages.length} Hal)
                      </button>
                    </div>
                  ) : driveToken && googleUser ? (
                    <div className="space-y-2 pt-1">
                      <p className="rounded-xl border border-slate-700 bg-[#0F172A]/60 px-3 py-2 text-[11px] text-[#94A3B8]">
                        Akun terhubung: <span className="font-semibold text-[#F8FAFC]">{googleUser.email}</span> · Folder <span className="text-[#14B8A6]">Camsmaleo</span>
                      </p>
                      <button
                        type="button"
                        onClick={handleUploadPdfToDrive}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#14B8A6] px-4 text-xs font-bold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
                      >
                        <CloudUpload className="h-4 w-4" aria-hidden="true" />
                        Unggah PDF ke Google Drive
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportAllPagesAsJpg(true)}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0F172A]/70 px-4 text-xs font-semibold text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
                      >
                        <ImageDown className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
                        Unggah Semua Halaman (JPG) ke Drive
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-2xl border border-slate-700 bg-[#0F172A]/70 p-4 text-center">
                      <p className="text-xs font-semibold text-[#F8FAFC]">
                        Hubungkan Google Drive untuk Ekspor Langsung
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        Masuk dengan akun Google agar file PDF atau JPG hasil pindaian otomatis tersimpan ke folder Camsmaleo di Google Drive Anda.
                      </p>
                      <div className="flex justify-center">
                        <GoogleSignInButton
                          onClick={() => {
                            void onGoogleSignIn();
                          }}
                          loading={isSigningIn}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Local OCR Extracted Text Sheet */}
        {showOcrSheet && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setShowOcrSheet(false)}
          >
            <div
              className="w-full max-w-lg rounded-3xl border border-slate-700 bg-[#1E293B] p-5 text-[#F8FAFC] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Ekstrak Teks (OCR Lokal)</h3>
                <button
                  type="button"
                  onClick={() => setShowOcrSheet(false)}
                  aria-label="Tutup panel OCR"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <textarea
                readOnly
                value={extractedOcrText}
                rows={8}
                aria-label="Hasil teks OCR"
                className="mt-3 w-full rounded-2xl border border-slate-700 bg-[#0F172A] p-3.5 font-mono text-xs leading-relaxed text-slate-200 focus:outline-none"
              />
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(extractedOcrText);
                      onNotify('Teks hasil OCR berhasil disalin.');
                    } catch {
                      onNotify('Teks OCR siap disalin secara manual.');
                    }
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#14B8A6] px-4 text-xs font-bold text-[#0F172A] whitespace-nowrap"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Salin Teks
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Signature Pad Modal */}
        {showSignaturePad && (
          <SignaturePadModal
            onClose={() => setShowSignaturePad(false)}
            onApplySignature={handleApplySignature}
          />
        )}
      </div>
    </div>
  );
}
