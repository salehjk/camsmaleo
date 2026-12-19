import { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'mobile' | 'card';
  onInstalled?: () => void;
}

export function PWAInstallButton({
  variant = 'sidebar',
  onInstalled,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Suppress button completely when already running as an installed standalone PWA
  if (isInstalled) {
    if (variant === 'card') {
      return (
        <section
          aria-label="Status instalasi PWA"
          className="flex items-center gap-3 rounded-2xl border border-[#14B8A6]/40 bg-[#14B8A6]/10 p-4 text-xs text-slate-800 dark:text-[#F8FAFC]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#14B8A6]" aria-hidden="true" />
          <div>
            <p className="font-semibold">Camsmaleo Sudah Terinstal di Perangkat</p>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-[#94A3B8]">
              Berjalan dalam mode aplikasi penuh (Standalone PWA) dan siap dipakai secara offline.
            </p>
          </div>
        </section>
      );
    }
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted && onInstalled) {
        onInstalled();
      }
      return;
    }
    setShowGuideModal(true);
  };

  // For compact sidebar / mobile header variants, only show when directly installable or on iOS
  if ((variant === 'sidebar' || variant === 'mobile') && !isInstallable && !isIOS) {
    return null;
  }

  const modal = showGuideModal ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Panduan instal aplikasi Camsmaleo"
    >
      <div className="w-full max-w-sm rounded-3xl border border-slate-700 bg-[#1E293B] p-5 text-[#F8FAFC] shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14B8A6]/15 text-[#14B8A6]">
              {isIOS ? (
                <Share className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h3 className="text-sm font-bold">
                {isIOS ? 'Instal Camsmaleo di iPhone / iPad' : 'Instal Camsmaleo ke Layar Utama'}
              </h3>
              <p className="text-[11px] text-[#94A3B8]">
                Ringan, layar penuh, dan aktif offline
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuideModal(false)}
            aria-label="Tutup panduan instalasi"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="mt-4 space-y-2.5 rounded-2xl border border-slate-700/80 bg-[#0F172A]/70 p-4 text-xs leading-relaxed text-slate-200">
            <li>
              <span className="font-semibold text-[#14B8A6]">1.</span> Ketuk tombol{' '}
              <span className="font-semibold">Bagikan (Share)</span> di bilah bawah Safari.
            </li>
            <li>
              <span className="font-semibold text-[#14B8A6]">2.</span> Gulir ke bawah lalu pilih{' '}
              <span className="font-semibold">Tambahkan ke Layar Utama (Add to Home Screen)</span>.
            </li>
            <li>
              <span className="font-semibold text-[#14B8A6]">3.</span> Ketuk{' '}
              <span className="font-semibold">Tambah</span> — ikon Camsmaleo langsung muncul di HP Anda.
            </li>
          </ol>
        ) : (
          <ol className="mt-4 space-y-2.5 rounded-2xl border border-slate-700/80 bg-[#0F172A]/70 p-4 text-xs leading-relaxed text-slate-200">
            <li>
              <span className="font-semibold text-[#14B8A6]">1.</span> Buka tautan Camsmaleo langsung di{' '}
              <span className="font-semibold">Google Chrome</span> (Android / Desktop) atau{' '}
              <span className="font-semibold">Microsoft Edge</span>.
            </li>
            <li>
              <span className="font-semibold text-[#14B8A6]">2.</span> Ketuk menu titik tiga{' '}
              <span className="font-semibold">(⋮)</span> di pojok kanan atas browser.
            </li>
            <li>
              <span className="font-semibold text-[#14B8A6]">3.</span> Pilih{' '}
              <span className="font-semibold">Instal Aplikasi</span> atau{' '}
              <span className="font-semibold">Tambahkan ke Layar Utama</span>.
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={() => setShowGuideModal(false)}
          className="mt-4 h-10 w-full rounded-xl bg-[#14B8A6] text-xs font-bold text-[#0F172A] hover:bg-[#0D9488] hover:text-white"
        >
          Mengerti
        </button>
      </div>
    </div>
  ) : null;

  if (variant === 'mobile') {
    return (
      <>
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          aria-label="Instal aplikasi Camsmaleo"
          className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#14B8A6] px-2.5 text-xs font-bold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Instal
        </button>
        {modal}
      </>
    );
  }

  if (variant === 'sidebar') {
    return (
      <>
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          className="flex w-full items-center gap-2.5 rounded-xl border border-[#14B8A6]/50 bg-[#14B8A6]/12 px-3.5 py-2.5 text-left text-xs font-bold text-[#0D9488] transition-colors hover:bg-[#14B8A6] hover:text-[#0F172A] dark:text-[#14B8A6] dark:hover:text-[#0F172A]"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {isIOS ? 'Instal di iPhone / iPad' : 'Instal Aplikasi (PWA)'}
          </span>
        </button>
        {modal}
      </>
    );
  }

  return (
    <>
      <section
        aria-label="Instal aplikasi Camsmaleo sebagai PWA"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#1E293B]"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14B8A6]/12 text-[#0D9488] dark:text-[#14B8A6]">
            <Smartphone className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
              Instal Aplikasi ke HP / Laptop (PWA)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
              Buka layar penuh tanpa browser, ukuran sangat ringan, dan tetap jalan saat offline.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleInstallClick()}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#14B8A6] px-4 text-xs font-bold text-[#0F172A] hover:bg-[#0D9488] hover:text-white whitespace-nowrap"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {isInstallable
            ? 'Instal Sekarang'
            : isIOS
            ? 'Cara Instal di iOS'
            : 'Cara Instal di HP'}
        </button>
      </section>
      {modal}
    </>
  );
}
