import {
  LEGAL_SPECIALTY_MAP,
  PRACTICE_GROUP_MAP,
  derivePracticeGroups,
  type LegalSpecialtyId,
  type PracticeGroupId,
} from "@/lib/legal-practice-taxonomy";

export type LawyerAvailabilityStatus = "online" | "sibuk" | "jadwal";

export type PricingPackageId =
  | "chat_30"
  | "chat_60"
  | "doc_review"
  | "corporate_retainer";

export interface LawyerPricingPackage {
  id: PricingPackageId;
  name: string;
  durationMinutes: number;
  priceIdr: number; // 0 for custom corporate retainer quote
  platformFeeIdr: number;
  description: string;
  includesSummaryPdf?: boolean;
  includesDocReview?: boolean;
  isCustomQuote?: boolean;
}

export interface FirmAdvocateMember {
  id: string;
  name: string;
  initials: string;
  role: "Managing Partner" | "Partner" | "Senior Associate" | "Associate";
  barAssociation: "PERADI" | "KAI" | "AAI" | "IKAPI";
  experienceYears: number;
  specialtyIds: LegalSpecialtyId[];
  status: LawyerAvailabilityStatus;
  responseSlaMinutes: number;
  education: string;
  pricingPackages: LawyerPricingPackage[];
}

export interface PartnerLawFirm {
  id: string;
  // Backward-compatible fields used by ConsultationRoom & sessions
  name: string; // Law Firm Display Name
  lawFirm: string; // Same as Law Firm Name
  firmType: string; // e.g. "Full-Service Law Firm"
  initials: string;
  avatarBg: string;
  avatarText: string;
  city: string;
  branches: string[];
  province: string;
  barAssociation: "PERADI" | "KAI" | "AAI" | "IKAPI";
  licenseStatus: "Terverifikasi Mitra";
  experienceYears: number;
  rating: number;
  completedSessions: number;
  responseSlaMinutes: number;
  status: LawyerAvailabilityStatus;
  languages: string[];
  // Official 3-Group / 20-Specialty Multi-Mapping
  practiceGroups: PracticeGroupId[];
  specialtyIds: LegalSpecialtyId[];
  primaryCategory: string;
  specialties: string[]; // Human-readable Indonesian labels for all specialtyIds
  education: string;
  bio: string;
  reviewHighlights: { client: string; quote: string }[];
  teamAdvocates: FirmAdvocateMember[];
  pricingPackages: LawyerPricingPackage[]; // Lowest starting tier across firm team
}

/**
 * Backward-compatible alias so existing components importing `PartnerLawyer`
 * continue to typecheck seamlessly.
 */
export type PartnerLawyer = PartnerLawFirm;

export function formatRupiahIdr(amount: number): string {
  if (!amount || amount <= 0) return "Penawaran Khusus";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildPackages(
  p30: number,
  p60: number,
  pDoc: number
): LawyerPricingPackage[] {
  return [
    {
      id: "chat_30",
      name: "Konsultasi Cepat (30 Menit)",
      durationMinutes: 30,
      priceIdr: p30,
      platformFeeIdr: 10_000,
      description:
        "Chat langsung, Pesan Suara, dan kirim gambar/foto bukti untuk jawaban hukum praktis.",
    },
    {
      id: "chat_60",
      name: "Konsultasi Mendalam (60 Menit)",
      durationMinutes: 60,
      priceIdr: p60,
      platformFeeIdr: 15_000,
      description:
        "Diskusi kasus menyeluruh beserta Ringkasan Nasihat Hukum Resmi siap unduh PDF/Word.",
      includesSummaryPdf: true,
    },
    {
      id: "doc_review",
      name: "Telaah 1 Dokumen + Diskusi (60 Menit)",
      durationMinutes: 60,
      priceIdr: pDoc,
      platformFeeIdr: 20_000,
      description:
        "Pemeriksaan pasal kritis kontrak, somasi, perjanjian, atau konsep akta disertai catatan risiko.",
      includesSummaryPdf: true,
      includesDocReview: true,
    },
    {
      id: "corporate_retainer",
      name: "Pendampingan Korporasi / Retainer",
      durationMinutes: 60,
      priceIdr: 0,
      platformFeeIdr: 0,
      description:
        "Skema pendampingan bulanan atau proyek khusus untuk perusahaan, direksi, dan instansi.",
      isCustomQuote: true,
    },
  ];
}

function createLawFirm(
  input: Omit<
    PartnerLawFirm,
    "lawFirm" | "practiceGroups" | "primaryCategory" | "specialties" | "pricingPackages"
  >
): PartnerLawFirm {
  const practiceGroups = derivePracticeGroups(input.specialtyIds);
  const specialties = input.specialtyIds.map(
    (sid) => LEGAL_SPECIALTY_MAP[sid].label
  );
  const primaryCategory =
    PRACTICE_GROUP_MAP[practiceGroups[0]]?.label ?? "Bisnis dan Keuangan";

  // Pick the most affordable starting package across the firm's advocates
  const lowestAdvocate = [...input.teamAdvocates].sort(
    (a, b) => a.pricingPackages[0].priceIdr - b.pricingPackages[0].priceIdr
  )[0];

  return {
    ...input,
    lawFirm: input.name,
    practiceGroups,
    primaryCategory,
    specialties,
    pricingPackages: lowestAdvocate.pricingPackages,
  };
}

export const PARTNER_LAW_FIRMS: PartnerLawFirm[] = [
  createLawFirm({
    id: "firm-nusantara-corporate",
    name: "Nusantara Corporate, Tech & Dispute Partners",
    firmType: "Full-Service Law Firm",
    initials: "NC",
    avatarBg: "bg-[#0B2545]",
    avatarText: "text-white",
    city: "Jakarta Pusat",
    branches: ["Jakarta Pusat", "Surabaya"],
    province: "DKI Jakarta",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 14,
    rating: 4.9,
    completedSessions: 342,
    responseSlaMinutes: 2,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    specialtyIds: [
      "korporasi",
      "pasar_modal",
      "perbankan_keuangan",
      "teknologi_siber",
      "kekayaan_intelektual",
      "internasional_arbitrase",
      "perdata",
    ],
    education: "Alumni FH UI, Leiden University & FH UNAIR",
    bio: "Kantor hukum lintas praktik yang mendampingi perusahaan nasional, startup teknologi, lembaga keuangan, dan transaksi lintas negara dari tahap perizinan, IPO, hingga arbitrase BANI/SIAC.",
    reviewHighlights: [
      {
        client: "Direktur Operasional PT Fintech Jakarta",
        quote:
          "Penjelasan kepatuhan UU PDP dan perjanjian pemegang saham sangat rapi dan langsung siap dipakai.",
      },
      {
        client: "Corporate Secretary Emiten Ritel",
        quote:
          "Tim cepat tanggap untuk telaah kontrak komersial serta korespondensi OJK.",
      },
    ],
    teamAdvocates: [
      {
        id: "adv-dewi-kartika",
        name: "Dewi Kartika Pramesti, S.H., LL.M.",
        initials: "DK",
        role: "Managing Partner",
        barAssociation: "PERADI",
        experienceYears: 14,
        specialtyIds: [
          "korporasi",
          "pasar_modal",
          "perbankan_keuangan",
          "internasional_arbitrase",
        ],
        status: "online",
        responseSlaMinutes: 3,
        education: "S.H. Universitas Indonesia · LL.M. Leiden University",
        pricingPackages: buildPackages(250_000, 450_000, 750_000),
      },
      {
        id: "adv-bagas-wibowo",
        name: "Bagas Adi Wibowo, S.H., M.H.",
        initials: "BW",
        role: "Senior Associate",
        barAssociation: "PERADI",
        experienceYears: 9,
        specialtyIds: ["teknologi_siber", "kekayaan_intelektual", "korporasi"],
        status: "online",
        responseSlaMinutes: 2,
        education: "S.H., M.H. Universitas Airlangga",
        pricingPackages: buildPackages(150_000, 280_000, 490_000),
      },
      {
        id: "adv-nadia-putri",
        name: "Nadia Larasati Putri, S.H.",
        initials: "NP",
        role: "Associate",
        barAssociation: "PERADI",
        experienceYears: 5,
        specialtyIds: ["perdata", "korporasi", "kekayaan_intelektual"],
        status: "online",
        responseSlaMinutes: 2,
        education: "S.H. Universitas Gadjah Mada",
        pricingPackages: buildPackages(120_000, 220_000, 380_000),
      },
    ],
  }),

  createLawFirm({
    id: "firm-pratama-wijaya",
    name: "Pratama, Wijaya & Rekan",
    firmType: "Litigasi & Komersial",
    initials: "PW",
    avatarBg: "bg-[#1D4ED8]",
    avatarText: "text-white",
    city: "Surabaya",
    branches: ["Surabaya", "Malang"],
    province: "Jawa Timur",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 12,
    rating: 4.9,
    completedSessions: 289,
    responseSlaMinutes: 2,
    status: "online",
    languages: ["Indonesia", "Jawa", "Inggris"],
    specialtyIds: [
      "pidana",
      "perdata",
      "keluarga",
      "pertanahan_properti",
      "kepailitan_pkpu",
      "ketenagakerjaan",
      "tata_usaha_negara",
    ],
    education: "Alumni FH UNAIR & FH Universitas Brawijaya",
    bio: "Kantor advokat berbasis Jawa Timur yang menangani perkara litigasi pidana, gugatan perdata, waris & keluarga, sengketa pertanahan, PHI, PTUN, hingga PKPU di Pengadilan Niaga Surabaya.",
    reviewHighlights: [
      {
        client: "Pemilik Usaha Distribusi Surabaya",
        quote:
          "Strategi somasi hingga mediasi wanprestasi sangat terukur dan mudah dipahami.",
      },
    ],
    teamAdvocates: [
      {
        id: "adv-hendra-pratama",
        name: "Hendra Wijaya Pratama, S.H., M.H.",
        initials: "HP",
        role: "Managing Partner",
        barAssociation: "PERADI",
        experienceYears: 12,
        specialtyIds: ["pidana", "perdata", "kepailitan_pkpu", "tata_usaha_negara"],
        status: "online",
        responseSlaMinutes: 3,
        education: "S.H., M.H. Universitas Airlangga",
        pricingPackages: buildPackages(175_000, 320_000, 550_000),
      },
      {
        id: "adv-rina-kusuma",
        name: "Rina Kusuma Dewi, S.H., M.Kn.",
        initials: "RK",
        role: "Partner",
        barAssociation: "PERADI",
        experienceYears: 10,
        specialtyIds: ["pertanahan_properti", "keluarga", "perdata"],
        status: "online",
        responseSlaMinutes: 2,
        education: "S.H., M.Kn. Universitas Brawijaya",
        pricingPackages: buildPackages(125_000, 230_000, 420_000),
      },
      {
        id: "adv-farhan-hakim",
        name: "Farhan Hakim, S.H.",
        initials: "FH",
        role: "Senior Associate",
        barAssociation: "KAI",
        experienceYears: 6,
        specialtyIds: ["ketenagakerjaan", "pidana", "perdata"],
        status: "online",
        responseSlaMinutes: 2,
        education: "S.H. Universitas Airlangga",
        pricingPackages: buildPackages(85_000, 160_000, 300_000),
      },
    ],
  }),

  createLawFirm({
    id: "firm-surya-mahendra",
    name: "Surya, Mahendra & Associates",
    firmType: "Energi, Pajak & Maritim",
    initials: "SM",
    avatarBg: "bg-[#0F766E]",
    avatarText: "text-white",
    city: "Jakarta Selatan",
    branches: ["Jakarta Selatan", "Balikpapan"],
    province: "DKI Jakarta",
    barAssociation: "AAI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 15,
    rating: 4.8,
    completedSessions: 214,
    responseSlaMinutes: 4,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    specialtyIds: [
      "pajak",
      "persaingan_usaha",
      "sda_energi",
      "lingkungan_hidup",
      "maritim_penerbangan",
      "internasional_arbitrase",
      "korporasi",
    ],
    education: "Alumni FH UI, FH Unpad & University of Melbourne",
    bio: "Spesialis sektor industri strategis: pertambangan, migas, ketenagalistrikan, kepatuhan AMDAL/lingkungan, sengketa Pengadilan Pajak, perkara kartel KPPU, dan pelayaran/kargo internasional.",
    reviewHighlights: [
      {
        client: "Legal Manager Perusahaan Logistik & Tambang",
        quote:
          "Penguasaan regulasi ESDM, pajak, dan kontrak charter kapal sangat mendalam.",
      },
    ],
    teamAdvocates: [
      {
        id: "adv-surya-mahendra",
        name: "Surya Mahendra Putra, S.H., LL.M.",
        initials: "SP",
        role: "Managing Partner",
        barAssociation: "AAI",
        experienceYears: 15,
        specialtyIds: [
          "sda_energi",
          "lingkungan_hidup",
          "internasional_arbitrase",
          "korporasi",
        ],
        status: "online",
        responseSlaMinutes: 4,
        education: "S.H. Universitas Padjadjaran · LL.M. Melbourne Law School",
        pricingPackages: buildPackages(225_000, 420_000, 720_000),
      },
      {
        id: "adv-doni-setiawan",
        name: "Doni Setiawan, S.H., M.H., BKP",
        initials: "DS",
        role: "Partner",
        barAssociation: "PERADI",
        experienceYears: 11,
        specialtyIds: ["pajak", "persaingan_usaha", "korporasi"],
        status: "online",
        responseSlaMinutes: 3,
        education: "S.H., M.H. Universitas Indonesia",
        pricingPackages: buildPackages(180_000, 340_000, 580_000),
      },
      {
        id: "adv-tiara-anggraini",
        name: "Tiara Anggraini, S.H., M.H.",
        initials: "TA",
        role: "Senior Associate",
        barAssociation: "AAI",
        experienceYears: 7,
        specialtyIds: ["maritim_penerbangan", "lingkungan_hidup", "sda_energi"],
        status: "sibuk",
        responseSlaMinutes: 5,
        education: "S.H., M.H. Universitas Diponegoro",
        pricingPackages: buildPackages(140_000, 260_000, 460_000),
      },
    ],
  }),

  createLawFirm({
    id: "firm-dharma-keadilan",
    name: "Dharma Keadilan & Constitutional Counsel",
    firmType: "Hukum Publik & Advokasi",
    initials: "DK",
    avatarBg: "bg-[#3730A3]",
    avatarText: "text-white",
    city: "Jakarta Pusat",
    branches: ["Jakarta Pusat", "Yogyakarta"],
    province: "DKI Jakarta",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 13,
    rating: 4.9,
    completedSessions: 198,
    responseSlaMinutes: 3,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    specialtyIds: [
      "konstitusi",
      "tata_usaha_negara",
      "pidana",
      "perdata",
      "kesehatan",
      "lingkungan_hidup",
      "ketenagakerjaan",
    ],
    education: "Alumni FH UGM & FH Universitas Indonesia",
    bio: "Tim advokat dan peneliti hukum tata negara yang berfokus pada uji materi di Mahkamah Konstitusi, gugatan SK pejabat di PTUN, advokasi kesehatan & lingkungan, serta pembelaan pidana/perdata.",
    reviewHighlights: [
      {
        client: "Perwakilan Asosiasi Profesi Yogyakarta",
        quote:
          "Analisis legal standing dan struktur permohonan PTUN serta MK sangat sistematis.",
      },
    ],
    teamAdvocates: [
      {
        id: "adv-wisnu-wardhana",
        name: "Dr. Wisnu Wardhana, S.H., M.H.",
        initials: "WW",
        role: "Managing Partner",
        barAssociation: "PERADI",
        experienceYears: 13,
        specialtyIds: ["konstitusi", "tata_usaha_negara", "lingkungan_hidup"],
        status: "online",
        responseSlaMinutes: 4,
        education: "S.H., M.H., Dr. Universitas Gadjah Mada",
        pricingPackages: buildPackages(200_000, 380_000, 650_000),
      },
      {
        id: "adv-laras-widyastuti",
        name: "Laras Widyastuti, S.H., M.H.Kes.",
        initials: "LW",
        role: "Partner",
        barAssociation: "PERADI",
        experienceYears: 9,
        specialtyIds: ["kesehatan", "perdata", "pidana"],
        status: "online",
        responseSlaMinutes: 3,
        education: "S.H. UGM · M.H.Kes. Universitas Indonesia",
        pricingPackages: buildPackages(135_000, 250_000, 440_000),
      },
      {
        id: "adv-ilham-nugroho",
        name: "Ilham Nugroho, S.H.",
        initials: "IN",
        role: "Associate",
        barAssociation: "PERADI",
        experienceYears: 5,
        specialtyIds: ["ketenagakerjaan", "tata_usaha_negara", "perdata"],
        status: "online",
        responseSlaMinutes: 2,
        education: "S.H. Universitas Gadjah Mada",
        pricingPackages: buildPackages(90_000, 170_000, 310_000),
      },
    ],
  }),

  createLawFirm({
    id: "firm-rahmawati-santoso",
    name: "Rahmawati, Santoso & Partners",
    firmType: "Keluarga, Properti & UMKM",
    initials: "RS",
    avatarBg: "bg-[#0369A1]",
    avatarText: "text-white",
    city: "Malang",
    branches: ["Malang", "Sidoarjo", "Denpasar"],
    province: "Jawa Timur",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 11,
    rating: 4.9,
    completedSessions: 316,
    responseSlaMinutes: 2,
    status: "online",
    languages: ["Indonesia", "Jawa", "Inggris"],
    specialtyIds: [
      "keluarga",
      "pertanahan_properti",
      "perdata",
      "korporasi",
      "ketenagakerjaan",
      "kekayaan_intelektual",
      "kesehatan",
    ],
    education: "Alumni FH Universitas Brawijaya & FH Universitas Udayana",
    bio: "Kantor hukum ramah keluarga dan pelaku UMKM dengan bahasa sederhana yang menangani perceraian, waris, sertifikat tanah/sewa properti, pendirian badan usaha, pendaftaran merek, dan sengketa medis.",
    reviewHighlights: [
      {
        client: "Pengusaha Kuliner Malang",
        quote:
          "Tarif terjangkau, komunikatif, dan membantu pendaftaran merek serta perjanjian kemitraan.",
      },
    ],
    teamAdvocates: [
      {
        id: "adv-siti-rahmawati",
        name: "Siti Rahmawati, S.H., M.H.",
        initials: "SR",
        role: "Managing Partner",
        barAssociation: "PERADI",
        experienceYears: 11,
        specialtyIds: ["keluarga", "pertanahan_properti", "perdata"],
        status: "online",
        responseSlaMinutes: 2,
        education: "S.H., M.H. Universitas Brawijaya",
        pricingPackages: buildPackages(95_000, 180_000, 340_000),
      },
      {
        id: "adv-arif-santoso",
        name: "Arif Budiman Santoso, S.H., M.H.",
        initials: "AS",
        role: "Partner",
        barAssociation: "PERADI",
        experienceYears: 9,
        specialtyIds: ["korporasi", "ketenagakerjaan", "kekayaan_intelektual"],
        status: "online",
        responseSlaMinutes: 2,
        education: "S.H., M.H. Universitas Udayana",
        pricingPackages: buildPackages(85_000, 165_000, 320_000),
      },
      {
        id: "adv-putu-mahardika",
        name: "Putu Mahardika, S.H.",
        initials: "PM",
        role: "Associate",
        barAssociation: "KAI",
        experienceYears: 5,
        specialtyIds: ["kesehatan", "pertanahan_properti", "keluarga"],
        status: "online",
        responseSlaMinutes: 3,
        education: "S.H. Universitas Udayana",
        pricingPackages: buildPackages(75_000, 145_000, 280_000),
      },
    ],
  }),

  createLawFirm({
    id: "firm-utomo-restructuring",
    name: "Utomo Restructuring, Banking & Capital Markets",
    firmType: "Keuangan & Restrukturisasi",
    initials: "UR",
    avatarBg: "bg-[#1E3A8A]",
    avatarText: "text-white",
    city: "Jakarta Barat",
    branches: ["Jakarta Barat", "Medan"],
    province: "DKI Jakarta",
    barAssociation: "IKAPI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 16,
    rating: 4.8,
    completedSessions: 245,
    responseSlaMinutes: 3,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    specialtyIds: [
      "kepailitan_pkpu",
      "perbankan_keuangan",
      "pasar_modal",
      "pajak",
      "persaingan_usaha",
      "internasional_arbitrase",
      "maritim_penerbangan",
    ],
    education: "Alumni FH UI, FH USU & NUS Singapore",
    bio: "Kantor advokat & kurator terdaftar yang berfokus pada restrukturisasi utang/PKPU, sindikasi kredit perbankan, aksi korporasi pasar modal, sengketa pajak korporasi, serta arbitrase komersial.",
    reviewHighlights: [
      {
        client: "Head of Legal Bank Swasta Nasional",
        quote:
          "Sangat menguasai verifikasi tagihan PKPU dan eksekusi jaminan hak tanggungan.",
      },
    ],
    teamAdvocates: [
      {
        id: "adv-budi-utomo",
        name: "Budi Utomo Santosa, S.H., M.H., CLI",
        initials: "BU",
        role: "Managing Partner",
        barAssociation: "IKAPI",
        experienceYears: 16,
        specialtyIds: [
          "kepailitan_pkpu",
          "perbankan_keuangan",
          "internasional_arbitrase",
        ],
        status: "online",
        responseSlaMinutes: 3,
        education: "S.H., M.H. Universitas Indonesia",
        pricingPackages: buildPackages(240_000, 440_000, 760_000),
      },
      {
        id: "adv-melissa-tan",
        name: "Melissa Tanuwijaya, S.H., LL.M.",
        initials: "MT",
        role: "Partner",
        barAssociation: "PERADI",
        experienceYears: 11,
        specialtyIds: ["pasar_modal", "pajak", "persaingan_usaha"],
        status: "online",
        responseSlaMinutes: 3,
        education: "S.H. USU · LL.M. National University of Singapore",
        pricingPackages: buildPackages(190_000, 350_000, 610_000),
      },
      {
        id: "adv-reza-fahlevi",
        name: "Reza Fahlevi Siregar, S.H., M.H.",
        initials: "RF",
        role: "Senior Associate",
        barAssociation: "PERADI",
        experienceYears: 8,
        specialtyIds: ["maritim_penerbangan", "kepailitan_pkpu", "perbankan_keuangan"],
        status: "sibuk",
        responseSlaMinutes: 5,
        education: "S.H., M.H. Universitas Sumatera Utara",
        pricingPackages: buildPackages(145_000, 270_000, 480_000),
      },
    ],
  }),

  createLawFirm({
    id: "firm-medika-siber",
    name: "Medika, Siber & Industri Legal Counsel",
    firmType: "Industri, Kesehatan & Teknologi",
    initials: "MS",
    avatarBg: "bg-[#047857]",
    avatarText: "text-white",
    city: "Bandung",
    branches: ["Bandung", "Semarang"],
    province: "Jawa Barat",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 10,
    rating: 4.9,
    completedSessions: 176,
    responseSlaMinutes: 2,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    specialtyIds: [
      "kesehatan",
      "teknologi_siber",
      "kekayaan_intelektual",
      "ketenagakerjaan",
      "perdata",
      "pidana",
      "korporasi",
    ],
    education: "Alumni FH Unpad & FH Universitas Diponegoro",
    bio: "Pendamping hukum rumah sakit, klinik, tenaga medis, perusahaan manufaktur, dan bisnis digital dalam sengketa medis, pelindungan data pribadi (UU PDP), UU ITE, HKI, serta ketenagakerjaan.",
    reviewHighlights: [
      {
        client: "Manajemen Rumah Sakit Swasta Bandung",
        quote:
          "Respons cepat untuk audit informed consent dan mitigasi sengketa medis.",
      },
    ],
    teamAdvocates: [
      {
        id: "adv-dr-hendra-kes",
        name: "dr. Yoga Pratama, S.H., M.H.Kes.",
        initials: "YP",
        role: "Managing Partner",
        barAssociation: "PERADI",
        experienceYears: 10,
        specialtyIds: ["kesehatan", "perdata", "pidana"],
        status: "online",
        responseSlaMinutes: 2,
        education: "S.H., M.H.Kes. Universitas Padjadjaran",
        pricingPackages: buildPackages(150_000, 280_000, 490_000),
      },
      {
        id: "adv-clara-wijaya",
        name: "Clara Wijaya, S.H., M.H.",
        initials: "CW",
        role: "Partner",
        barAssociation: "PERADI",
        experienceYears: 8,
        specialtyIds: [
          "teknologi_siber",
          "kekayaan_intelektual",
          "korporasi",
          "ketenagakerjaan",
        ],
        status: "online",
        responseSlaMinutes: 2,
        education: "S.H., M.H. Universitas Diponegoro",
        pricingPackages: buildPackages(115_000, 215_000, 390_000),
      },
    ],
  }),

  createLawFirm({
    id: "firm-bintang-timur",
    name: "Bintang Timur Maritime, Resources & Dispute Firm",
    firmType: "Kawasan Timur & Lintas Sektor",
    initials: "BT",
    avatarBg: "bg-[#B45309]",
    avatarText: "text-white",
    city: "Makassar",
    branches: ["Makassar", "Surabaya"],
    province: "Sulawesi Selatan",
    barAssociation: "KAI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 12,
    rating: 4.8,
    completedSessions: 162,
    responseSlaMinutes: 3,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    specialtyIds: [
      "maritim_penerbangan",
      "sda_energi",
      "lingkungan_hidup",
      "pertanahan_properti",
      "perdata",
      "tata_usaha_negara",
      "konstitusi",
      "korporasi",
    ],
    education: "Alumni FH Universitas Hasanuddin & FH UNAIR",
    bio: "Kantor hukum kawasan Indonesia Timur yang melayani industri pelayaran, kepelabuhanan, pertambangan nikel/mineral, perizinan lingkungan, pembebasan lahan, sengketa PTUN, serta uji materi konstitusi.",
    reviewHighlights: [
      {
        client: "Direktur Perusahaan Pelayaran Makassar",
        quote:
          "Sangat membantu dalam klaim kargo, kontrak sewa kapal, dan perizinan wilayah pesisir.",
      },
    ],
    teamAdvocates: [
      {
        id: "adv-andi-mappanyukki",
        name: "Andi Fajar Mappanyukki, S.H., M.H.",
        initials: "AF",
        role: "Managing Partner",
        barAssociation: "KAI",
        experienceYears: 12,
        specialtyIds: [
          "maritim_penerbangan",
          "sda_energi",
          "lingkungan_hidup",
          "korporasi",
        ],
        status: "online",
        responseSlaMinutes: 3,
        education: "S.H., M.H. Universitas Hasanuddin",
        pricingPackages: buildPackages(160_000, 300_000, 520_000),
      },
      {
        id: "adv-nurul-hidayah",
        name: "Nurul Hidayah, S.H., M.H.",
        initials: "NH",
        role: "Partner",
        barAssociation: "PERADI",
        experienceYears: 9,
        specialtyIds: [
          "pertanahan_properti",
          "tata_usaha_negara",
          "konstitusi",
          "perdata",
        ],
        status: "online",
        responseSlaMinutes: 3,
        education: "S.H., M.H. Universitas Hasanuddin",
        pricingPackages: buildPackages(110_000, 210_000, 380_000),
      },
    ],
  }),
];

/** Backward-compatible export alias */
export const PARTNER_LAWYERS: PartnerLawFirm[] = PARTNER_LAW_FIRMS;
