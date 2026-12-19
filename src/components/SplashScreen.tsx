import { useEffect } from 'react';
import { MaleoLogo } from './MaleoLogo';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onComplete, 1450);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#0F172A] px-6 py-10 text-[#F8FAFC]"
      data-testid="splash-screen"
    >
      <div className="h-6" aria-hidden="true" />

      <div className="flex flex-col items-center text-center">
        <div className="rounded-3xl border border-slate-800 bg-[#1E293B] p-4 shadow-xl shadow-black/30">
          <MaleoLogo size={84} animateBeam />
        </div>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-[#F8FAFC]">
          Camsmaleo
        </h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          Scan Cepat · Bersih · Tanpa Watermark
        </p>

        <button
          type="button"
          onClick={onComplete}
          className="mt-8 rounded-xl bg-[#14B8A6] px-6 py-2.5 text-sm font-semibold text-[#0F172A] transition-transform hover:bg-[#0D9488] hover:text-white active:scale-[0.98] whitespace-nowrap"
        >
          Mulai Memindai
        </button>
      </div>

      {/* Subtle developer credit at very bottom of Splash Screen */}
      <footer className="pb-2 text-center">
        <span className="text-[11px] tracking-wide text-[#94A3B8]">
          by guruceo
        </span>
      </footer>
    </div>
  );
}
