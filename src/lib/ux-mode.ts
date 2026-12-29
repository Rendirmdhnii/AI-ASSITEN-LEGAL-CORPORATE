"use client";

import { useEffect, useState } from "react";

export type UxMode = "simpel" | "pro";

const UX_MODE_KEY = "lexanusa_ux_mode_v2";
const UX_MODE_EVENT = "lexanusa:ux-mode-change";

/**
 * Defaults to "simpel" (Mode Mudah / Anti-Gaptek) for first-time visitors.
 * Users can toggle instantaneously to "pro" (Mode Lengkap / Pro) at any time.
 */
export function readUxMode(): UxMode {
  if (typeof window === "undefined") return "simpel";
  try {
    const raw = window.localStorage.getItem(UX_MODE_KEY);
    return raw === "pro" ? "pro" : "simpel";
  } catch {
    return "simpel";
  }
}

export function writeUxMode(mode: UxMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(UX_MODE_KEY, mode);
    window.dispatchEvent(new CustomEvent(UX_MODE_EVENT, { detail: mode }));
  } catch {
    // ignore storage errors
  }
}

export function useUxMode(): [UxMode, (next: UxMode) => void] {
  const [mode, setMode] = useState<UxMode>("simpel");

  useEffect(() => {
    setMode(readUxMode());
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<UxMode>;
      if (custom.detail === "simpel" || custom.detail === "pro") {
        setMode(custom.detail);
      }
    };
    window.addEventListener(UX_MODE_EVENT, handler);
    return () => window.removeEventListener(UX_MODE_EVENT, handler);
  }, []);

  const update = (next: UxMode) => {
    setMode(next);
    writeUxMode(next);
  };

  return [mode, update];
}
