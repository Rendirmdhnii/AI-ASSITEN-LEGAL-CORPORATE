"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { Check, Mic, Scale, ShieldCheck } from "lucide-react";

/**
 * Calm, authoritative 3D layered legal dossier composition for the Navy Hero section.
 * Pure CSS perspective + framer-motion spring tilt (zero WebGL bloat).
 */
export function HeroDossier3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    setFinePointer(mq.matches);
  }, []);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 160, damping: 24, mass: 0.7 });
  const rotateY = useSpring(rawY, { stiffness: 160, damping: 24, mass: 0.7 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!finePointer || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawY.set((px - 0.5) * 10);
    rawX.set((0.5 - py) * 10);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: 1400 }}
      className="relative mx-auto w-full max-w-[440px] py-4 select-none"
    >
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        style={
          finePointer
            ? { rotateX, rotateY, transformStyle: "preserve-3d" }
            : { transformStyle: "preserve-3d" }
        }
        className="relative mx-auto w-full"
      >
        {/* Back Plane: Soft Frosted Blue-White Statute Reference */}
        <div
          aria-hidden="true"
          className="absolute -top-3 -right-3 left-5 bottom-4 rounded-xl border border-[#BFDBFE]/60 bg-[#EFF6FF]/95 p-4 shadow-[0_14px_36px_-14px_rgba(7,22,43,0.45)]"
          style={{ transform: "translateZ(-24px) rotate(1.8deg)" }}
        >
          <p className="text-[9px] font-semibold uppercase tracking-widest text-[#1D4ED8]">
            Pustaka Peraturan RI
          </p>
          <div className="mt-2 space-y-1.5 opacity-70">
            <div className="h-1.5 w-3/4 rounded bg-[#BFDBFE]" />
            <div className="h-1.5 w-1/2 rounded bg-[#BFDBFE]" />
          </div>
        </div>

        {/* Center Plane: Miniature Crisp White A4 Perjanjian Kerja Sama Sheet */}
        <div
          className="relative rounded-xl border border-[#DCE4EF] bg-white p-5 shadow-[0_4px_12px_rgba(7,22,43,0.18),0_26px_52px_-20px_rgba(7,22,43,0.42)] sm:p-6"
          style={{ transform: "translateZ(0px)" }}
        >
          <div className="border-b-2 border-[#0B2545] pb-2.5 text-center">
            <div className="mx-auto mb-1.5 h-1 w-12 rounded-full bg-[#1D4ED8]" />
            <p className="font-legal-serif text-xs font-bold tracking-wide text-[#0B2545] uppercase">
              Perjanjian Kerja Sama
            </p>
            <p className="mt-0.5 text-[9px] text-[#475569]">
              Nomor: [___]/PKS/XII/2026
            </p>
          </div>

          <div className="mt-3.5 space-y-2.5">
            <div className="space-y-1">
              <p className="text-center font-legal-serif text-[10px] font-bold text-[#0B2545]">
                PASAL 1 — RUANG LINGKUP &amp; BAGI HASIL
              </p>
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded bg-[#E2E8F0]" />
                <div className="h-1.5 w-11/12 rounded bg-[#E2E8F0]" />
                <div className="h-1.5 w-4/5 rounded bg-[#E2E8F0]" />
              </div>
            </div>

            {/* Miniature 70:30 Table */}
            <div className="overflow-hidden rounded border border-[#DCE4EF] text-[10px]">
              <div className="grid grid-cols-2 border-b border-[#DCE4EF] bg-[#EFF6FF] px-2.5 py-1.5 font-semibold text-[#0B2545]">
                <span>Pihak</span>
                <span className="text-right">Proporsi</span>
              </div>
              <div className="grid grid-cols-2 border-b border-[#DCE4EF] px-2.5 py-1.5 text-[#475569]">
                <span>Pihak Pertama</span>
                <span className="text-right font-semibold text-[#1D4ED8]">
                  70%
                </span>
              </div>
              <div className="grid grid-cols-2 px-2.5 py-1.5 text-[#475569]">
                <span>Pihak Kedua</span>
                <span className="text-right font-semibold text-[#0B2545]">
                  30%
                </span>
              </div>
            </div>

            {/* Miniature Signature + Meterai Outline */}
            <div className="grid grid-cols-2 gap-4 pt-2 text-center">
              <div className="space-y-1.5">
                <p className="text-[8px] font-semibold text-[#475569]">
                  PIHAK PERTAMA
                </p>
                <div className="mx-auto w-16 rounded border border-dashed border-[#94A3B8] bg-[#F8FAFC] py-1 text-[7px] font-medium text-[#64748B]">
                  Meterai
                </div>
                <div className="mx-auto h-px w-16 bg-[#0B2545]" />
              </div>
              <div className="space-y-1.5">
                <p className="text-[8px] font-semibold text-[#475569]">
                  PIHAK KEDUA
                </p>
                <div className="mx-auto w-16 rounded border border-dashed border-[#94A3B8] bg-[#F8FAFC] py-1 text-[7px] font-medium text-[#64748B]">
                  Meterai
                </div>
                <div className="mx-auto h-px w-16 bg-[#0B2545]" />
              </div>
            </div>
          </div>
        </div>

        {/* Front Floating Depth Chips (translateZ) */}
        <div
          className="absolute -top-3 -left-2 flex items-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1.5 text-[10px] font-semibold text-[#047857] shadow-[0_10px_24px_-8px_rgba(4,120,87,0.35)]"
          style={{ transform: "translateZ(36px)" }}
        >
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
          Data Pribadi Terlindungi
        </div>

        <div
          className="absolute -right-2 top-1/2 flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1.5 text-[10px] font-semibold text-[#1D4ED8] shadow-[0_10px_24px_-10px_rgba(29,78,216,0.3)]"
          style={{ transform: "translateZ(42px)" }}
        >
          <Check className="h-3.5 w-3.5 text-[#047857]" strokeWidth={2.2} />
          Sitasi Terverifikasi
        </div>

        <div
          className="absolute -bottom-3 left-6 flex items-center gap-1.5 rounded-lg border border-[#5EEAD4]/40 bg-[#0F766E] px-3 py-1.5 text-[10px] font-semibold text-white shadow-[0_12px_26px_-8px_rgba(15,118,110,0.5)]"
          style={{ transform: "translateZ(32px)" }}
        >
          <Mic className="h-3 w-3" strokeWidth={1.85} />
          Suara → Memo &amp; Dokumen
          <Scale className="ml-0.5 h-3 w-3 text-[#99F6E4]" strokeWidth={1.75} />
        </div>
      </motion.div>
    </div>
  );
}
