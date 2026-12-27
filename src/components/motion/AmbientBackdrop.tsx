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

      {/* Warm champagne pearl wash */}
      <div
        className="ambient-drift-slow absolute -top-32 -left-24 h-[520px] w-[520px] rounded-full opacity-60"
        style={{
          background:
            "radial-gradient(circle, rgba(237,233,223,0.95) 0%, rgba(237,233,223,0) 70%)",
          filter: "blur(80px)",
        }}
      />

      {/* Cool mist slate wash */}
      <div
        className="ambient-drift-slower absolute top-1/3 -right-28 h-[560px] w-[560px] rounded-full opacity-55"
        style={{
          background:
            "radial-gradient(circle, rgba(226,232,240,0.9) 0%, rgba(226,232,240,0) 70%)",
          filter: "blur(84px)",
        }}
      />
    </div>
  );
}
