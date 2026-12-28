"use client";

import React, { useEffect, useState } from "react";
import { Download, WifiOff } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function OfflineReadyBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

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

  if (!isOffline && !installPrompt) return null;

  return (
    <div className="no-print fixed bottom-4 right-4 z-50 flex max-w-md flex-col items-end gap-2">
      {isOffline && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E] shadow-lg"
        >
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>
            <strong>Mode Offline Aktif</strong> — Arsip, register, kalkulator,
            jadwal, dan unduhan tetap dapat digunakan. Fitur analisis daring
            memerlukan koneksi.
          </span>
        </div>
      )}

      {installPrompt && !isOffline && (
        <button
          type="button"
          onClick={handleInstall}
          className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#0B2545] px-3.5 py-2 text-xs font-semibold text-white shadow-lg hover:bg-[#1D4ED8]"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
          Pasang Aplikasi
        </button>
      )}
    </div>
  );
}
