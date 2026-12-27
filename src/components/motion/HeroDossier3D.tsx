"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { Check, Mic, Scale, ShieldCheck } from "lucide-react";

/**
 * Calm, authoritative 3D layered legal dossier composition for the Hero section.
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
        {/* Back Plane: Frosted Parchment Statute Reference */}
        <div
          aria-hidden="true"
          className="absolute -top-3 -right-3 left-5 bottom-4 rounded-xl border border-[#E5E5E3] bg-[#F7F6F3]/95 p-4 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.14)]"
          style={{ transform: "translateZ(-24px) rotate(1.8deg)" }}
        >
          <p className="text-[9px] font-semibold uppercase tracking-widest text-[#71717A]">
            Pustaka Peraturan RI
          </p>
          <div className="mt-2 space-y-1.5 opacity-60">
            <div className="h-1.5 w-3/4 rounded bg-[#D4D4D0]" />
            <div className="h-1.5 w-1/2 rounded bg-[#D4D4D0]" />
          </div>
        </div>

        {/* Center Plane: Miniature Crisp A4 Perjanjian Kerja Sama Sheet */}
        <div
          className="relative rounded-xl border border-[#E5E5E3] bg-white p-5 shadow-[0_2px_6px_rgba(15,23,42,0.05),0_22px_48px_-20px_rgba(15,23,42,0.18)] sm:p-6"
          style={{ transform: "translateZ(0px)" }}
        >
          <div className="border-b-2 border-double border-[#0F172A] pb-2.5 text-center">
            <p className="font-legal-serif text-xs font-bold tracking-wide text-[#0F172A] uppercase">
              Perjanjian Kerja Sama
            </p>
            <p className="mt-0.5 text-[9px] text-[#475569]">
              Nomor: [___]/PKS/XII/2026
            </p>
          </div>

          <div className="mt-3.5 space-y-2.5">
            <div className="space-y-1">
              <p className="text-center font-legal-serif text-[10px] font-bold text-[#0F172A]">
                PASAL 1 — RUANG LINGKUP &amp; BAGI HASIL
              </p>
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded bg-[#E5E5E3]" />
                <div className="h-1.5 w-11/12 rounded bg-[#E5E5E3]" />
                <div className="h-1.5 w-4/5 rounded bg-[#E5E5E3]" />
              </div>
            </div>

            {/* Miniature 70:30 Table */}
            <div className="overflow-hidden rounded border border-[#E5E5E3] text-[9px]">
              <div className="grid grid-cols-2 border-b border-[#E5E5E3] bg-[#F7F6F3] px-2 py-1 font-semibold text-[#0F172A]">
                <span>Pihak</span>
                <span className="text-right">Proporsi</span>
              </div>
              <div className="grid grid-cols-2 border-b border-[#E5E5E3] px-2 py-1 text-[#475569]">
                <span>Pihak Pertama</span>
                <span className="text-right font-medium text-[#0F172A]">70%</span>
              </div>
              <div className="grid grid-cols-2 px-2 py-1 text-[#475569]">
                <span>Pihak Kedua</span>
                <span className="text-right font-medium text-[#0F172A]">30%</span>
              </div>
            </div>

            {/* Miniature Signature + Materai Outline */}
            <div className="grid grid-cols-2 gap-4 pt-2 text-center">
              <div className="space-y-1.5">
                <p className="text-[8px] font-semibold text-[#475569]">
                  PIHAK PERTAMA
                </p>
                <div className="mx-auto w-16 rounded border border-dashed border-[#A1A1AA] py-1 text-[7px] text-[#71717A]">
                  Materai
                </div>
                <div className="mx-auto h-px w-16 bg-[#0F172A]" />
              </div>
              <div className="space-y-1.5">
                <p className="text-[8px] font-semibold text-[#475569]">
                  PIHAK KEDUA
                </p>
                <div className="mx-auto w-16 rounded border border-dashed border-[#A1A1AA] py-1 text-[7px] text-[#71717A]">
                  Materai
                </div>
                <div className="mx-auto h-px w-16 bg-[#0F172A]" />
              </div>
            </div>
          </div>
        </div>

        {/* Front Floating Depth Chips (translateZ) */}
        <div
          className="absolute -top-3 -left-2 flex items-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/95 px-2.5 py-1.5 text-[10px] font-semibold text-[#065F46] shadow-[0_8px_20px_-8px_rgba(6,95,70,0.25)] backdrop-blur-xs"
          style={{ transform: "translateZ(36px)" }}
        >
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
          Perlindungan Data Aktif
        </div>

        <div
          className="absolute -right-2 top-1/2 flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold text-[#0F172A] shadow-[0_10px_24px_-10px_rgba(15,23,42,0.22)] backdrop-blur-xs"
          style={{ transform: "translateZ(42px)" }}
        >
          <Check className="h-3.5 w-3.5 text-[#065F46]" strokeWidth={2.2} />
          Sitasi Terverifikasi
        </div>

        <div
          className="absolute -bottom-3 left-6 flex items-center gap-1.5 rounded-lg border border-[#111827] bg-[#111827] px-2.5 py-1.5 text-[10px] font-medium text-white shadow-[0_10px_24px_-10px_rgba(15,23,42,0.38)]"
          style={{ transform: "translateZ(32px)" }}
        >
          <Mic className="h-3 w-3" strokeWidth={1.75} />
          Suara → Memo &amp; Word/PDF
          <Scale className="ml-0.5 h-3 w-3 text-zinc-400" strokeWidth={1.75} />
        </div>
      </motion.div>
    </div>
  );
}
