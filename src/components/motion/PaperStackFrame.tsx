"use client";

import React from "react";

interface PaperStackFrameProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Physical 3D stacked legal paper frame around an A4 sheet.
 * Ghost sheets beneath are strictly decorative and stripped in @media print.
 * The main A4 sheet sits flat at 0deg so typography remains razor-sharp.
 */
export function PaperStackFrame({
  children,
  className = "",
}: PaperStackFrameProps) {
  return (
    <div className={`relative mx-auto max-w-[794px] ${className}`}>
      {/* Back offset ivory ghost sheet 1 */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none absolute inset-0 rounded-[2px] border border-[#E5E5E3] bg-[#FAF9F6] shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)]"
        style={{
          transform: "rotate(-1.1deg) translate(-6px, 8px)",
        }}
      />
      {/* Back offset white ghost sheet 2 */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none absolute inset-0 rounded-[2px] border border-[#E5E5E3] bg-[#FDFCFA] shadow-[0_6px_18px_-10px_rgba(15,23,42,0.1)]"
        style={{
          transform: "rotate(0.7deg) translate(5px, 4px)",
        }}
      />
      {/* Foreground crisp flat 0deg A4 sheet */}
      <div className="print-paper-sheet relative z-10 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_18px_40px_-18px_rgba(15,23,42,0.16)]">
        {children}
      </div>
    </div>
  );
}
