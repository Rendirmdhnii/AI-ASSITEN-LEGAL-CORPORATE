import React from "react";
import Link from "next/link";
import { ArrowRight, Cookie, FileText, Scale, ShieldCheck } from "lucide-react";
import { LegalDocPageLayout } from "@/components/LegalDocPageLayout";

const LEGAL_DOCS = [
  {
    title: "Syarat & Ketentuan Penggunaan",
    desc: "Aturan penggunaan platform LexaNusa, hak kekayaan intelektual, dan batasan layanan.",
    href: "/syarat-ketentuan",
    icon: FileText,
    tile: "bg-[#EFF6FF] text-[#1D4ED8]",
  },
  {
    title: "Kebijakan Privasi & Pelindungan Data Pribadi",
    desc: "Penjelasan tata kelola data pribadi sesuai UU No. 27/2022 dan UU PDP No. 27/2022.",
    href: "/privasi",
    icon: ShieldCheck,
    tile: "bg-[#ECFDF5] text-[#047857]",
  },
  {
    title: "Sangkalan Hukum (Disclaimer)",
    desc: "Penegasan posisi LexaNusa sebagai alat bantu kerja hukum dengan tinjauan akhir oleh pengguna.",
    href: "/disclaimer",
    icon: Scale,
    tile: "bg-[#FFFBEB] text-[#B45309]",
  },
  {
    title: "Kebijakan Penyimpanan Lokal & Cookie",
    desc: "Informasi transparan mengenai penyimpanan preferensi kerja pada perangkat Anda.",
    href: "/kebijakan-cookie",
    icon: Cookie,
    tile: "bg-[#EEF2FF] text-[#4338CA]",
  },
];

export default function LegalHubPage() {
  return (
    <LegalDocPageLayout
      breadcrumb="Pusat Dokumen Legal"
      eyebrow="PT Digital Nusantara — LexaNusa"
      title="Pusat Dokumen Legal & Kepatuhan"
      subtitle="Seluruh dokumen tata kelola layanan, pelindungan data pribadi, dan batasan profesional LexaNusa disusun secara terbuka sesuai hukum positif Republik Indonesia."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {LEGAL_DOCS.map((doc) => {
          const Icon = doc.icon;
          return (
            <Link
              key={doc.href}
              href={doc.href}
              className="group flex flex-col justify-between rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-5 transition hover:border-[#1D4ED8] hover:bg-white"
            >
              <div className="space-y-2.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${doc.tile}`}
                >
                  <Icon className="h-4.5 w-4.5" strokeWidth={1.8} />
                </div>
                <h2 className="text-sm font-semibold text-[#0B2545] group-hover:text-[#1D4ED8]">
                  {doc.title}
                </h2>
                <p className="text-xs leading-relaxed text-[#475569]">
                  {doc.desc}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8]">
                Baca Dokumen
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" strokeWidth={1.75} />
              </div>
            </Link>
          );
        })}
      </div>
    </LegalDocPageLayout>
  );
}
