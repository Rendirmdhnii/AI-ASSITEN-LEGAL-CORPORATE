import type { UxMode } from "@/lib/ux-mode";

export interface PlainTermEntry {
  legalTerm: string;
  plainLabel: string;
  shortExplain: string;
}

export const PLAIN_LEGAL_GLOSSARY: PlainTermEntry[] = [
  {
    legalTerm: "Komparisi",
    plainLabel: "Data Para Pihak",
    shortExplain: "Identitas lengkap orang atau perusahaan yang menandatangani surat.",
  },
  {
    legalTerm: "Premis / Konsiderans",
    plainLabel: "Latar Belakang",
    shortExplain: "Alasan mengapa perjanjian atau keputusan tersebut dibuat.",
  },
  {
    legalTerm: "Posita",
    plainLabel: "Cerita Kejadian",
    shortExplain: "Urutan fakta dan alasan hukum dalam gugatan di pengadilan.",
  },
  {
    legalTerm: "Petitum",
    plainLabel: "Yang Diminta",
    shortExplain: "Daftar tuntutan konkret yang diminta agar diputus oleh hakim.",
  },
  {
    legalTerm: "Wanprestasi",
    plainLabel: "Ingkar Janji / Keterlambatan Kewajiban",
    shortExplain: "Salah satu pihak tidak memenuhi kewajiban yang sudah disepakati.",
  },
  {
    legalTerm: "Force Majeure",
    plainLabel: "Kejadian Tak Terduga (Bencana/Darurat)",
    shortExplain: "Keadaan di luar kendali (bencana alam, perang, kebijakan darurat) yang menghambat pelaksanaan kontrak.",
  },
  {
    legalTerm: "Legal Standing",
    plainLabel: "Hak Sah untuk Bertindak",
    shortExplain: "Kedudukan hukum seseorang/perusahaan untuk menandatangani atau mengajukan gugatan.",
  },
  {
    legalTerm: "Somasi",
    plainLabel: "Surat Teguran Resmi",
    shortExplain: "Peringatan tertulis resmi sebelum membawa masalah ke pengadilan.",
  },
  {
    legalTerm: "LDD / Due Diligence",
    plainLabel: "Pemeriksaan Menyeluruh Perusahaan",
    shortExplain: "Pengecekan seluruh akta, izin, kontrak, aset, dan perkara perusahaan sebelum transaksi.",
  },
  {
    legalTerm: "Akta Perdamaian / Dading",
    plainLabel: "Kesepakatan Damai Resmi",
    shortExplain: "Perjanjian tertulis yang mengakhiri sengketa secara damai dan mengikat.",
  },
];

export function formatLabelForUxMode(
  proLabel: string,
  simpleLabel: string,
  mode: UxMode
): string {
  return mode === "simpel" ? simpleLabel : proLabel;
}
