"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, WifiOff, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "lexanusa_pwa_install_dismissed_v1";

export function OfflineReadyBanner() {
  const pathname = usePathname();
  const [isOffline, setIsOffline] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const allowInstallBanner = pathname === "/";

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // ignore
    }

    setIsOffline(!navigator.onLine);
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // ignore SW registration failure in restricted environments
      });
    }

    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } catch {
      // ignore
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  if (!isOffline && (!allowInstallBanner || !installPrompt || dismissed)) return null;

  return (
    <div className="no-print pointer-events-none fixed bottom-4 left-4 z-40 flex max-w-md flex-col items-start gap-2">
      {isOffline && (
        <div
          role="status"
          className="pointer-events-auto flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E] shadow-lg"
        >
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>
            <strong>Mode Offline Aktif</strong> — Arsip, register, kalkulator,
            jadwal, dan unduhan tetap dapat digunakan. Fitur analisis daring
            memerlukan koneksi.
          </span>
        </div>
      )}

      {installPrompt && !isOffline && !dismissed && (
        <div className="pointer-events-auto inline-flex items-center overflow-hidden rounded-full border border-[#BFDBFE] bg-[#0B2545] text-xs font-semibold text-white shadow-lg">
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1.5 py-2 pl-3.5 pr-2.5 transition hover:bg-[#1D4ED8]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
            Pasang Aplikasi
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup tawaran pasang aplikasi"
            className="border-l border-white/20 px-2.5 py-2 text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.8} />
          </button>
        </div>
      )}
    </div>
  );
}
