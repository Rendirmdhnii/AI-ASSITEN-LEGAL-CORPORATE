import React from "react";
import { Scale } from "lucide-react";

interface LexaNusaLogoProps {
  variant?: "light" | "dark";
  subtitle?: string;
  compact?: boolean;
}

export function LexaNusaLogo({
  variant = "light",
  subtitle = "Platform Kerja Hukum Indonesia",
  compact = false,
}: LexaNusaLogoProps) {
  const isDark = variant === "dark";

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border shadow-xs ${
          isDark
            ? "border-[#60A5FA]/35 bg-[#1D4ED8] text-white"
            : "border-[#1D4ED8]/20 bg-gradient-to-br from-[#0B2545] to-[#1D4ED8] text-white"
        }`}
      >
        <Scale className="h-4 w-4" strokeWidth={1.85} />
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-[#D97706]"
        />
      </div>
      <div className="min-w-0">
        <p
          className={`text-sm font-bold tracking-tight ${
            isDark ? "text-white" : "text-[#0B2545]"
          }`}
        >
          LexaNusa
        </p>
        {!compact && (
          <p
            className={`hidden text-[10px] sm:block ${
              isDark ? "text-[#BFDBFE]" : "text-[#475569]"
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
