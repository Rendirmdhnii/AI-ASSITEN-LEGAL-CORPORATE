"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ClipboardCheck,
  Compass,
  ExternalLink,
  FileSearch,
  GitCompareArrows,
  HeartHandshake,
  Landmark,
  MessageSquare,
  Mic,
  PenLine,
  Scale,
  Search,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { CitationInspectorDrawer } from "@/components/CitationInspectorDrawer";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { HeroDossier3D } from "@/components/motion/HeroDossier3D";
import {
  RevealSection,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/RevealSection";
import { TiltCard3D } from "@/components/motion/TiltCard3D";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import { VERIFIED_STATUTE_CORPUS } from "@/lib/legal-corpus";
import { writeUxMode } from "@/lib/ux-mode";
import type {
  InstitutionType,
  StatuteCorpusEntry,
  VerifiedCitation,
  VoiceCommandResult,
} from "@/types/legal";

const CORPUS_TOPICS = [
  "Semua",
  "Korporasi & Kontrak",
  "Data Pribadi & Siber",
  "Ketenagakerjaan",
  "Litigasi & Advokat",
  "Pemerintahan & Perizinan",
  "Bantuan Hukum",
] as const;

function matchesTopic(entry: StatuteCorpusEntry, topic: string): boolean {
  if (topic === "Semua") return true;
  const hay = `${entry.kategori} ${entry.regulasi} ${entry.judul}`.toLowerCase();
  if (topic === "Korporasi & Kontrak") {
    return (
      hay.includes("perjanjian") ||
      hay.includes("perseroan") ||
      hay.includes("korporasi")
    );
  }
  if (topic === "Data Pribadi & Siber") {
    return hay.includes("data pribadi") || hay.includes("ite") || hay.includes("ai");
  }
  if (topic === "Ketenagakerjaan") {
    return hay.includes("ketenagakerjaan") || hay.includes("cipta kerja");
  }
  if (topic === "Litigasi & Advokat") {
    return (
      hay.includes("acara") ||
      hay.includes("arbitrase") ||
      hay.includes("advokat") ||
      hay.includes("pidana") ||
      hay.includes("ptun")
    );
  }
  if (topic === "Pemerintahan & Perizinan") {
    return (
      hay.includes("peraturan") ||
      hay.includes("administrasi") ||
      hay.includes("perizinan") ||
      hay.includes("oss")
    );
  }
  if (topic === "Bantuan Hukum") {
    return hay.includes("bantuan hukum");
  }
  return true;
}

function detectSmartRouteFromText(text: string): string {
  const q = text.trim();
  const lower = q.toLowerCase();
  const encoded = encodeURIComponent(q);

  if (
    lower.includes("bandingkan") ||
    lower.includes("perbedaan") ||
    lower.includes("vs")
  ) {
    return `/workspace?inst=perusahaan&mod=corp-kontrak&tool=compare`;
  }
  if (
    lower.includes("periksa") ||
    lower.includes("review") ||
    lower.includes("cek kontrak") ||
    lower.includes("cek surat")
  ) {
    return `/workspace?inst=perusahaan&mod=corp-kontrak&tool=review`;
  }
  if (
    lower.includes("buat") ||
    lower.includes("bikinkan") ||
    lower.includes("susun") ||
    lower.includes("draf") ||
    lower.includes("draft") ||
    lower.includes("perjanjian") ||
    lower.includes("kontrak") ||
    lower.includes("somasi") ||
    lower.includes("surat kuasa") ||
    lower.includes("mou") ||
    lower.includes("nda")
  ) {
    return `/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft&q=${encoded}`;
  }
  // Default: everyday question -> Klinik Tanya Hukum Bahasa Awam
  return `/klinik?q=${encoded}`;
}

export function PortalHomePage() {
  const router = useRouter();
  const [commandInput, setCommandInput] = useState("");
  const [showVnBar, setShowVnBar] = useState(false);

  // Guided 2-step modal ("Pandu Saya")
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideStep, setGuideStep] = useState<1 | 2>(1);
  const [guideRole, setGuideRole] = useState<{
    inst: InstitutionType;
    ux: "simpel" | "pro";
    label: string;
  } | null>(null);

  // Live Regulation Corpus Search
  const [corpusQuery, setCorpusQuery] = useState("");
  const [corpusTopic, setCorpusTopic] = useState<string>("Semua");
  const [inspectedCitation, setInspectedCitation] =
    useState<VerifiedCitation | null>(null);

  const filteredCorpus = useMemo(() => {
    const q = corpusQuery.trim().toLowerCase();
    return VERIFIED_STATUTE_CORPUS.filter((entry) => {
      if (!matchesTopic(entry, corpusTopic)) return false;
      if (!q) return true;
      return (
        entry.regulasi.toLowerCase().includes(q) ||
        entry.pasal.toLowerCase().includes(q) ||
        entry.judul.toLowerCase().includes(q) ||
        entry.teks_substansi.toLowerCase().includes(q) ||
        entry.kata_kunci.some((k) => k.toLowerCase().includes(q))
      );
    }).slice(0, 6);
  }, [corpusQuery, corpusTopic]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) {
      router.push("/workspace");
      return;
    }
    const safe = anonymizeIndonesianPii(commandInput).maskedText;
    router.push(detectSmartRouteFromText(safe));
  };

  const handleVoiceCommand = (vn: VoiceCommandResult) => {
    const safe = anonymizeIndonesianPii(vn.instruksi_rapi).maskedText;
    const encoded = encodeURIComponent(safe);
    if (vn.intent === "lbh") {
      router.push(`/workspace?inst=lbh&mod=lbh-penerimaan&tool=lbh_intake&q=${encoded}&mode=simpel`);
      return;
    }
    if (vn.intent === "memo") {
      router.push(`/workspace?inst=perusahaan&mod=corp-kepatuhan&tool=legal_memo&q=${encoded}`);
      return;
    }
    if (vn.intent === "chat") {
      router.push(`/klinik?q=${encoded}`);
      return;
    }
    const inst = vn.rekomendasi_instansi ?? "perusahaan";
    router.push(`/workspace?inst=${inst}&mod=corp-kontrak&tool=draft&q=${encoded}`);
  };

  const openInspectorFromCorpus = (entry: StatuteCorpusEntry) => {
    setInspectedCitation({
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
    <div className="flex min-h-screen flex-col bg-[#F8F8F7] text-[#0F172A]">
      <PortalHeader />

      <main className="flex-1">
        {/* ================================================================ */}
        {/* HERO SECTION — ANTI-BINGUNG + 3D FLOATING LEGAL DOSSIER          */}
        {/* ================================================================ */}
        <section className="border-b border-[#E5E5E3]/80 bg-white/85 px-4 py-12 backdrop-blur-xs sm:px-8 sm:py-16">
          <div className="mx-auto max-w-6xl space-y-10">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="space-y-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E3] bg-[#F7F6F3] px-3 py-1 text-[11px] font-medium text-[#475569]">
                    <Scale
                      className="h-3.5 w-3.5 text-[#0F172A]"
                      strokeWidth={1.75}
                    />
                    Platform Kerja Hukum All-in-One Indonesia
                  </span>

                  <h1 className="font-legal-serif text-3xl font-bold tracking-tight text-[#0F172A] sm:text-5xl sm:leading-[1.12]">
                    Semua Urusan Hukum, Selesai di Satu Tempat.
                  </h1>

                  <p className="max-w-2xl text-sm leading-relaxed text-[#475569] sm:text-base">
                    Susun kontrak, periksa surat berisiko, ubah rekaman rapat
                    menjadi laporan, hingga pantau izin dan tenggat waktu. Cukup
                    pilih kebutuhan atau sampaikan melalui pesan suara.
                  </p>
                </div>

                {/* Central Smart Command Box */}
                <div className="space-y-3">
                  <form
                    onSubmit={handleCommandSubmit}
                    className="surface-porcelain rounded-xl border border-[#D4D4D0] bg-[#F7F6F3] p-2 transition duration-200 focus-within:border-[#0F172A]/45 focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0F172A]/[0.06]"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={commandInput}
                        onChange={(e) => setCommandInput(e.target.value)}
                        placeholder="Tuliskan kebutuhan hukum Anda... Contoh: Buatkan perjanjian bagi hasil 70% dan 30%, atau tanya ketentuan pesangon PHK"
                        className="flex-1 bg-transparent px-3 py-2.5 text-sm text-[#0F172A] placeholder:text-[#71717A] focus:outline-none"
                      />
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowVnBar((v) => !v)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-2.5 text-xs font-medium text-[#0F172A] transition hover:border-[#111827]"
                        >
                          <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Rekam Suara
                        </button>
                        <button
                          type="submit"
                          className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#1F2937]"
                        >
                          Kerjakan Sekarang
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            strokeWidth={1.75}
                          />
                        </button>
                      </div>
                    </div>
                  </form>

                  <AnimatePresence>
                    {showVnBar && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="rounded-xl border border-[#E5E5E3] bg-white p-4 shadow-xs"
                      >
                        <p className="mb-2 text-xs text-[#475569]">
                          Rekam instruksi secara langsung atau unggah rekaman
                          suara (data pribadi otomatis disamarkan):
                        </p>
                        <VoiceNoteTrigger
                          institution="perusahaan"
                          mode="auto"
                          label="Mulai Rekam Suara"
                          onResult={handleVoiceCommand}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setGuideStep(1);
                        setGuideRole(null);
                        setGuideOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#E5E5E3] bg-[#F7F6F3] px-3.5 py-2 text-xs font-medium text-[#0F172A] transition hover:border-[#111827] hover:bg-white"
                    >
                      <Compass className="h-4 w-4" strokeWidth={1.75} />
                      Bingung mulai dari mana? Pandu Saya (2 Pertanyaan)
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive 3D Floating Legal Dossier */}
              <div className="lg:col-span-5">
                <HeroDossier3D />
              </div>
            </div>

            {/* 6 Big Everyday Action Cards with 3D Tilt */}
            <StaggerGroup className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Buat Surat & Kontrak",
                  desc: "Ketik atau bicara, langsung jadi Word & PDF rapi.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft",
                  icon: PenLine,
                },
                {
                  title: "Cek Surat Berbahaya",
                  desc: "Unggah PDF/foto, data pribadi disamarkan otomatis.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=review",
                  icon: FileSearch,
                },
                {
                  title: "Bandingkan 2 Berkas",
                  desc: "Cari perbedaan tersembunyi antara dua versi surat.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=compare",
                  icon: GitCompareArrows,
                },
                {
                  title: "Rekam Rapat Jadi Laporan",
                  desc: "Unggah rekaman (hingga 50 MB) atau rekam secara langsung.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=meeting",
                  icon: Mic,
                },
                {
                  title: "Tanya Hukum Bahasa Simpel",
                  desc: "Jawaban jelas lengkap dengan pasal asli yang berlaku.",
                  href: "/klinik",
                  icon: MessageSquare,
                },
                {
                  title: "Cek Izin & Batas Waktu",
                  desc: "Daftar periksa kelengkapan berkas & pengingat tenggat.",
                  href: "/workspace?nav=calendar",
                  icon: Calendar,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <StaggerItem key={card.title}>
                    <TiltCard3D maxTilt={4}>
                      <Link
                        href={card.href}
                        className="group flex h-full items-start gap-3.5 p-4"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F7F6F3] text-[#0F172A] shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] transition group-hover:bg-[#111827] group-hover:text-white">
                          <Icon className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-[#0F172A]">
                            {card.title}
                          </p>
                          <p className="text-xs leading-relaxed text-[#475569]">
                            {card.desc}
                          </p>
                        </div>
                      </Link>
                    </TiltCard3D>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION: PILIH SESUAI PERAN KAMU (6 CLEAN CARDS)                  */}
        {/* ================================================================ */}
        <section className="px-4 py-14 sm:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                Ruang Kerja Terpersonalisasi
              </p>
              <h2 className="font-legal-serif text-2xl font-bold text-[#0F172A] sm:text-3xl">
                Pilih Sesuai Peran Anda
              </h2>
              <p className="text-sm text-[#475569]">
                Menu, daftar berkas, dan bahasa panduan otomatis menyesuaikan
                instansi atau kebutuhan kerja Anda.
              </p>
            </div>

            <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Pribadi, Mahasiswa & UMKM",
                  badge: "Mode Simpel",
                  desc: "Bahasa sehari-hari tanpa jargon rumit untuk sewa, kerja sama usaha, utang piutang, atau tanya hak pekerja.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&mode=simpel",
                  icon: User,
                },
                {
                  title: "Perusahaan (Divisi Legal)",
                  badge: "6 Modul + CLC",
                  desc: "Legalitas PT, tata kelola RUPS, kontrak, ketenagakerjaan, aset/HKI, kepatuhan, serta supervisi Chief Legal Counsel.",
                  href: "/workspace?inst=perusahaan&mode=pro",
                  icon: Building2,
                },
                {
                  title: "Kantor Hukum (Law Firm)",
                  badge: "5 Modul",
                  desc: "Administrasi klien & KYC, non-litigasi (LO/LDD), gugatan perdata, pembelaan pidana, hingga banding/kasasi/PK.",
                  href: "/workspace?inst=lawfirm&mode=pro",
                  icon: Scale,
                },
                {
                  title: "Lembaga Bantuan Hukum (LBH)",
                  badge: "4 Modul + Suara",
                  desc: "Penerimaan perkara bahasa sederhana & rekam suara, verifikasi KTP/SKTM, pendampingan pro bono, dan advokasi.",
                  href: "/workspace?inst=lbh&mode=simpel",
                  icon: HeartHandshake,
                },
                {
                  title: "Audit (termasuk Audit Hukum)",
                  badge: "4 Modul + LHA",
                  desc: "Perencanaan & DRL, kertas kerja pelaksanaan, objek pemeriksaan, hingga LHA, Management Letter, dan Rencana Tindak Lanjut.",
                  href: "/workspace?inst=audit&mode=pro",
                  icon: ClipboardCheck,
                },
                {
                  title: "Lembaga Pemerintahan",
                  badge: "5 Modul",
                  desc: "Pembentukan peraturan UU 12/2011, SK/SE/Nota Dinas, kerja sama/PBJ, jawaban PTUN, dan dokumentasi JDIH.",
                  href: "/workspace?inst=pemerintahan&mode=pro",
                  icon: Landmark,
                },
              ].map((role) => {
                const Icon = role.icon;
                return (
                  <StaggerItem key={role.title}>
                    <TiltCard3D maxTilt={4}>
                      <Link
                        href={role.href}
                        className="group flex h-full flex-col justify-between p-5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F7F6F3] text-[#0F172A] transition group-hover:bg-[#111827] group-hover:text-white">
                              <Icon className="h-4 w-4" strokeWidth={1.75} />
                            </div>
                            <span className="rounded-md border border-[#E5E5E3] bg-[#F7F6F3] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                              {role.badge}
                            </span>
                          </div>
                          <h3 className="mt-4 text-base font-semibold text-[#0F172A]">
                            {role.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                            {role.desc}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-[#E5E5E3] pt-3 text-xs font-medium text-[#0F172A]">
                          <span>Masuk Ruang Kerja</span>
                          <ArrowRight
                            className="h-4 w-4 text-[#71717A] transition group-hover:translate-x-1 group-hover:text-[#0F172A]"
                            strokeWidth={1.75}
                          />
                        </div>
                      </Link>
                    </TiltCard3D>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION: PUSAT EKOSISTEM PRODUK LEXANUSA (3 COLUMNS)              */}
        {/* ================================================================ */}
        <section className="border-y border-[#E5E5E3] bg-white px-4 py-14 sm:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="max-w-2xl space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                  Ekosistem Produk
                </p>
                <h2 className="font-legal-serif text-2xl font-bold text-[#0F172A] sm:text-3xl">
                  Pusat Ekosistem Produk LexaNusa
                </h2>
              </div>
              <Link
                href="/produk"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] hover:underline"
              >
                Lihat Katalog Lengkap
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {/* Pillar 1 */}
              <div className="rounded-xl border border-[#E5E5E3] bg-[#F8F8F7] p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                  LexaNusa Riset
                </p>
                <ul className="space-y-2.5 text-xs text-[#475569]">
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065F46]" strokeWidth={2} />
                    <span>
                      <strong className="text-[#0F172A]">Tanya Hukum Bersitasi:</strong>{" "}
                      Jawaban merujuk pasal terverifikasi + verifikasi live JDIH.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065F46]" strokeWidth={2} />
                    <span>
                      <strong className="text-[#0F172A]">Pusat Data Peraturan RI:</strong>{" "}
                      Status berlaku pasal ditampilkan eksplisit.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065F46]" strokeWidth={2} />
                    <span>
                      <strong className="text-[#0F172A]">Pustaka Internal &amp; SOP:</strong>{" "}
                      Unggah PDF buku, jurnal, dan SOP perusahaan sendiri.
                    </span>
                  </li>
                </ul>
              </div>

              {/* Pillar 2 */}
              <div className="rounded-xl border border-[#E5E5E3] bg-[#F8F8F7] p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                  LexaNusa Kerja
                </p>
                <ul className="space-y-2.5 text-xs text-[#475569]">
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065F46]" strokeWidth={2} />
                    <span>
                      <strong className="text-[#0F172A]">Studio Draf 3 Template:</strong>{" "}
                      Klasik Hukum, Korporat Modern, &amp; Naskah Dinas siap Word/PDF.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065F46]" strokeWidth={2} />
                    <span>
                      <strong className="text-[#0F172A]">Periksa, Bandingkan &amp; Rekam Rapat:</strong>{" "}
                      Pemeriksaan risiko, perbandingan Dokumen 1 vs 2, &amp; rekaman hingga 50 MB.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065F46]" strokeWidth={2} />
                    <span>
                      <strong className="text-[#0F172A]">Mode Audit &amp; Kalender Tenggat:</strong>{" "}
                      LHA, Management Letter, Rencana Tindak Lanjut, &amp; ekspor kalender .ics.
                    </span>
                  </li>
                </ul>
              </div>

              {/* Pillar 3 */}
              <div className="rounded-xl border border-[#E5E5E3] bg-[#F8F8F7] p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                  LexaNusa Publik &amp; Kepatuhan
                </p>
                <ul className="space-y-2.5 text-xs text-[#475569]">
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065F46]" strokeWidth={2} />
                    <span>
                      <strong className="text-[#0F172A]">Klinik Bahasa Awam &amp; LBH:</strong>{" "}
                      Akses bantuan hukum bahasa sederhana dan dukungan pro bono.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065F46]" strokeWidth={2} />
                    <span>
                      <strong className="text-[#0F172A]">Kepatuhan UU PDP &amp; PP 33/2026:</strong>{" "}
                      Penyamaran data pribadi otomatis sebelum analisis dilakukan.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 rounded bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-medium text-[#92400E]">
                      Segera Hadir
                    </span>
                    <span>
                      Akademi &amp; Sertifikasi, Direktori Advokat Berlisensi, &amp;
                      Ringkasan Regulasi Harian.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION: PUSAT DATA PERATURAN RI & KEPATUHAN TERKINI              */}
        {/* ================================================================ */}
        <section className="px-4 py-14 sm:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="max-w-2xl space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                  Pustaka Terverifikasi ({VERIFIED_STATUTE_CORPUS.length} Pasal Inti)
                </p>
                <h2 className="font-legal-serif text-2xl font-bold text-[#0F172A] sm:text-3xl">
                  Pusat Data Peraturan RI &amp; Kepatuhan Terkini
                </h2>
              </div>
              <Link
                href="/pusat-data"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] hover:underline"
              >
                Buka Seluruh Pusat Data
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            {/* Highlight Box: UU PDP & PP 33/2026 */}
            <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#065F46]"
                    strokeWidth={1.75}
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#065F46]">
                      Kepatuhan Data Pribadi — UU No. 27/2022 &amp; PP No. 33/2026
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#065F46]/90">
                      Menuju pemberlakuan penuh <strong>16 Januari 2027</strong>,
                      LexaNusa menyamarkan NIK, NPWP, nomor telepon, email,
                      rekening, alamat, dan nama pihak tertentu secara otomatis
                      sebelum dokumen diproses.
                    </p>
                  </div>
                </div>
                <Link
                  href="/pusat-data#pdp-hub"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#064E3B]"
                >
                  Pelajari Kepatuhan PDP
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>

            {/* Live Search & Topic Filter */}
            <div className="space-y-3">
              <div className="relative max-w-xl">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={corpusQuery}
                  onChange={(e) => setCorpusQuery(e.target.value)}
                  placeholder="Cari UU, pasal, atau topik... (mis: PDP, PT, Cipta Kerja, PTUN, Bantuan Hukum)"
                  className="w-full rounded-lg border border-[#E5E5E3] bg-white py-2.5 pl-9 pr-3 text-xs text-[#0F172A] focus:border-[#111827] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CORPUS_TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCorpusTopic(t)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      corpusTopic === t
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-[#E5E5E3] bg-white text-[#475569] hover:border-[#111827]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Statute Cards */}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {filteredCorpus.map((entry) => (
                <div
                  key={entry.source_id}
                  className="flex flex-col justify-between rounded-xl border border-[#E5E5E3] bg-white p-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded bg-[#F8F8F7] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                        {entry.pasal}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                          entry.status_berlaku === "Berlaku"
                            ? "bg-[#ECFDF5] text-[#065F46]"
                            : "bg-[#FFFBEB] text-[#92400E]"
                        }`}
                      >
                        {entry.status_berlaku}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold leading-snug text-[#0F172A]">
                      {entry.judul}
                    </h3>
                    <p className="text-[11px] font-medium text-[#475569]">
                      {entry.regulasi}
                    </p>
                    <p className="line-clamp-3 text-xs leading-relaxed text-[#475569]">
                      {entry.teks_substansi}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E5E5E3] pt-3">
                    <button
                      type="button"
                      onClick={() => openInspectorFromCorpus(entry)}
                      className="text-xs font-semibold text-[#0F172A] hover:underline"
                    >
                      Lihat Bunyi Asli &amp; Cek JDIH
                    </button>
                    <a
                      href={entry.url_resmi}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#475569] hover:text-[#0F172A]"
                    >
                      Portal
                      <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION: PILIHAN PAKET & AKSES (ZERO PRICING FIGURES)            */}
        {/* ================================================================ */}
        <section
          id="paket"
          className="scroll-mt-16 border-t border-[#E5E5E3] bg-white/90 px-4 py-14 sm:px-8"
        >
          <RevealSection className="mx-auto max-w-6xl space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                Skema Layanan
              </p>
              <h2 className="font-legal-serif text-2xl font-bold text-[#0F172A] sm:text-3xl">
                Pilihan Paket &amp; Akses
              </h2>
              <p className="text-xs leading-relaxed text-[#475569]">
                Saat ini masih dalam tahap uji coba. Seluruh fitur inti dapat
                langsung dicoba di Ruang Kerja — skema harga akan diumumkan
                kemudian.
              </p>
            </div>

            <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  name: "Dasar",
                  audience: "Mahasiswa, UMKM, Advokat Mandiri",
                  tierLabel: "Tahap Uji Coba",
                  unit: "Biaya diumumkan kemudian",
                  features: [
                    "Klinik Tanya Hukum + Sitasi",
                    "Studio Draf Word & PDF (3 Template)",
                    "Penyamaran data pribadi otomatis",
                  ],
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&mode=simpel",
                  highlight: false,
                },
                {
                  name: "Tim & Profesional",
                  audience: "Kantor Hukum, Legal Perusahaan, Auditor",
                  tierLabel: "Skema Tim",
                  unit: "Menyesuaikan kebutuhan tim",
                  features: [
                    "Seluruh 24 modul 5 instansi",
                    "Rekam Rapat hingga 50 MB & Bandingkan Dokumen",
                    "Memo Internal, Legal Opinion & Mode Audit LHA",
                  ],
                  href: "/workspace?inst=perusahaan&mode=pro",
                  highlight: true,
                },
                {
                  name: "Enterprise & Instansi",
                  audience: "Korporasi Besar, Lembaga Pemerintahan",
                  tierLabel: "Penawaran Khusus",
                  unit: "Lisensi & server khusus",
                  features: [
                    "Standar Playbook & Pustaka SOP internal khusus",
                    "Supervisi Chief Legal Counsel & Audit Trail penuh",
                    "Integrasi JDIH & penyesuaian keamanan instansi",
                  ],
                  href: "/workspace?inst=pemerintahan&mode=pro",
                  highlight: false,
                },
                {
                  name: "LBH & Advokasi",
                  audience: "Lembaga Bantuan Hukum",
                  tierLabel: "Skema Khusus",
                  unit: "Dukungan CSR atau hibah",
                  features: [
                    "Formulir bahasa sederhana & rekam suara warga",
                    "Daftar periksa KTP/KK & SKTM (UU No. 16/2011)",
                    "Draf Pro Bono, Policy Brief, & Amicus Curiae",
                  ],
                  href: "/workspace?inst=lbh&mode=simpel",
                  highlight: false,
                },
              ].map((tier) => (
                <StaggerItem key={tier.name}>
                  <TiltCard3D
                    maxTilt={3.5}
                    className={
                      tier.highlight
                        ? "border-[#111827] bg-[#F7F6F3] shadow-[0_12px_30px_-14px_rgba(15,23,42,0.16)]"
                        : ""
                    }
                  >
                    <div className="flex h-full flex-col justify-between p-5">
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">
                          {tier.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#475569]">
                          {tier.audience}
                        </p>
                        <p className="mt-4 text-lg font-bold text-[#0F172A]">
                          {tier.tierLabel}
                        </p>
                        <p className="text-[11px] text-[#71717A]">{tier.unit}</p>
                        <ul className="mt-4 space-y-2 border-t border-[#E5E5E3] pt-4 text-xs text-[#475569]">
                          {tier.features.map((f) => (
                            <li key={f} className="flex items-start gap-2">
                              <Check
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#065F46]"
                                strokeWidth={2}
                              />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Link
                        href={tier.href}
                        className={`mt-5 block rounded-lg px-3.5 py-2 text-center text-xs font-medium transition ${
                          tier.highlight
                            ? "btn-tactile bg-[#111827] text-white hover:bg-[#1F2937]"
                            : "border border-[#E5E5E3] bg-white text-[#0F172A] hover:border-[#111827]"
                        }`}
                      >
                        Coba Ruang Kerja
                      </Link>
                    </div>
                  </TiltCard3D>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </RevealSection>
        </section>
      </main>

      <PortalFooter />

      {/* ================================================================ */}
      {/* 2-STEP GUIDED HELPER MODAL ("PANDU SAYA")                         */}
      {/* ================================================================ */}
      {guideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0F172A]/35"
            onClick={() => setGuideOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-xl border border-[#E5E5E3] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                  Panduan Cepat — Langkah {guideStep} dari 2
                </p>
                <h2 className="mt-1 text-base font-semibold text-[#0F172A]">
                  {guideStep === 1
                    ? "1. Anda menggunakan LexaNusa sebagai siapa?"
                    : `2. Apa yang ingin Anda kerjakan saat ini? (${guideRole?.label})`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded p-1 text-[#71717A] hover:bg-[#F8F8F7]"
                aria-label="Tutup panduan"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {guideStep === 1 ? (
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  { label: "Orang Awam / Pribadi", inst: "perusahaan" as const, ux: "simpel" as const },
                  { label: "Pemilik UMKM / Usaha", inst: "perusahaan" as const, ux: "simpel" as const },
                  { label: "Perusahaan (Divisi Legal)", inst: "perusahaan" as const, ux: "pro" as const },
                  { label: "Kantor Hukum (Law Firm)", inst: "lawfirm" as const, ux: "pro" as const },
                  { label: "Lembaga Bantuan Hukum (LBH)", inst: "lbh" as const, ux: "simpel" as const },
                  { label: "Auditor / Audit Hukum", inst: "audit" as const, ux: "pro" as const },
                  { label: "Lembaga Pemerintahan", inst: "pemerintahan" as const, ux: "pro" as const },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setGuideRole(opt);
                      writeUxMode(opt.ux);
                      setGuideStep(2);
                    }}
                    className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3.5 py-2.5 text-left text-xs font-medium text-[#0F172A] transition hover:border-[#111827] hover:bg-white"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {[
                  {
                    label: "Buat surat, kontrak, atau perjanjian baru",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&tool=draft&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                  {
                    label: "Periksa surat atau kontrak yang berisiko",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&tool=review&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                  {
                    label: "Bandingkan 2 versi dokumen / surat",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&tool=compare&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                  {
                    label: "Rekam rapat atau unggah rekaman menjadi notulen dan memo",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&tool=meeting&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                  {
                    label: "Tanya masalah hukum dengan bahasa sederhana",
                    go: () => router.push("/klinik"),
                  },
                  {
                    label: "Cek kelengkapan berkas izin & kalender tenggat",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                ].map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => {
                      setGuideOpen(false);
                      action.go();
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3.5 py-2.5 text-left text-xs font-medium text-[#0F172A] transition hover:border-[#111827] hover:bg-white"
                  >
                    <span>{action.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#475569]" strokeWidth={1.75} />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setGuideStep(1)}
                  className="pt-2 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
                >
                  Kembali ke Langkah 1
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Citation Inspector Drawer for Live Corpus Cards */}
      <CitationInspectorDrawer
        citation={inspectedCitation}
        customCorpus={[]}
        onClose={() => setInspectedCitation(null)}
      />
    </div>
  );
}
