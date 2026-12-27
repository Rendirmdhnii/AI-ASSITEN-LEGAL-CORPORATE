"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  Search,
  ShieldCheck,
} from "lucide-react";
import { CitationInspectorDrawer } from "@/components/CitationInspectorDrawer";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import {
  RevealSection,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/RevealSection";
import { SlidingPillTabs } from "@/components/motion/SlidingPillTabs";
import { TiltCard3D } from "@/components/motion/TiltCard3D";
import { VERIFIED_STATUTE_CORPUS } from "@/lib/legal-corpus";
import type { StatuteCorpusEntry, VerifiedCitation } from "@/types/legal";

export default function PusatDataPage() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [inspected, setInspected] = useState<VerifiedCitation | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(VERIFIED_STATUTE_CORPUS.map((e) => e.kategori))
    );
    return ["Semua", ...unique];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VERIFIED_STATUTE_CORPUS.filter((entry) => {
      if (selectedCategory !== "Semua" && entry.kategori !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        entry.regulasi.toLowerCase().includes(q) ||
        entry.pasal.toLowerCase().includes(q) ||
        entry.judul.toLowerCase().includes(q) ||
        entry.teks_substansi.toLowerCase().includes(q) ||
        entry.kata_kunci.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, selectedCategory]);

  const openInspector = (entry: StatuteCorpusEntry) => {
    setInspected({
      source_id: entry.source_id,
      regulasi: `${entry.regulasi} — ${entry.pasal}`,
      status_verifikasi: "Terverifikasi Pustaka",
      status_berlaku: entry.status_berlaku,
      keterangan_status: entry.keterangan_status,
      kutipan_relevan: entry.teks_substansi,
      url_resmi: entry.url_resmi,
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB] text-[#0B2545]">
      <PortalHeader />

      {/* Compact Corporate Navy Page Banner */}
      <section className="hero-navy-surface px-4 py-10 sm:px-8">
        <div
          aria-hidden="true"
          className="hero-navy-grid pointer-events-none absolute inset-0"
        />
        <div className="relative z-10 mx-auto max-w-6xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#BFDBFE]">
            <Link href="/" className="hover:text-white">
              Beranda
            </Link>
            <span>/</span>
            <span className="text-white">Pusat Data Peraturan RI</span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-[#EFF6FF]">
            <BookOpen className="h-3.5 w-3.5 text-[#93C5FD]" strokeWidth={1.75} />
            Pusat Data Peraturan Terverifikasi ({VERIFIED_STATUTE_CORPUS.length} Pasal)
          </span>
          <h1 className="font-legal-serif text-3xl font-bold text-white">
            Pusat Data Peraturan RI &amp; Kepatuhan Data Pribadi
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#DBEAFE]">
            Seluruh pasal inti di bawah ini menjadi rujukan resmi LexaNusa,
            lengkap dengan status keberlakuan dan pemeriksaan langsung ke portal
            JDIH resmi.
          </p>
        </div>
      </section>

      <main className="flex-1 px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-6xl space-y-8">

          {/* UU PDP & PP 33/2026 Compliance Hub */}
          <section
            id="pdp-hub"
            className="scroll-mt-20 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-6 space-y-3"
          >
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[#065F46]"
                strokeWidth={1.75}
              />
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-[#065F46]">
                  Pusat Kepatuhan UU No. 27/2022 &amp; PP No. 33/2026 (Berlaku Penuh 16 Januari 2027)
                </h2>
                <p className="text-xs leading-relaxed text-[#065F46]/90">
                  LexaNusa menerapkan <strong>Penyamaran Data Pribadi Otomatis</strong>{" "}
                  sebelum teks diproses: NIK (16 digit), NPWP, nomor
                  telepon, email, nomor rekening, alamat, dan nama pihak tertentu
                  disamarkan secara otomatis menjadi penanda anonim. Dokumen dan
                  rekaman suara diproses sementara tanpa penyimpanan jangka
                  panjang.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Link
                    href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=review"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#065F46] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#064E3B]"
                  >
                    Cek Kepatuhan Kontrak UU PDP
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                  <Link
                    href="/workspace?nav=calendar"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#065F46]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#065F46]"
                  >
                    Lihat Tenggat 16 Jan 2027 di Kalender
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* Search & Category Filters */}
          <div className="space-y-3">
            <div className="relative max-w-xl">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nomor UU, pasal, atau topik..."
                className="w-full rounded-lg border border-[#E5E5E3] bg-white py-2.5 pl-9 pr-3 text-xs text-[#0F172A] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <SlidingPillTabs
              layoutId="pusat-data-category-pills"
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categories.map((cat) => ({ id: cat, label: cat }))}
            />
          </div>

          {/* All Matching Entries */}
          <StaggerGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((entry) => (
              <StaggerItem key={entry.source_id}>
                <TiltCard3D maxTilt={3.5}>
                  <div className="flex h-full flex-col justify-between p-5">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded bg-[#F7F6F3] px-2 py-0.5 text-[11px] font-semibold text-[#0F172A]">
                          {entry.pasal} — {entry.kategori}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                            entry.status_berlaku === "Berlaku"
                              ? "bg-[#ECFDF5] text-[#065F46]"
                              : entry.status_berlaku === "Dicabut / Digantikan"
                                ? "bg-[#FEF2F2] text-[#991B1B]"
                                : "bg-[#FFFBEB] text-[#92400E]"
                          }`}
                        >
                          {entry.status_berlaku}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        {entry.judul}
                      </h3>
                      <p className="text-xs font-medium text-[#475569]">
                        {entry.regulasi}
                      </p>
                      <p className="text-xs leading-relaxed text-[#475569]">
                        {entry.teks_substansi}
                      </p>
                      <p className="text-[11px] text-[#71717A]">
                        Status: {entry.keterangan_status}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E5E5E3] pt-3">
                      <button
                        type="button"
                        onClick={() => openInspector(entry)}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Periksa Bunyi Pasal &amp; Verifikasi JDIH
                      </button>
                      <a
                        href={entry.url_resmi}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#475569] hover:text-[#0F172A]"
                      >
                        BPK / JDIH
                        <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                      </a>
                    </div>
                  </div>
                </TiltCard3D>
              </StaggerItem>
            ))}
          </StaggerGroup>
          <RevealSection className="hidden">{null}</RevealSection>
        </div>
      </main>

      <PortalFooter />

      <CitationInspectorDrawer
        citation={inspected}
        customCorpus={[]}
        onClose={() => setInspected(null)}
      />
    </div>
  );
}
