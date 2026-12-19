import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Cloud,
  Code2,
  Folder,
  Home,
  LayoutGrid,
  User as UserIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  DEFAULT_FOLDERS,
  type AppSettings,
  type MainTab,
  type ScannedDocument,
  type ScannedPage,
} from './types/scanner';
import {
  filterDocuments,
  mergeDocuments,
  splitDocumentIntoParts,
} from './utils/documentLogic';
import { createSeedDocuments } from './utils/sampleDocuments';
import { MaleoLogo } from './components/MaleoLogo';
import { SplashScreen } from './components/SplashScreen';
import { BerandaView, type QuickShortcutAction } from './components/BerandaView';
import { FileView } from './components/FileView';
import { AlatView, type ToolActionId } from './components/AlatView';
import { SayaView } from './components/SayaView';
import { ScannerModal } from './components/ScannerModal';
import { PreviewModal } from './components/PreviewModal';
import { AndroidStudioModal } from './components/AndroidStudioModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  initGoogleAuth,
  invalidateDriveToken,
  signInWithGoogleDrive,
  signOutGoogle,
} from './services/googleAuth';
import {
  deleteDriveFile,
  DriveAuthExpiredError,
  listCamsmaleoDriveFiles,
  type DriveFileItem,
} from './services/googleDrive';

const STORAGE_KEYS = {
  DOCS: 'camsmaleo_docs_v1',
  FOLDERS: 'camsmaleo_folders_v1',
  SETTINGS: 'camsmaleo_settings_v1',
};

const DEFAULT_SETTINGS: AppSettings = {
  defaultPaperSize: 'A4',
  defaultFilter: 'magic_color',
  theme: 'dark',
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialFolders(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FOLDERS);
    if (!raw) return DEFAULT_FOLDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_FOLDERS;
  } catch {
    return DEFAULT_FOLDERS;
  }
}

function loadInitialDocuments(): ScannedDocument[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DOCS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to deterministic seed documents
  }
  return createSeedDocuments();
}

export default function App() {
  const skipSplash = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [showSplash, setShowSplash] = useState(!skipSplash);
  const [activeTab, setActiveTab] = useState<MainTab>('beranda');
  const [documents, setDocuments] = useState<ScannedDocument[]>(loadInitialDocuments);
  const [folders, setFolders] = useState<string[]>(loadInitialFolders);
  const [activeFolder, setActiveFolder] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);

  const [scannerState, setScannerState] = useState<{
    open: boolean;
    mode: 'camera' | 'import' | 'id_card';
    appendToDocId?: string;
    titleHint?: string;
  }>({ open: false, mode: 'camera' });

  const [previewState, setPreviewState] = useState<{
    docId: string | null;
    subView: 'preview' | 'export' | 'signature' | 'ocr' | 'more';
  }>({ docId: null, subView: 'preview' });

  const [showAndroidModal, setShowAndroidModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Google Sign-In & Google Drive state (token kept strictly in memory)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const loadDriveFiles = useCallback(async (token: string) => {
    setDriveLoading(true);
    setDriveError(null);
    try {
      const files = await listCamsmaleoDriveFiles(token);
      setDriveFiles(files);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        invalidateDriveToken();
        setDriveToken(null);
        setAuthNotice('Sesi Google Drive telah berakhir. Silakan masuk kembali dengan Google.');
      } else {
        setDriveError(err instanceof Error ? err.message : 'Gagal memuat daftar file Google Drive.');
      }
    } finally {
      setDriveLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, accessToken) => {
        setGoogleUser(signedInUser);
        setDriveToken(accessToken);
        setAuthNotice(null);
        void loadDriveFiles(accessToken);
      },
      (userWithoutToken) => {
        setGoogleUser(userWithoutToken);
        setDriveToken(null);
        setDriveFiles([]);
      }
    );
    return unsubscribe;
  }, [loadDriveFiles]);

  const handleGoogleSignIn = useCallback(async (): Promise<string | null> => {
    setIsSigningIn(true);
    setAuthNotice(null);
    setDriveError(null);
    try {
      const session = await signInWithGoogleDrive();
      setGoogleUser(session.user);
      setDriveToken(session.accessToken);
      notify(`Terhubung ke Google Drive (${session.user.email || session.user.displayName}).`);
      void loadDriveFiles(session.accessToken);
      return session.accessToken;
    } catch {
      setAuthNotice('Masuk dengan Google dibatalkan atau popup diblokir. Izinkan popup dan coba lagi.');
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, [loadDriveFiles, notify]);

  const handleGoogleSignOut = useCallback(async () => {
    await signOutGoogle();
    setGoogleUser(null);
    setDriveToken(null);
    setDriveFiles([]);
    setDriveError(null);
    notify('Berhasil keluar dari akun Google. Mode lokal tetap aktif.');
  }, [notify]);

  const handleDriveAuthExpired = useCallback(() => {
    invalidateDriveToken();
    setDriveToken(null);
    setAuthNotice('Sesi Google Drive berakhir. Klik "Sign in with Google" untuk menyambung ulang.');
  }, []);

  const handleDeleteDriveFile = useCallback(
    async (file: DriveFileItem) => {
      if (!driveToken) return;
      try {
        await deleteDriveFile(driveToken, file.id);
        setDriveFiles((prev) => prev.filter((item) => item.id !== file.id));
        notify(`"${file.name}" dihapus dari Google Drive.`);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          handleDriveAuthExpired();
          notify('Sesi Google Drive berakhir. Silakan masuk kembali.');
        } else {
          notify('Gagal menghapus file dari Google Drive.');
        }
      }
    },
    [driveToken, handleDriveAuthExpired, notify]
  );

  // Sync Dark Hybrid / Light Mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Persist documents & folders locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DOCS, JSON.stringify(documents));
    } catch {
      // Ignore quota exceeded for very large uploaded images
    }
  }, [documents]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
    } catch {
      // Ignore quota errors
    }
  }, [folders]);

  const filteredBerandaDocs = useMemo(
    () => filterDocuments(documents, searchQuery),
    [documents, searchQuery]
  );

  const activePreviewDoc = useMemo(
    () => documents.find((d) => d.id === previewState.docId) ?? null,
    [documents, previewState.docId]
  );

  const handleUpdateDocument = (updated: ScannedDocument) => {
    setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
  };

  const handleRenameDocument = (docId: string, newTitle: string) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === docId ? { ...d, title: newTitle, updatedAt: Date.now() } : d
      )
    );
    notify(`Dokumen diubah namanya menjadi "${newTitle}".`);
  };

  const handleFinishBatchScan = (
    pages: ScannedPage[],
    suggestedTitle: string,
    suggestedFolder: string
  ) => {
    if (scannerState.appendToDocId) {
      const targetId = scannerState.appendToDocId;
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === targetId
            ? { ...d, pages: [...d.pages, ...pages], updatedAt: Date.now() }
            : d
        )
      );
      setScannerState({ open: false, mode: 'camera' });
      notify(`${pages.length} halaman disisipkan ke dokumen.`);
      return;
    }

    const now = Date.now();
    const newDoc: ScannedDocument = {
      id: `doc-${now}`,
      title: suggestedTitle,
      folder: folders.includes(suggestedFolder) ? suggestedFolder : 'Umum',
      tags: [],
      createdAt: now,
      updatedAt: now,
      paperSize: settings.defaultPaperSize,
      pages,
    };
    setDocuments((prev) => [newDoc, ...prev]);
    setScannerState({ open: false, mode: 'camera' });
    setPreviewState({ docId: newDoc.id, subView: 'preview' });
    notify(`Dokumen baru (${pages.length} halaman) berhasil dipindai lokal.`);
  };

  const handleShortcut = (action: QuickShortcutAction) => {
    switch (action) {
      case 'scan':
        setScannerState({ open: true, mode: 'camera' });
        break;
      case 'impor_gambar':
      case 'impor_file':
        setScannerState({ open: true, mode: 'import' });
        break;
      case 'kartu_id':
        setScannerState({
          open: true,
          mode: 'id_card',
          titleHint: 'Scan Kartu Identitas',
        });
        break;
      case 'alat_pdf':
      case 'semua':
        setActiveTab('alat');
        break;
      case 'tanda_tangani': {
        const firstDoc = documents[0];
        if (firstDoc) {
          setPreviewState({ docId: firstDoc.id, subView: 'signature' });
        } else {
          setScannerState({ open: true, mode: 'camera' });
        }
        break;
      }
      case 'scan_qr':
        setScannerState({
          open: true,
          mode: 'camera',
          titleHint: 'Scan Dokumen QR',
        });
        break;
    }
  };

  const handleLaunchTool = (tool: ToolActionId) => {
    const firstDoc = documents[0];
    switch (tool) {
      case 'kartu_id':
        setScannerState({
          open: true,
          mode: 'id_card',
          titleHint: 'Kartu Identitas A4',
        });
        break;
      case 'impor_gambar':
      case 'impor_batch':
        setScannerState({ open: true, mode: 'import' });
        break;
      case 'pas_foto':
      case 'buku':
      case 'papan_tulis':
      case 'scan_qr':
        setScannerState({
          open: true,
          mode: 'camera',
          titleHint:
            tool === 'buku'
              ? 'Scan Buku Multi-Halaman'
              : tool === 'papan_tulis'
              ? 'Catatan Papan Tulis'
              : tool === 'pas_foto'
              ? 'Pas Foto Resmi'
              : 'Scan Kode QR',
        });
        break;
      case 'gabung_pdf':
        setActiveTab('file');
        notify('Aktifkan "Pilih Banyak" lalu pilih 2+ dokumen untuk Gabung PDF.');
        break;
      case 'ocr':
        if (firstDoc) {
          setPreviewState({ docId: firstDoc.id, subView: 'ocr' });
        } else {
          notify('Belum ada dokumen. Pindai atau impor dokumen terlebih dahulu untuk OCR.');
          setScannerState({ open: true, mode: 'camera' });
        }
        break;
      case 'tanda_tangani':
        if (firstDoc) {
          setPreviewState({ docId: firstDoc.id, subView: 'signature' });
        } else {
          notify('Belum ada dokumen. Pindai dokumen terlebih dahulu untuk Tanda Tangan.');
          setScannerState({ open: true, mode: 'camera' });
        }
        break;
      case 'kompres_pdf':
      case 'gambar_ke_pdf':
      case 'pdf_ke_gambar':
        if (firstDoc) {
          setPreviewState({ docId: firstDoc.id, subView: 'export' });
          if (tool === 'pdf_ke_gambar') {
            notify('Pilih "Simpan Semua Halaman (JPG)" untuk konversi halaman ke gambar bersih.');
          }
        } else {
          notify('Belum ada dokumen. Pindai atau impor gambar terlebih dahulu.');
          setScannerState({ open: true, mode: 'import' });
        }
        break;
      case 'pisah_pdf':
        if (firstDoc) {
          setPreviewState({ docId: firstDoc.id, subView: 'more' });
        } else {
          notify('Belum ada dokumen untuk dipisah. Pindai minimal 2 halaman terlebih dahulu.');
          setScannerState({ open: true, mode: 'camera' });
        }
        break;
      case 'stempel_waktu':
        if (firstDoc) {
          setPreviewState({ docId: firstDoc.id, subView: 'preview' });
          notify('Gunakan tombol "Stempel Waktu" di bilah bawah untuk menyematkan tanggal & jam.');
        } else {
          notify('Belum ada dokumen. Pindai dokumen terlebih dahulu untuk Stempel Waktu.');
          setScannerState({ open: true, mode: 'camera' });
        }
        break;
    }
  };

  const handleMergeSelected = (docIds: string[]) => {
    const selectedDocs = documents.filter((d) => docIds.includes(d.id));
    if (selectedDocs.length < 2) return;
    const merged = mergeDocuments(
      selectedDocs,
      `Gabungan PDF (${selectedDocs.length} Dokumen)`,
      activeFolder === 'Semua' ? 'Umum' : activeFolder
    );
    setDocuments((prev) => [merged, ...prev]);
    setPreviewState({ docId: merged.id, subView: 'preview' });
    notify(`Berhasil menggabungkan ${selectedDocs.length} dokumen (${merged.pages.length} halaman).`);
  };

  const handleDeleteSelected = (docIds: string[]) => {
    setDocuments((prev) => prev.filter((d) => !docIds.includes(d.id)));
    notify(`${docIds.length} dokumen dihapus dari penyimpanan lokal.`);
  };

  const handleShareSelected = (docIds: string[]) => {
    const first = docIds[0];
    if (first) {
      setPreviewState({ docId: first, subView: 'export' });
    }
  };

  const handleSplitDocument = (doc: ScannedDocument, splitAfterIndex: number) => {
    const result = splitDocumentIntoParts(doc, splitAfterIndex);
    if (!result) return;
    setDocuments((prev) => [result[0], result[1], ...prev]);
    setPreviewState({ docId: result[0].id, subView: 'preview' });
    notify(`Dokumen dipisah menjadi 2 berkas (${result[0].pages.length} & ${result[1].pages.length} hal).`);
  };

  const handleCreateFolder = (folderName: string) => {
    if (!folders.includes(folderName)) {
      setFolders((prev) => [...prev, folderName]);
      notify(`Folder "${folderName}" dibuat.`);
    }
  };

  const handleResetDemo = () => {
    const fresh = createSeedDocuments();
    setDocuments(fresh);
    setFolders(DEFAULT_FOLDERS);
    setActiveFolder('Semua');
    notify('Dokumen contoh resmi Indonesia telah dipulihkan.');
  };

  const navItems: { id: MainTab; label: string; icon: typeof Home }[] = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'file', label: 'File', icon: Folder },
    { id: 'alat', label: 'Alat', icon: LayoutGrid },
    { id: 'saya', label: 'Saya', icon: UserIcon },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 transition-colors dark:bg-[#0F172A] dark:text-[#F8FAFC]">
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}

      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        {/* Desktop Navigation Rail (lg+) */}
        <aside className="hidden w-[272px] shrink-0 flex-col justify-between border-r border-slate-200 bg-white px-4 py-6 dark:border-slate-800/90 dark:bg-[#0F172A] lg:flex">
          <div className="space-y-6">
            {/* Brand Lockup */}
            <div className="flex items-center gap-3 px-1.5">
              <MaleoLogo size={40} className="shrink-0" />
              <div className="min-w-0">
                <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
                  Camsmaleo
                </h1>
                <p className="text-[11px] leading-snug text-slate-500 dark:text-[#94A3B8]">
                  Scan Cepat · Tanpa Watermark
                </p>
              </div>
            </div>

            {/* Primary Scan CTA */}
            <button
              type="button"
              onClick={() => setScannerState({ open: true, mode: 'camera' })}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#14B8A6] px-4 text-sm font-bold text-[#0F172A] shadow-lg shadow-[#14B8A6]/15 transition-all hover:bg-[#0D9488] hover:text-white active:scale-[0.98] whitespace-nowrap"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              Scan Dokumen Baru
            </button>

            {/* Primary 4-Tab Nav */}
            <nav aria-label="Navigasi utama desktop" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#14B8A6]/14 text-[#0D9488] dark:text-[#14B8A6]'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <PWAInstallButton
              variant="sidebar"
              onInstalled={() =>
                notify('Camsmaleo berhasil diinstal ke perangkat Anda!')
              }
            />
            <button
              type="button"
              onClick={() => (driveToken ? setActiveTab('saya') : void handleGoogleSignIn())}
              className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:border-[#14B8A6] dark:border-slate-800 dark:bg-[#1E293B] dark:text-[#F8FAFC]"
            >
              <Cloud className="h-4 w-4 shrink-0 text-[#14B8A6]" aria-hidden="true" />
              <span className="truncate">
                {driveToken && googleUser
                  ? `Drive: ${googleUser.email || 'Terhubung'}`
                  : isSigningIn
                  ? 'Menghubungkan Google...'
                  : 'Hubungkan Google Drive'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowAndroidModal(true)}
              className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:border-[#14B8A6] dark:border-slate-800 dark:bg-[#1E293B] dark:text-[#F8FAFC]"
            >
              <Code2 className="h-4 w-4 shrink-0 text-[#14B8A6]" aria-hidden="true" />
              <span className="truncate">Proyek Android (APK)</span>
            </button>
            <p className="px-2 text-[11px] text-[#94A3B8]">
              Lokal &amp; Google Drive · A4 &amp; F4 · 0 Watermark
            </p>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Compact Mobile Header (< lg) */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-[#F8FAFC]/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#0F172A]/90 lg:hidden">
            <div className="flex items-center gap-2.5">
              <MaleoLogo size={32} />
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC] whitespace-nowrap">
                Camsmaleo
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <PWAInstallButton
                variant="mobile"
                onInstalled={() =>
                  notify('Camsmaleo berhasil diinstal ke HP Anda!')
                }
              />
              <button
                type="button"
                onClick={() => (driveToken ? setActiveTab('saya') : void handleGoogleSignIn())}
                aria-label={driveToken ? 'Kelola akun Google Drive' : 'Masuk Google untuk hubungkan Google Drive'}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap ${
                  driveToken
                    ? 'border-[#14B8A6]/60 bg-[#14B8A6]/12 text-[#0D9488] dark:text-[#14B8A6]'
                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#1E293B] dark:text-[#F8FAFC]'
                }`}
              >
                <Cloud className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                {driveToken ? 'Drive Aktif' : 'Google'}
              </button>
              <button
                type="button"
                onClick={() => setShowAndroidModal(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-[#1E293B] dark:text-[#F8FAFC] whitespace-nowrap"
              >
                <Code2 className="h-3.5 w-3.5 text-[#14B8A6]" aria-hidden="true" />
                APK
              </button>
            </div>
          </header>

          {/* Scrollable Main View */}
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
            {activeTab === 'beranda' && (
              <BerandaView
                documents={filteredBerandaDocs}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onShortcut={handleShortcut}
                onOpenDocument={(docId) =>
                  setPreviewState({ docId, subView: 'preview' })
                }
                onRenameDocument={handleRenameDocument}
                onQuickSharePdf={(docId) =>
                  setPreviewState({ docId, subView: 'export' })
                }
              />
            )}

            {activeTab === 'file' && (
              <FileView
                documents={documents}
                folders={folders}
                activeFolder={activeFolder}
                onSelectFolder={setActiveFolder}
                onCreateFolder={handleCreateFolder}
                onOpenDocument={(docId) =>
                  setPreviewState({ docId, subView: 'preview' })
                }
                onMergeSelected={handleMergeSelected}
                onDeleteSelected={handleDeleteSelected}
                onShareSelected={handleShareSelected}
              />
            )}

            {activeTab === 'alat' && <AlatView onLaunchTool={handleLaunchTool} />}

            {activeTab === 'saya' && (
              <SayaView
                documents={documents}
                settings={settings}
                onUpdateSettings={(patch) =>
                  setSettings((prev) => ({ ...prev, ...patch }))
                }
                onOpenAndroidProject={() => setShowAndroidModal(true)}
                onResetDemoData={handleResetDemo}
                googleUser={googleUser}
                driveConnected={Boolean(driveToken)}
                isSigningIn={isSigningIn}
                authNotice={authNotice}
                driveFiles={driveFiles}
                driveLoading={driveLoading}
                driveError={driveError}
                onGoogleSignIn={() => {
                  void handleGoogleSignIn();
                }}
                onGoogleSignOut={() => {
                  void handleGoogleSignOut();
                }}
                onRefreshDriveFiles={() => {
                  if (driveToken) void loadDriveFiles(driveToken);
                }}
                onDeleteDriveFile={handleDeleteDriveFile}
              />
            )}
          </main>
        </div>
      </div>

      {/* Floating Action Button (FAB) Camera on Mobile Beranda */}
      {activeTab === 'beranda' && (
        <button
          type="button"
          onClick={() => setScannerState({ open: true, mode: 'camera' })}
          aria-label="Scan dokumen dengan kamera"
          className="fixed bottom-20 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#14B8A6] text-[#0F172A] shadow-xl shadow-[#14B8A6]/30 transition-transform hover:scale-105 active:scale-95 lg:hidden"
        >
          <Camera className="h-6 w-6" aria-hidden="true" />
        </button>
      )}

      {/* Mobile 4-Tab Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0F172A]/95 lg:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`flex h-full flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[#0D9488] dark:text-[#14B8A6]'
                    : 'text-slate-500 dark:text-[#94A3B8]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-[11px] font-semibold tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      {scannerState.open && (
        <ScannerModal
          defaultFilter={settings.defaultFilter}
          initialMode={scannerState.mode}
          titleHint={scannerState.titleHint}
          isAppendMode={Boolean(scannerState.appendToDocId)}
          onClose={() => setScannerState({ open: false, mode: 'camera' })}
          onFinishBatch={handleFinishBatchScan}
        />
      )}

      {activePreviewDoc && (
        <PreviewModal
          key={activePreviewDoc.id}
          document={activePreviewDoc}
          initialSubView={previewState.subView}
          onClose={() => setPreviewState({ docId: null, subView: 'preview' })}
          onUpdateDocument={handleUpdateDocument}
          onInsertPage={() =>
            setScannerState({
              open: true,
              mode: 'camera',
              appendToDocId: activePreviewDoc.id,
            })
          }
          onSplitDocument={(splitIdx) =>
            handleSplitDocument(activePreviewDoc, splitIdx)
          }
          onNotify={notify}
          googleUser={googleUser}
          driveToken={driveToken}
          isSigningIn={isSigningIn}
          onGoogleSignIn={handleGoogleSignIn}
          onDriveAuthExpired={handleDriveAuthExpired}
          onDriveUploaded={() => {
            if (driveToken) void loadDriveFiles(driveToken);
          }}
        />
      )}

      {showAndroidModal && (
        <AndroidStudioModal onClose={() => setShowAndroidModal(false)} />
      )}

      {/* Clean Floating Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-[70] -translate-x-1/2 rounded-2xl border border-slate-700 bg-[#1E293B] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] shadow-xl lg:bottom-6"
        >
          {toastMessage}
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
}
