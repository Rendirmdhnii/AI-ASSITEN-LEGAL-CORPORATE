import React from "react";
import Link from "next/link";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";

interface LegalDocPageLayoutProps {
  breadcrumb: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  updatedAt?: string;
  children: React.ReactNode;
}

export function LegalDocPageLayout({
  breadcrumb,
  eyebrow,
  title,
  subtitle,
  updatedAt = "Pembaruan terakhir: Desember 2026",
  children,
}: LegalDocPageLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB] text-[#0B2545]">
      <PortalHeader />

      {/* Compact Corporate Navy Page Banner */}
      <section className="hero-navy-surface px-4 py-10 sm:px-8">
        <div
          aria-hidden="true"
          className="hero-navy-grid pointer-events-none absolute inset-0"
        />
        <div className="relative z-10 mx-auto max-w-4xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#BFDBFE]">
            <Link href="/" className="hover:text-white">
              Beranda
            </Link>
            <span>/</span>
            <Link href="/legal" className="hover:text-white">
              Dokumen Legal
            </Link>
            {breadcrumb !== "Pusat Dokumen Legal" && (
              <>
                <span>/</span>
                <span className="text-white">{breadcrumb}</span>
              </>
            )}
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#93C5FD]">
            {eyebrow}
          </p>
          <h1 className="font-legal-serif text-3xl font-bold text-white">
            {title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#DBEAFE]">
            {subtitle}
          </p>
          <p className="pt-1 text-[11px] text-[#93C5FD]">{updatedAt}</p>
        </div>
      </section>

      <main className="flex-1 px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-4xl rounded-xl border border-[#DCE4EF] bg-white p-6 shadow-xs sm:p-8">
          <div className="space-y-6 text-sm leading-relaxed text-[#334155]">
            {children}
          </div>
        </div>
      </main>

      <PortalFooter />
    </div>
  );
}
