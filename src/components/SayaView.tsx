import { useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  Code2,
  ExternalLink,
  FileText,
  HardDrive,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  FILTER_LABELS,
  PAPER_SIZE_INFO,
  type AppSettings,
  type FilterMode,
  type PaperSize,
  type ScannedDocument,
} from '../types/scanner';
import { formatBytes, getTotalStorageBytes } from '../utils/documentLogic';
import type { DriveFileItem } from '../services/googleDrive';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PWAInstallButton } from './PWAInstallButton';

interface SayaViewProps {
  documents: ScannedDocument[];
  settings: AppSettings;
  onUpdateSettings: (next: Partial<AppSettings>) => void;
  onOpenAndroidProject: () => void;
  onResetDemoData: () => void;
  googleUser: User | null;
  driveConnected: boolean;
  isSigningIn: boolean;
  authNotice: string | null;
  driveFiles: DriveFileItem[];
  driveLoading: boolean;
  driveError: string | null;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onRefreshDriveFiles: () => void;
  onDeleteDriveFile: (file: DriveFileItem) => Promise<void>;
}

const DEFAULT_FILTER_OPTIONS: FilterMode[] = ['magic_color', 'bw_sharp', 'original'];
const DEFAULT_PAPER_OPTIONS: PaperSize[] = ['A4', 'F4'];

export function SayaView({
  documents,
  settings,
  onUpdateSettings,
  onOpenAndroidProject,
  onResetDemoData,
  googleUser,
  driveConnected,
  isSigningIn,
  authNotice,
  driveFiles,
  driveLoading,
  driveError,
  onGoogleSignIn,
  onGoogleSignOut,
  onRefreshDriveFiles,
  onDeleteDriveFile,
}: SayaViewProps) {
  const [confirmDeleteFile, setConfirmDeleteFile] = useState<DriveFileItem | null>(null);
  const [deletingDriveId, setDeletingDriveId] = useState<string | null>(null);

  const totalBytes = getTotalStorageBytes(documents);
  const totalPages = documents.reduce((acc, doc) => acc + doc.pages.length, 0);
  const quotaBytes = 100 * 1024 * 1024;
  const percentUsed = Math.min(100, Math.max(2, (totalBytes / quotaBytes) * 100));

  const handleConfirmDelete = async () => {
    if (!confirmDeleteFile) return;
    setDeletingDriveId(confirmDeleteFile.id);
    try {
      await onDeleteDriveFile(confirmDeleteFile);
    } finally {
      setDeletingDriveId(null);
      setConfirmDeleteFile(null);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-148px)] flex-col justify-between gap-8 pb-24 lg:min-h-[calc(100vh-96px)] lg:pb-8">
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
            Pengaturan &amp; Akun
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
            Simpan Lokal Offline atau Ekspor Langsung ke Google Drive · Zero Watermark
          </p>
        </div>

        {/* Google Account & Google Drive Integration Card */}
        <section
          aria-label="Koneksi Akun Google dan Google Drive"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#1E293B]"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14B8A6]/12 text-[#0D9488] dark:text-[#14B8A6]">
                <Cloud className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Akun Google &amp; Google Drive
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                  {driveConnected && googleUser
                    ? `Terhubung sebagai ${googleUser.email || googleUser.displayName}`
                    : 'Hubungkan Google Drive agar hasil ekspor PDF/JPG dapat langsung disimpan ke folder Camsmaleo.'}
                </p>
              </div>
            </div>

            {driveConnected && googleUser ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRefreshDriveFiles}
                  disabled={driveLoading}
                  aria-label="Muat ulang daftar file Google Drive"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:border-[#14B8A6] disabled:opacity-50 dark:border-slate-700 dark:text-[#F8FAFC] whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${driveLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  Muat Ulang
                </button>
                <button
                  type="button"
                  onClick={onGoogleSignOut}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:border-rose-500 hover:text-rose-600 dark:border-slate-700 dark:text-[#94A3B8] dark:hover:text-rose-400 whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Keluar
                </button>
              </div>
            ) : null}
          </div>

          {authNotice && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200"
            >
              {authNotice}
            </div>
          )}

          {!driveConnected ? (
            <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200/80 bg-slate-50 p-4 dark:border-slate-700/80 dark:bg-[#0F172A]/60 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-800 dark:text-[#F8FAFC]">
                  {googleUser
                    ? `Sesi Google Drive untuk ${googleUser.email} perlu disambungkan ulang`
                    : 'Ekspor Otomatis ke Folder Google Drive / Camsmaleo'}
                </p>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-[#94A3B8]">
                  Camsmaleo hanya mengakses file yang Anda ekspor dari aplikasi ini. Anda tetap bebas memilih simpan lokal kapan saja.
                </p>
              </div>
              <GoogleSignInButton
                onClick={onGoogleSignIn}
                loading={isSigningIn}
                label={googleUser ? 'Hubungkan Ulang Google Drive' : 'Sign in with Google'}
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3 border-t border-slate-200/80 pt-4 dark:border-slate-700/80">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-[#F8FAFC]">
                  Arsip Ekspor di Google Drive (Folder: Camsmaleo)
                </span>
                <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-[#94A3B8]">
                  {driveFiles.length} file
                </span>
              </div>

              {driveError && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200">
                  <span>{driveError}</span>
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    className="rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-semibold text-white whitespace-nowrap"
                  >
                    Hubungkan Ulang
                  </button>
                </div>
              )}

              {driveLoading ? (
                <div className="space-y-2" aria-label="Memuat daftar file Google Drive">
                  <div className="h-12 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                  <div className="h-12 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                </div>
              ) : driveFiles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-[#94A3B8]">
                  Belum ada file di folder <span className="font-semibold">Camsmaleo</span> Google Drive. Buka dokumen lalu pilih <span className="font-semibold">Ekspor PDF → Google Drive</span> untuk mengunggah.
                </div>
              ) : (
                <ul className="divide-y divide-slate-200/70 rounded-xl border border-slate-200/80 bg-slate-50/60 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0F172A]/50">
                  {driveFiles.map((file) => (
                    <li key={file.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-[#14B8A6]" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900 dark:text-[#F8FAFC]">
                            {file.name}
                          </p>
                          <p className="truncate text-[11px] tabular-nums text-slate-500 dark:text-[#94A3B8]">
                            {file.size ? formatBytes(Number(file.size)) : 'Dokumen Drive'}
                            {file.modifiedTime
                              ? ` · ${new Date(file.modifiedTime).toLocaleDateString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700 hover:border-[#14B8A6] dark:border-slate-700 dark:text-[#F8FAFC] whitespace-nowrap"
                          >
                            Buka
                            <ExternalLink className="h-3 w-3 text-[#14B8A6]" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          aria-label={`Hapus ${file.name} dari Google Drive`}
                          onClick={() => setConfirmDeleteFile(file)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-rose-500 hover:text-rose-500 dark:border-slate-700 dark:text-[#94A3B8]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Local Storage Usage */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#1E293B]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14B8A6]/12 text-[#0D9488] dark:text-[#14B8A6]">
                <HardDrive className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Penyimpanan Lokal Perangkat
                </h3>
                <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-[#94A3B8]">
                  {documents.length} dokumen · {totalPages} halaman tersimpan offline
                </p>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-[#F8FAFC]">
              {formatBytes(totalBytes)}
            </span>
          </div>

          <div
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            role="progressbar"
            aria-valuenow={Math.round(percentUsed)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Penggunaan ruang penyimpanan lokal"
          >
            <div
              className="h-full rounded-full bg-[#14B8A6] transition-all"
              style={{ width: `${percentUsed}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-[#94A3B8]">
            Pemindaian &amp; filter Magic Color diproses langsung di perangkat Anda; unggah ke Google Drive hanya terjadi saat Anda memilih ekspor ke Drive.
          </p>
        </section>

        {/* Preferences Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Default Paper Size */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#1E293B]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
              Ukuran Kertas Default
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
              Standar resmi dokumen Indonesia untuk ekspor PDF.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {DEFAULT_PAPER_OPTIONS.map((size) => {
                const active = settings.defaultPaperSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ defaultPaperSize: size })}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#14B8A6] bg-[#14B8A6]/12 text-slate-900 dark:text-[#F8FAFC]'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-[#0F172A]/60 dark:text-[#94A3B8]'
                    }`}
                  >
                    <span className="block text-xs font-semibold">
                      {PAPER_SIZE_INFO[size].shortLabel}
                    </span>
                    <span className="mt-0.5 block font-mono text-[11px] tabular-nums opacity-80">
                      {PAPER_SIZE_INFO[size].mmWidth}×{PAPER_SIZE_INFO[size].mmHeight} mm
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Default Filter */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#1E293B]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
              Filter Default Pemindaian
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
              Magic Color memutihkan kertas sambil menjaga warna stempel &amp; tinta asli.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {DEFAULT_FILTER_OPTIONS.map((filter) => {
                const active = settings.defaultFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ defaultFilter: filter })}
                    className={`h-10 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#14B8A6] text-[#0F172A]'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-[#0F172A]/60 dark:text-[#94A3B8]'
                    }`}
                  >
                    {FILTER_LABELS[filter]}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Theme Switch */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#1E293B]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14B8A6]/12 text-[#0D9488] dark:text-[#14B8A6]">
              {settings.theme === 'dark' ? (
                <Moon className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Sun className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                Tampilan Tema Aplikasi
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                {settings.theme === 'dark'
                  ? 'Dark Hybrid aktif (Navy Gelap · Aksen Teal)'
                  : 'Light Mode aktif (Terang · Kontras Tinggi)'}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Pilihan tema"
            className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-[#0F172A]"
          >
            <button
              type="button"
              aria-pressed={settings.theme === 'dark'}
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`h-9 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                settings.theme === 'dark'
                  ? 'bg-[#14B8A6] text-[#0F172A]'
                  : 'text-slate-600 dark:text-[#94A3B8]'
              }`}
            >
              Dark Hybrid
            </button>
            <button
              type="button"
              aria-pressed={settings.theme === 'light'}
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`h-9 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                settings.theme === 'light'
                  ? 'bg-[#14B8A6] text-[#0F172A]'
                  : 'text-slate-600 dark:text-[#94A3B8]'
              }`}
            >
              Light Mode
            </button>
          </div>
        </section>

        {/* PWA Direct Install Card */}
        <PWAInstallButton variant="card" />

        {/* Android Studio Source Code Project Access + Reset */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#1E293B]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14B8A6]/12 text-[#0D9488] dark:text-[#14B8A6]">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                Proyek Android Studio (APK Native)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                Kode penuh Kotlin, Compose M3, ML Kit Document Scanner, Room &amp; Google Drive Upload (.zip)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAndroidProject}
              className="h-10 rounded-xl bg-[#14B8A6] px-4 text-xs font-semibold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
            >
              Buka Kode Android
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-[#94A3B8] dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Pulihkan Contoh
            </button>
          </div>
        </section>
      </div>

      {/* Explicit Confirmation Modal for Destructive Google Drive File Deletion */}
      {confirmDeleteFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus file Google Drive"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-700 bg-[#1E293B] p-5 text-[#F8FAFC] shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-bold">Hapus dari Google Drive?</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                  File <span className="font-semibold text-[#F8FAFC]">&ldquo;{confirmDeleteFile.name}&rdquo;</span> akan dihapus secara permanen dari Google Drive Anda. Salinan lokal di Camsmaleo tidak terpengaruh.
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingDriveId !== null}
                onClick={() => setConfirmDeleteFile(null)}
                className="h-10 rounded-xl border border-slate-600 px-4 text-xs font-semibold text-[#F8FAFC] hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingDriveId !== null}
                onClick={handleConfirmDelete}
                className="h-10 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingDriveId ? 'Menghapus...' : 'Hapus Permanen'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Developer Credit at very bottom of Tab Saya */}
      <footer className="pt-4 text-center" data-testid="saya-credit">
        <span className="text-[11px] tracking-wide text-[#94A3B8]">
          by guruceo
        </span>
      </footer>
    </div>
  );
}

