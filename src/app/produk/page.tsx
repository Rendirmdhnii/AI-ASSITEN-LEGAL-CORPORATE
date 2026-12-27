import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ClipboardCheck,
  Clock,
  FileSearch,
  GitCompareArrows,
  GraduationCap,
  HeartHandshake,
  MessageSquare,
  Mic,
  Newspaper,
  PenLine,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import {
  RevealSection,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/RevealSection";
import { TiltCard3D } from "@/components/motion/TiltCard3D";

const LIVE_PRODUCTS = [
  {
    group: "LexaNusa Riset",
    items: [
      {
        title: "Klinik Tanya Hukum Bahasa Awam",
        desc: "Tanya masalah hukum harian dengan bahasa sederhana atau profesional, lengkap langkah praktis dan sitasi pasal terverifikasi.",
        href: "/klinik",
        icon: MessageSquare,
      },
      {
        title: "Pusat Data Peraturan RI & Live JDIH",
        desc: "Pencarian pasal hukum positif Indonesia lengkap status keberlakuan (Berlaku / Diubah) dan tombol verifikasi live JDIH.",
        href: "/pusat-data",
        icon: BookOpen,
      },
      {
        title: "Pustaka Internal & Unggah PDF/SOP",
        desc: "Unggah buku, jurnal, atau SOP internal perusahaan agar otomatis menjadi rujukan saat memeriksa dan menyusun berkas.",
        href: "/workspace?nav=library",
        icon: ShieldCheck,
      },
    ],
  },
  {
    group: "LexaNusa Kerja",
    items: [
      {
        title: "Studio Draf Berstandar Firma Hukum",
        desc: "Instruksi langsung, pesan suara, atau formulir terstruktur 80+ jenis berkas dengan 3 gaya template (Klasik Hukum, Korporat Modern, Naskah Dinas) serta ekspor Word & PDF.",
        href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft",
        icon: PenLine,
      },
      {
        title: "Periksa Berkas & Perlindungan Data Pribadi",
        desc: "Pemeriksaan risiko, usulan revisi, 4 perspektif hukum, serta penyamaran otomatis NIK, NPWP, telepon, dan email sesuai UU PDP & PP 33/2026.",
        href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=review",
        icon: FileSearch,
      },
      {
        title: "Pembanding Universal Dokumen 1 vs 2",
        desc: "Bandingkan 2 versi kontrak, uji kesesuaian regulasi, analisis gugatan vs jawaban, atau cek konsistensi fakta & bukti.",
        href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=compare",
        icon: GitCompareArrows,
      },
      {
        title: "Rekam Rapat & Pesan Suara ke Memo (hingga 50 MB)",
        desc: "Rekam rapat secara langsung atau unggah rekaman hingga 50 MB menjadi Memo Internal, Risalah, Notulen, atau Draf Berkas.",
        href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=meeting",
        icon: Mic,
      },
      {
        title: "Mode Audit Hukum (LHA) & Mode LBH",
        desc: "Penyusunan LHA, Management Letter, Rencana Tindak Lanjut interaktif untuk auditor, serta formulir bahasa sederhana dan pendampingan pro bono untuk LBH.",
        href: "/workspace?inst=audit&mod=aud-hasil&tool=audit_lha",
        icon: ClipboardCheck,
      },
      {
        title: "Kelengkapan Berkas & Kalender Tenggat",
        desc: "Lacak kelengkapan dokumen wajib (memisahkan dokumen terbitan instansi resmi), pengingat izin/kontrak, dan ekspor kalender .ics.",
        href: "/workspace?nav=calendar",
        icon: Calendar,
      },
    ],
  },
];

const ROADMAP_ITEMS = [
  {
    title: "Akademi & Sertifikasi Kepatuhan",
    status: "Segera Hadir",
    desc: "Program pelatihan praktis kepatuhan UU PDP, legal drafting, dan tata kelola perusahaan bersama praktisi hukum.",
    icon: GraduationCap,
  },
  {
    title: "Direktori & Konsultasi Advokat Berlisensi",
    status: "Tahap Pengembangan",
    desc: "Jembatan eskalasi terverifikasi dari draf/analisis LexaNusa ke advokat berlisensi PERADI/organisasi advokat sesuai UU No. 18/2003.",
    icon: Users,
  },
  {
    title: "Ringkasan Pembaruan Regulasi Harian",
    status: "Segera Hadir",
    desc: "Pemantauan otomatis terbitnya UU, PP, Perpres, Permen, dan Perda baru dari portal JDIH resmi dengan ringkasan dampak bisnis.",
    icon: Newspaper,
  },
  {
    title: "Kolaborasi Tim & Sinkronisasi Cloud Instansi",
    status: "Tahap Pengembangan",
    desc: "Ruang kerja multi-pengguna dengan persetujuan berjenjang (approval workflow) dan opsi penyimpanan server khusus instansi.",
    icon: HeartHandshake,
  },
];

export default function ProdukPage() {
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
            <span className="text-white">Produk &amp; Ekosistem</span>
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#93C5FD]">
            Katalog Ekosistem LexaNusa
          </p>
          <h1 className="font-legal-serif text-3xl font-bold text-white">
            Seluruh Produk &amp; Peta Pengembangan
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#DBEAFE]">
            Semua fitur inti di bawah berstatus <strong className="text-white">Aktif</strong> dan
            dapat langsung dijalankan. Modul ekosistem mendatang ditandai secara
            transparan sebagai <strong className="text-white">Segera Hadir</strong> atau{" "}
            <strong className="text-white">Tahap Pengembangan</strong>.
          </p>
        </div>
      </section>

      <main className="flex-1 px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-6xl space-y-12">

          {LIVE_PRODUCTS.map((section) => (
            <section key={section.group} className="space-y-4">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[#0F172A]">
                  {section.group}
                </h2>
                <span className="inline-flex items-center gap-1 rounded bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-medium text-[#065F46]">
                  <Check className="h-3 w-3" strokeWidth={2} />
                  Aktif
                </span>
              </div>

              <StaggerGroup className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <StaggerItem key={item.title}>
                      <TiltCard3D maxTilt={3.5}>
                        <Link
                          href={item.href}
                          className="group flex h-full flex-col justify-between p-5"
                        >
                          <div>
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE] transition group-hover:bg-[#1D4ED8] group-hover:text-white">
                              <Icon className="h-4 w-4" strokeWidth={1.75} />
                            </div>
                            <h3 className="mt-4 text-sm font-semibold text-[#0B2545] group-hover:text-[#1D4ED8]">
                              {item.title}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                              {item.desc}
                            </p>
                          </div>
                          <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#1D4ED8]">
                            <span>Buka Fitur</span>
                            <ArrowRight
                              className="h-3.5 w-3.5 transition group-hover:translate-x-1"
                              strokeWidth={1.75}
                            />
                          </div>
                        </Link>
                      </TiltCard3D>
                    </StaggerItem>
                  );
                })}
              </StaggerGroup>
            </section>
          ))}

          {/* Honest Roadmap Section */}
          <RevealSection>
          <section id="roadmap" className="scroll-mt-20 space-y-4 border-t border-[#E5E5E3] pt-10">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#0F172A]">
                Peta Pengembangan Ekosistem
              </h2>
              <span className="inline-flex items-center gap-1 rounded bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#92400E]">
                <Clock className="h-3 w-3" strokeWidth={1.75} />
                Segera Hadir / Tahap Pengembangan
              </span>
            </div>
            <p className="max-w-2xl text-xs leading-relaxed text-[#475569]">
              Modul-modul berikut sedang dalam tahap pengembangan dan belum
              diluncurkan secara publik. Tidak ada data atau direktori simulasi
              yang ditampilkan sebelum siap secara resmi.
            </p>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {ROADMAP_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[#E5E5E3] bg-white p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] text-[#475569]">
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </div>
                      <span className="rounded bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#92400E]">
                        {item.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#475569]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
          </RevealSection>
        </div>
      </main>

      <PortalFooter />
    </div>
  );
}
