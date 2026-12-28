export type PracticeGroupId =
  | "perorangan_keluarga"
  | "bisnis_keuangan"
  | "bidang_khusus";

export type LegalSpecialtyId =
  // Group 1: Perorangan dan Keluarga (4)
  | "pidana"
  | "perdata"
  | "keluarga"
  | "pertanahan_properti"
  // Group 2: Bisnis dan Keuangan (6)
  | "korporasi"
  | "perbankan_keuangan"
  | "pasar_modal"
  | "kepailitan_pkpu"
  | "pajak"
  | "persaingan_usaha"
  // Group 3: Bidang Khusus (10)
  | "ketenagakerjaan"
  | "kekayaan_intelektual"
  | "teknologi_siber"
  | "lingkungan_hidup"
  | "sda_energi"
  | "kesehatan"
  | "tata_usaha_negara"
  | "konstitusi"
  | "internasional_arbitrase"
  | "maritim_penerbangan";

export interface PracticeGroupDef {
  id: PracticeGroupId;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  activeTabClass: string;
  pillActiveClass: string;
  dotClass: string;
}

export interface LegalSpecialtyDef {
  id: LegalSpecialtyId;
  groupId: PracticeGroupId;
  label: string;
  description: string;
  keywords: string[];
}

export const PRACTICE_GROUPS: PracticeGroupDef[] = [
  {
    id: "perorangan_keluarga",
    label: "Perorangan dan Keluarga",
    shortLabel: "Perorangan & Keluarga",
    description:
      "Pendampingan hukum pribadi, sengketa perdata/pidana, keluarga, waris, serta pertanahan dan properti.",
    badgeClass: "border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]",
    activeTabClass: "bg-[#0369A1] text-white",
    pillActiveClass: "border-[#0369A1] bg-[#0369A1] text-white",
    dotClass: "bg-[#0284C7]",
  },
  {
    id: "bisnis_keuangan",
    label: "Bisnis dan Keuangan",
    shortLabel: "Bisnis & Keuangan",
    description:
      "Korporasi, perbankan, pasar modal, restrukturisasi utang/PKPU, perpajakan, dan persaingan usaha.",
    badgeClass: "border-[#C7D2FE] bg-[#EEF2FF] text-[#3730A3]",
    activeTabClass: "bg-[#1E3A8A] text-white",
    pillActiveClass: "border-[#1E3A8A] bg-[#1E3A8A] text-white",
    dotClass: "bg-[#3730A3]",
  },
  {
    id: "bidang_khusus",
    label: "Bidang Khusus",
    shortLabel: "Bidang Khusus",
    description:
      "Ketenagakerjaan, HKI, teknologi/siber, lingkungan, energi, kesehatan, PTUN, MK, arbitrase, dan maritim.",
    badgeClass: "border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]",
    activeTabClass: "bg-[#0F766E] text-white",
    pillActiveClass: "border-[#0F766E] bg-[#0F766E] text-white",
    dotClass: "bg-[#0D9488]",
  },
];

export const LEGAL_SPECIALTIES: LegalSpecialtyDef[] = [
  // Group 1: Perorangan dan Keluarga (4)
  {
    id: "pidana",
    groupId: "perorangan_keluarga",
    label: "Pidana",
    description:
      "Mendampingi tersangka, terdakwa, atau korban tindak pidana.",
    keywords: ["polisi", "laporan", "penipuan", "penggelapan", "kuhp", "tersangka", "korban"],
  },
  {
    id: "perdata",
    groupId: "perorangan_keluarga",
    label: "Perdata",
    description:
      "Menangani sengketa antarindividu atau badan, seperti wanprestasi dan perbuatan melawan hukum.",
    keywords: ["wanprestasi", "pmh", "gugatan", "somasi", "utang", "ganti rugi", "kontrak"],
  },
  {
    id: "keluarga",
    groupId: "perorangan_keluarga",
    label: "Keluarga",
    description:
      "Perceraian, hak asuh anak, harta bersama, dan waris.",
    keywords: ["cerai", "perceraian", "gono-gini", "hak asuh", "waris", "hibah", "pernikahan"],
  },
  {
    id: "pertanahan_properti",
    groupId: "perorangan_keluarga",
    label: "Pertanahan dan Properti",
    description:
      "Sengketa tanah, sertifikat, dan jual beli atau sewa properti.",
    keywords: ["tanah", "shm", "hgb", "sertifikat", "bpn", "rumah", "sewa", "ajb", "apartemen"],
  },

  // Group 2: Bisnis dan Keuangan (6)
  {
    id: "korporasi",
    groupId: "bisnis_keuangan",
    label: "Korporasi",
    description:
      "Pendirian perusahaan, merger, akuisisi, dan kontrak bisnis.",
    keywords: ["pt", "cv", "rups", "saham", "merger", "akuisisi", "m&a", "perjanjian", "bisnis"],
  },
  {
    id: "perbankan_keuangan",
    groupId: "bisnis_keuangan",
    label: "Perbankan dan Keuangan",
    description:
      "Pembiayaan, kredit, dan kepatuhan lembaga keuangan.",
    keywords: ["bank", "kredit", "fidusia", "hak tanggungan", "pinjaman", "pembiayaan", "lelang"],
  },
  {
    id: "pasar_modal",
    groupId: "bisnis_keuangan",
    label: "Pasar Modal",
    description:
      "IPO, obligasi, dan urusan dengan OJK atau bursa.",
    keywords: ["ipo", "ojk", "bei", "bursa", "obligasi", "emiten", "sekuritas", "saham publik"],
  },
  {
    id: "kepailitan_pkpu",
    groupId: "bisnis_keuangan",
    label: "Kepailitan dan PKPU",
    description:
      "Utang-piutang perusahaan yang gagal bayar.",
    keywords: ["pailit", "pkpu", "kurator", "pengurus", "kreditur", "boedel", "restrukturisasi", "gagal bayar"],
  },
  {
    id: "pajak",
    groupId: "bisnis_keuangan",
    label: "Pajak",
    description:
      "Perencanaan dan sengketa pajak, termasuk di Pengadilan Pajak.",
    keywords: ["pajak", "djp", "ppn", "pph", "keberatan", "banding pajak", "tax"],
  },
  {
    id: "persaingan_usaha",
    groupId: "bisnis_keuangan",
    label: "Persaingan Usaha",
    description:
      "Perkara monopoli dan kartel di KPPU.",
    keywords: ["kppu", "monopoli", "kartel", "tender", "persaingan tidak sehat", "merger filing"],
  },

  // Group 3: Bidang Khusus (10)
  {
    id: "ketenagakerjaan",
    groupId: "bidang_khusus",
    label: "Ketenagakerjaan",
    description:
      "PHK, kontrak kerja, dan perselisihan hubungan industrial.",
    keywords: ["phk", "pesangon", "pkwt", "pkwtt", "phi", "buruh", "karyawan", "hrd", "gaji"],
  },
  {
    id: "kekayaan_intelektual",
    groupId: "bidang_khusus",
    label: "Kekayaan Intelektual",
    description:
      "Merek, paten, hak cipta, dan desain industri.",
    keywords: ["hki", "merek", "paten", "hak cipta", "desain industri", "djki", "plagiarisme", "lisensi"],
  },
  {
    id: "teknologi_siber",
    groupId: "bidang_khusus",
    label: "Teknologi dan Siber",
    description:
      "Data pribadi, UU ITE, fintech, dan e-commerce.",
    keywords: ["pdp", "data pribadi", "uu ite", "fintech", "e-commerce", "startup", "siber", "kebocoran data"],
  },
  {
    id: "lingkungan_hidup",
    groupId: "bidang_khusus",
    label: "Lingkungan Hidup",
    description:
      "Pencemaran, perizinan, dan sengketa lingkungan.",
    keywords: ["amdal", "limbah", "pencemaran", "lingkungan", "klhk", "izin lingkungan"],
  },
  {
    id: "sda_energi",
    groupId: "bidang_khusus",
    label: "Sumber Daya Alam dan Energi",
    description:
      "Pertambangan, minyak, gas, dan listrik.",
    keywords: ["tambang", "iup", "migas", "minyak", "gas", "listrik", "energi", "esdm", "pln"],
  },
  {
    id: "kesehatan",
    groupId: "bidang_khusus",
    label: "Kesehatan",
    description:
      "Sengketa medis antara pasien, dokter, dan rumah sakit.",
    keywords: ["medis", "malpraktik", "dokter", "rumah sakit", "pasien", "farmasi", "bpom"],
  },
  {
    id: "tata_usaha_negara",
    groupId: "bidang_khusus",
    label: "Tata Usaha Negara",
    description:
      "Menggugat keputusan pejabat atau instansi pemerintah di PTUN.",
    keywords: ["ptun", "sk pejabat", "izin", "pemerintah", "administrasi negara", "ktun"],
  },
  {
    id: "konstitusi",
    groupId: "bidang_khusus",
    label: "Konstitusi",
    description:
      "Uji materi undang-undang dan sengketa pemilu di Mahkamah Konstitusi.",
    keywords: ["mk", "mahkamah konstitusi", "uji materi", "judicial review", "pemilu", "pilkada"],
  },
  {
    id: "internasional_arbitrase",
    groupId: "bidang_khusus",
    label: "Internasional dan Arbitrase",
    description:
      "Transaksi lintas negara dan penyelesaian sengketa di luar pengadilan.",
    keywords: ["bani", "siac", "arbitrase", "lintas negara", "ekspor impor", "kontrak internasional"],
  },
  {
    id: "maritim_penerbangan",
    groupId: "bidang_khusus",
    label: "Maritim dan Penerbangan",
    description:
      "Pelayaran, kargo, dan angkutan udara.",
    keywords: ["kapal", "pelayaran", "kargo", "pelabuhan", "penerbangan", "maskapai", "logistik laut"],
  },
];

export const PRACTICE_GROUP_MAP: Record<PracticeGroupId, PracticeGroupDef> =
  Object.fromEntries(PRACTICE_GROUPS.map((g) => [g.id, g])) as Record<
    PracticeGroupId,
    PracticeGroupDef
  >;

export const LEGAL_SPECIALTY_MAP: Record<LegalSpecialtyId, LegalSpecialtyDef> =
  Object.fromEntries(LEGAL_SPECIALTIES.map((s) => [s.id, s])) as Record<
    LegalSpecialtyId,
    LegalSpecialtyDef
  >;

export function getSpecialtiesByGroup(
  groupId: PracticeGroupId
): LegalSpecialtyDef[] {
  return LEGAL_SPECIALTIES.filter((s) => s.groupId === groupId);
}

export function getSpecialtyLabel(id: LegalSpecialtyId): string {
  return LEGAL_SPECIALTY_MAP[id]?.label ?? id;
}

export function derivePracticeGroups(
  specialtyIds: LegalSpecialtyId[]
): PracticeGroupId[] {
  const seen = new Set<PracticeGroupId>();
  const ordered: PracticeGroupId[] = [];
  for (const g of PRACTICE_GROUPS) {
    if (
      specialtyIds.some((sid) => LEGAL_SPECIALTY_MAP[sid]?.groupId === g.id)
    ) {
      if (!seen.has(g.id)) {
        seen.add(g.id);
        ordered.push(g.id);
      }
    }
  }
  return ordered;
}
