"use client";

import React from "react";

export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Subtle architectural micro dot-grid */}
      <div className="ambient-dot-grid absolute inset-0" />

      {/* Soft sky-blue atmospheric wash */}
      <div
        className="ambient-drift-slow absolute -top-32 -left-24 h-[540px] w-[540px] rounded-full opacity-55"
        style={{
          background:
            "radial-gradient(circle, rgba(219,234,254,0.85) 0%, rgba(219,234,254,0) 70%)",
          filter: "blur(84px)",
        }}
      />

      {/* Calm cool indigo-teal wash */}
      <div
        className="ambient-drift-slower absolute top-1/3 -right-28 h-[560px] w-[560px] rounded-full opacity-45"
        style={{
          background:
            "radial-gradient(circle, rgba(224,231,255,0.8) 0%, rgba(224,231,255,0) 70%)",
          filter: "blur(88px)",
        }}
      />
    </div>
  );
}
