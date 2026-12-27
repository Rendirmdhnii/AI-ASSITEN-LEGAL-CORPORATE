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
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E5E5E3] bg-[#F7F6F3] p-1 ${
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
                  : "text-[#0F172A]"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className={`absolute inset-0 rounded-lg ${
                  variant === "dark"
                    ? "bg-[#111827] shadow-[0_1px_2px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.16)]"
                    : "border border-[#E5E5E3] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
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
