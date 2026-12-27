import React, { Suspense } from "react";
import { LexaNusaApp } from "@/components/LexaNusaApp";

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F8F7] text-xs text-[#71717A]">
          Memuat ruang kerja LexaNusa...
        </div>
      }
    >
      <LexaNusaApp />
    </Suspense>
  );
}
