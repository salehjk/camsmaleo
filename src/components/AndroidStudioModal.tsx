import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderTree, X } from 'lucide-react';
import { ANDROID_CORE_FILES, type AndroidSourceFile } from '../data/androidCoreSource';
import { ANDROID_SCREEN_FILES } from '../data/androidScreensSource';
import { buildZipArchive } from '../utils/zipBuilder';

interface AndroidStudioModalProps {
  onClose: () => void;
}

const ALL_FILES: AndroidSourceFile[] = [...ANDROID_CORE_FILES, ...ANDROID_SCREEN_FILES];

export function AndroidStudioModal({ onClose }: AndroidStudioModalProps) {
  const [selectedPath, setSelectedPath] = useState<string>(
    ALL_FILES.find((f) => f.path === 'app/build.gradle.kts')?.path ?? ALL_FILES[0].path
  );
  const [copied, setCopied] = useState(false);

  const categories = useMemo(() => {
    const map = new Map<string, AndroidSourceFile[]>();
    for (const file of ALL_FILES) {
      const list = map.get(file.category) ?? [];
      list.push(file);
      map.set(file.category, list);
    }
    return Array.from(map.entries());
  }, []);

  const activeFile = useMemo(
    () => ALL_FILES.find((f) => f.path === selectedPath) ?? ALL_FILES[0],
    [selectedPath]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored gracefully
    }
  };

  const handleDownloadZip = () => {
    const zipBytes = buildZipArchive(
      ALL_FILES.map((file) => ({
        path: `Camsmaleo/${file.path}`,
        content: file.content,
      }))
    );
    const copy = new Uint8Array(zipBytes.length);
    copy.set(zipBytes);
    const blob = new Blob([copy.buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Camsmaleo-Android-Project.zip';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/90 p-2 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Proyek Android Studio Camsmaleo"
    >
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-700 bg-[#0F172A] text-[#F8FAFC] shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#F8FAFC]">
              Proyek Android Studio — Camsmaleo (com.camsmaleo.scanner)
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Kotlin · Jetpack Compose M3 · Google ML Kit Document Scanner · Room · PdfDocument A4/F4 · {ALL_FILES.length} file siap compile APK
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadZip}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#14B8A6] px-4 text-xs font-bold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Unduh Proyek (.zip)
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup proyek Android"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Split Explorer */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[290px_1fr]">
          {/* Left File Tree */}
          <aside className="overflow-y-auto border-b border-slate-800 bg-[#1E293B]/60 p-3 md:border-b-0 md:border-r">
            <div className="mb-2 flex items-center gap-2 px-2 py-1 text-xs font-semibold text-[#94A3B8]">
              <FolderTree className="h-4 w-4 text-[#14B8A6]" aria-hidden="true" />
              Struktur Folder Project
            </div>
            <div className="space-y-4">
              {categories.map(([catName, files]) => (
                <div key={catName}>
                  <p className="px-2 pb-1 text-[11px] font-semibold text-[#94A3B8]">
                    {catName}
                  </p>
                  <div className="space-y-1">
                    {files.map((file) => {
                      const active = file.path === activeFile.path;
                      const shortName =
                        file.path === 'build.gradle.kts'
                          ? 'build.gradle.kts (Project)'
                          : file.path === 'app/build.gradle.kts'
                          ? 'app/build.gradle.kts (:app)'
                          : file.path.split('/').pop();
                      return (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => setSelectedPath(file.path)}
                          className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'bg-[#14B8A6]/18 font-semibold text-[#14B8A6]'
                              : 'text-slate-300 hover:bg-slate-800/80'
                          }`}
                        >
                          <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
                          <span className="truncate font-mono text-[11px]">{shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* Right Code Viewer */}
          <div className="flex min-h-0 flex-col bg-[#0B1120]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#1E293B]/40 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-semibold text-[#F8FAFC]">
                  {activeFile.path}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#94A3B8]">
                  {activeFile.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-700 bg-[#1E293B] px-3 text-xs font-semibold text-[#F8FAFC] hover:border-[#14B8A6] whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                    Salin Kode
                  </>
                )}
              </button>
            </div>

            <pre className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
