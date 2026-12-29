"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Download,
  FileText,
  HelpCircle,
  Mic,
  ShieldCheck,
  X,
} from "lucide-react";

export type FontScalePct = 100 | 112 | 125;

const FONT_SCALE_KEY = "lexanusa_font_scale_v1";

interface AccessibilityContextValue {
  fontScale: FontScalePct;
  setFontScale: (next: FontScalePct) => void;
  decreaseFont: () => void;
  increaseFont: () => void;
  helpOpen: boolean;
  setHelpOpen: (open: boolean) => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue>({
  fontScale: 100,
  setFontScale: () => undefined,
  decreaseFont: () => undefined,
  increaseFont: () => undefined,
  helpOpen: false,
  setHelpOpen: () => undefined,
});

export function useAccessibility() {
  return useContext(AccessibilityContext);
}

export function AccessibilityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [fontScale, setFontScaleState] = useState<FontScalePct>(100);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(FONT_SCALE_KEY));
      if (saved === 100 || saved === 112 || saved === 125) {
        setFontScaleState(saved);
        document.documentElement.style.fontSize = `${saved}%`;
      }
    } catch {
      // ignore
    }
  }, []);

  const setFontScale = (next: FontScalePct) => {
    setFontScaleState(next);
    if (typeof document !== "undefined") {
      document.documentElement.style.fontSize = `${next}%`;
    }
    try {
      window.localStorage.setItem(FONT_SCALE_KEY, String(next));
    } catch {
      // ignore
    }
  };

  const decreaseFont = () => {
    setFontScale(fontScale === 125 ? 112 : 100);
  };

  const increaseFont = () => {
    setFontScale(fontScale === 100 ? 112 : 125);
  };

  return (
    <AccessibilityContext.Provider
      value={{
        fontScale,
        setFontScale,
        decreaseFont,
        increaseFont,
        helpOpen,
        setHelpOpen,
      }}
    >
      {children}

      {/* Friendly Senior-Readable 3-Step Help Modal ("Butuh Bantuan?") */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Singkat 3 Langkah LexaNusa"
        >
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                  <HelpCircle className="h-5 w-5" strokeWidth={2} />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A]">
                    Panduan Singkat 3 Langkah
                  </h2>
                  <p className="text-xs text-[#334155]">
                    Mudah digunakan tanpa keahlian komputer khusus
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" strokeWidth={2} />
                Tutup
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6 text-[#0F172A]">
              <div className="flex items-start gap-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-sm font-bold text-white">
                  1
                </span>
                <div>
                  <p className="text-base font-bold text-[#0F172A]">
                    Pilih apa yang ingin Bapak/Ibu kerjakan
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                    Buat surat/kontrak baru, periksa surat atau perjanjian yang
                    sudah ada, atau konsultasi langsung dengan Advokat Mitra.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-sm font-bold text-white">
                  2
                </span>
                <div>
                  <p className="flex items-center gap-1.5 text-base font-bold text-[#0F172A]">
                    <Mic className="h-4 w-4 text-[#0F766E]" />
                    Ketik singkat, Rekam Suara, atau Unggah Foto/PDF
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                    Tidak perlu mengetik panjang. Tekan tombol{" "}
                    <strong>Tekan &amp; Bicara</strong> untuk mendikte lewat
                    mikrofon, atau unggah foto/PDF surat lama agar data terisi
                    otomatis.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B2545] text-sm font-bold text-white">
                  3
                </span>
                <div>
                  <p className="flex items-center gap-1.5 text-base font-bold text-[#0F172A]">
                    <Download className="h-4 w-4 text-[#0B2545]" />
                    Klik &ldquo;Simpan ke Word&rdquo; atau &ldquo;Simpan ke
                    PDF&rdquo;
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                    Dokumen langsung rapi siap cetak sesuai standar pengadilan,
                    kantor hukum, notaris, atau kementerian. File Word bisa
                    diedit ulang kapan saja.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-semibold text-[#065F46]">
                <ShieldCheck className="h-5 w-5 shrink-0" />
                <span>
                  Nama, NIK, dan nomor rekening Bapak/Ibu otomatis dilindungi
                  sesuai UU PDP No. 27 Tahun 2022.
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href="/workspace?demo=contoh-hasil"
                onClick={() => setHelpOpen(false)}
                className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1E40AF]"
              >
                <FileText className="h-4 w-4" />
                Coba Lihat Contoh Hasil (Tanpa Mengetik)
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </AccessibilityContext.Provider>
  );
}
