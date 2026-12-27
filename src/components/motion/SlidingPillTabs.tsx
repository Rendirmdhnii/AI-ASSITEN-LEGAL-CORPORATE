"use client";

import React from "react";
import { motion } from "framer-motion";

export interface SlidingTabOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

interface SlidingPillTabsProps<T extends string> {
  layoutId: string;
  options: SlidingTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: "dark" | "light";
  fullWidth?: boolean;
  className?: string;
}

export function SlidingPillTabs<T extends string>({
  layoutId,
  options,
  value,
  onChange,
  variant = "dark",
  fullWidth = false,
  className = "",
}: SlidingPillTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#DCE4EF] bg-[#EFF6FF]/65 p-1 ${
        fullWidth ? "grid w-full grid-cols-1 sm:grid-cols-3" : ""
      } ${className}`}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        const Icon = opt.icon;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`relative flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? variant === "dark"
                  ? "text-white"
                  : "text-[#1D4ED8]"
                : "text-[#475569] hover:text-[#0B2545]"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className={`absolute inset-0 rounded-lg ${
                  variant === "dark"
                    ? "bg-[#1D4ED8] shadow-[0_2px_6px_rgba(29,78,216,0.28),inset_0_1px_0_rgba(255,255,255,0.2)]"
                    : "border border-[#BFDBFE] bg-white shadow-[0_1px_3px_rgba(11,37,69,0.08)]"
                }`}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {Icon && <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
