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

export interface PartnerLawyer {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  avatarText: string;
  lawFirm: string;
  city: string;
  province: string;
  barAssociation: "PERADI" | "KAI" | "AAI" | "IKAPI";
  licenseStatus: "Terverifikasi Mitra";
  experienceYears: number;
  rating: number;
  completedSessions: number;
  responseSlaMinutes: number;
  status: LawyerAvailabilityStatus;
  languages: string[];
  primaryCategory: string;
  specialties: string[];
  education: string;
  bio: string;
  reviewHighlights: { client: string; quote: string }[];
  pricingPackages: LawyerPricingPackage[];
}

export const CONSULTATION_CATEGORIES = [
  "Semua",
  "Tersedia Sekarang (Online)",
  "Korporasi & Kontrak",
  "Perdata & Pidana",
  "Ketenagakerjaan",
  "Pertanahan & Properti",
  "PKPU & Kepailitan",
  "Bisnis Digital & PDP",
  "Pemerintahan & TUN",
] as const;

export function formatRupiahIdr(amount: number): string {
  if (!amount || amount <= 0) return "Penawaran Khusus";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function buildPackages(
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

export const PARTNER_LAWYERS: PartnerLawyer[] = [
  {
    id: "adv-ratna-wijaya",
    name: "Ratna Kusuma Wijaya, S.H., M.H.",
    initials: "RW",
    avatarBg: "#EFF6FF",
    avatarText: "#1D4ED8",
    lawFirm: "Wijaya & Partners Corporate Counsel",
    city: "Jakarta Selatan",
    province: "DKI Jakarta",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 14,
    rating: 4.9,
    completedSessions: 342,
    responseSlaMinutes: 2,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    primaryCategory: "Korporasi & Kontrak",
    specialties: [
      "Korporasi & M&A",
      "Kontrak Komersial",
      "Tata Kelola PT & RUPS",
      "Investasi & Joint Venture",
    ],
    education: "S2 Hukum Bisnis, Universitas Indonesia",
    bio: "Berpengalaman 14 tahun mendampingi direksi, perusahaan terbuka, dan grup bisnis dalam penyusunan kontrak strategis, akuisisi saham, serta kepatuhan UU Perseroan Terbatas.",
    reviewHighlights: [
      {
        client: "Direktur Operasional — Perusahaan Teknologi",
        quote: "Penjelasan sangat sistematis dan langsung memberikan rumusan pasal alternatif yang siap pakai.",
      },
      {
        client: "Pemilik Usaha — Distribusi Nasional",
        quote: "Respons cepat kurang dari 2 menit dan hasil telaah kontrak bagi hasil sangat tajam.",
      },
    ],
    pricingPackages: buildPackages(150_000, 290_000, 650_000),
  },
  {
    id: "adv-hendra-pratama",
    name: "Hendra Adi Pratama, S.H., M.H.",
    initials: "HP",
    avatarBg: "#EEF2FF",
    avatarText: "#4338CA",
    lawFirm: "Pratama & Rekan Litigasi",
    city: "Surabaya",
    province: "Jawa Timur",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 12,
    rating: 4.9,
    completedSessions: 289,
    responseSlaMinutes: 3,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    primaryCategory: "Perdata & Pidana",
    specialties: [
      "Sengketa Wanprestasi & PMH",
      "Somasi & Penagihan Korporasi",
      "Pidana Korporasi & KUHP Baru",
      "Banding & Kasasi",
    ],
    education: "S2 Ilmu Hukum, Universitas Airlangga",
    bio: "Advokat litigasi perdata dan pidana bisnis dengan rekam jejak penanganan sengketa kontrak komersial, eksepsi, praperadilan, serta negosiasi perdamaian di luar pengadilan.",
    reviewHighlights: [
      {
        client: "Manajer Keuangan — Manufaktur",
        quote: "Strategi somasi dan pemetaan bukti sangat jelas sehingga piutang berhasil diselesaikan damai.",
      },
    ],
    pricingPackages: buildPackages(125_000, 240_000, 500_000),
  },
  {
    id: "adv-dewi-anggoro",
    name: "Dewi Kartika Anggoro, S.H., LL.M.",
    initials: "DA",
    avatarBg: "#ECFDF5",
    avatarText: "#047857",
    lawFirm: "Nusantara Digital & Privacy Law",
    city: "Jakarta Pusat",
    province: "DKI Jakarta",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 10,
    rating: 5.0,
    completedSessions: 215,
    responseSlaMinutes: 2,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    primaryCategory: "Bisnis Digital & PDP",
    specialties: [
      "UU PDP No. 27/2022 & PP 33/2026",
      "Kepatuhan Data & Insiden Siber",
      "HKI, Merek & Hak Cipta",
      "Kontrak SaaS & Vendor IT",
    ],
    education: "LL.M. Technology & Privacy Law, Leiden University",
    bio: "Spesialis hukum teknologi, pelindungan data pribadi, dan kekayaan intelektual. Membantu perusahaan menyiapkan kepatuhan penuh PP No. 33/2026 serta penanganan kebocoran data 3x24 jam.",
    reviewHighlights: [
      {
        client: "Head of Legal — Fintech",
        quote: "Sangat menguasai UU PDP dan langsung memberi daftar langkah praktis untuk tim IT dan legal.",
      },
    ],
    pricingPackages: buildPackages(160_000, 310_000, 700_000),
  },
  {
    id: "adv-bambang-suryo",
    name: "Bambang Suryo Utomo, S.H., M.H.",
    initials: "BS",
    avatarBg: "#FFF1F2",
    avatarText: "#BE123C",
    lawFirm: "Utomo Kurator & Insolvency Practice",
    city: "Jakarta Barat",
    province: "DKI Jakarta",
    barAssociation: "IKAPI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 16,
    rating: 4.9,
    completedSessions: 178,
    responseSlaMinutes: 4,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    primaryCategory: "PKPU & Kepailitan",
    specialties: [
      "Kepailitan & PKPU (UU 37/2004)",
      "Restrukturisasi Utang & Homologasi",
      "Pencocokan Piutang Kreditur",
      "Pemberesan Boedel & Lelang",
    ],
    education: "S2 Hukum Ekonomi, Universitas Gadjah Mada",
    bio: "Advokat sekaligus Kurator & Pengurus terdaftar yang fokus pada restrukturisasi utang korporasi, pendampingan kreditur dalam rapat verifikasi piutang, dan strategi proposal perdamaian PKPU.",
    reviewHighlights: [
      {
        client: "VP Credit Recovery — Bank Nasional",
        quote: "Analisis kuorum voting dan posisi kreditur separatis sangat akurat sesuai UU 37/2004.",
      },
    ],
    pricingPackages: buildPackages(175_000, 350_000, 750_000),
  },
  {
    id: "adv-siti-rahmawati",
    name: "Siti Rahmawati, S.H., M.Kn.",
    initials: "SR",
    avatarBg: "#FFFBEB",
    avatarText: "#B45309",
    lawFirm: "Rahmawati Agraria & Properti Counsel",
    city: "Malang",
    province: "Jawa Timur",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 11,
    rating: 4.9,
    completedSessions: 264,
    responseSlaMinutes: 3,
    status: "online",
    languages: ["Indonesia"],
    primaryCategory: "Pertanahan & Properti",
    specialties: [
      "Sengketa Tanah & Sertipikat BPN",
      "Telaah PPJB, AJB & Hak Tanggungan",
      "Hukum Waris & Pembagian Harta",
      "Perizinan Properti & PBG/SLF",
    ],
    education: "Magister Kenotariatan (M.Kn.), Universitas Brawijaya",
    bio: "Konsultan hukum agraria, properti, dan kewarisan yang membantu klien memverifikasi keamanan transaksi tanah, PPJB/AJB, pembebanan Hak Tanggungan, hingga penyelesaian sengketa kepemilikan.",
    reviewHighlights: [
      {
        client: "Pembeli Properti — Malang",
        quote: "Membantu mengecek klausul PPJB dan risiko pajak BPHTB sebelum saya menandatangani akta.",
      },
    ],
    pricingPackages: buildPackages(95_000, 185_000, 400_000),
  },
  {
    id: "adv-arif-budiman",
    name: "Arif Budiman Santoso, S.H., M.H.",
    initials: "AB",
    avatarBg: "#F0FDFA",
    avatarText: "#0F766E",
    lawFirm: "Santoso Industrial Relations & HR Law",
    city: "Bandung",
    province: "Jawa Barat",
    barAssociation: "AAI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 13,
    rating: 4.8,
    completedSessions: 310,
    responseSlaMinutes: 3,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    primaryCategory: "Ketenagakerjaan",
    specialties: [
      "PKWT, PKWTT & Alih Daya (PP 35/2021)",
      "Penyelesaian PHK & Pesangon",
      "Peraturan Perusahaan & PKB",
      "Perselisihan Hubungan Industrial (PHI)",
    ],
    education: "S2 Hukum Ketenagakerjaan, Universitas Padjadjaran",
    bio: "Spesialis hukum ketenagakerjaan bagi tim HRD perusahaan maupun pekerja. Menangani penyusunan PKWT/PP, perhitungan pesangon dan uang kompensasi, mediasi Disnaker, serta gugatan PHI.",
    reviewHighlights: [
      {
        client: "HR Manager — Industri Garmen",
        quote: "Sangat membantu menyusun mekanisme PHK yang patuh PP 35/2021 tanpa menimbulkan sengketa.",
      },
    ],
    pricingPackages: buildPackages(85_000, 165_000, 350_000),
  },
  {
    id: "adv-putu-mahendra",
    name: "I Putu Mahendra Putra, S.H., M.H.",
    initials: "PM",
    avatarBg: "#F0F9FF",
    avatarText: "#0369A1",
    lawFirm: "Mahendra Hospitality & Investment Law",
    city: "Denpasar",
    province: "Bali",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 9,
    rating: 4.9,
    completedSessions: 196,
    responseSlaMinutes: 3,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    primaryCategory: "Korporasi & Kontrak",
    specialties: [
      "PMA & Perizinan OSS RBA",
      "Sewa Lahan & Vila Komersial",
      "Kontrak Pariwisata & Kemitraan",
      "Pajak Usaha & Kepatuhan Daerah",
    ],
    education: "S2 Ilmu Hukum, Universitas Udayana",
    bio: "Mendampingi pelaku usaha pariwisata, properti komersial, dan penanaman modal asing (PMA) dalam perizinan OSS RBA, sewa jangka panjang, serta struktur kontrak kemitraan.",
    reviewHighlights: [
      {
        client: "Pemilik Vila — Badung",
        quote: "Komunikasi ramah, dwibahasa, dan sangat teliti memeriksa kontrak sewa jangka panjang.",
      },
    ],
    pricingPackages: buildPackages(110_000, 210_000, 450_000),
  },
  {
    id: "adv-nurul-hidayah",
    name: "Dr. Nurul Hidayah, S.H., M.H.",
    initials: "NH",
    avatarBg: "#F0FDFA",
    avatarText: "#0F766E",
    lawFirm: "Hidayah Public Law & Administrative Practice",
    city: "Semarang",
    province: "Jawa Tengah",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 15,
    rating: 4.9,
    completedSessions: 148,
    responseSlaMinutes: 5,
    status: "sibuk",
    languages: ["Indonesia"],
    primaryCategory: "Pemerintahan & TUN",
    specialties: [
      "Sengketa Tata Usaha Negara (PTUN)",
      "Pengadaan Barang & Jasa (PBJ)",
      "Evaluasi Raperda & Naskah Akademik",
      "Hukum Administrasi & AUPB (UU 30/2014)",
    ],
    education: "Doktor Ilmu Hukum, Universitas Diponegoro",
    bio: "Praktisi dan akademisi hukum administrasi negara yang berpengalaman mendampingi instansi daerah, BUMN/BUMD, dan badan usaha dalam sengketa KTUN, kontrak PBJ, dan harmonisasi regulasi.",
    reviewHighlights: [
      {
        client: "Kepala Bagian Hukum — Pemerintah Daerah",
        quote: "Kajian AUPB dan risiko gugatan PTUN disampaikan sangat runtut serta mudah diterapkan.",
      },
    ],
    pricingPackages: buildPackages(140_000, 275_000, 550_000),
  },
  {
    id: "adv-rizky-harahap",
    name: "Rizky Parlindungan Harahap, S.H., M.H.",
    initials: "RH",
    avatarBg: "#EFF6FF",
    avatarText: "#1D4ED8",
    lawFirm: "Harahap Audit & Tax Dispute Counsel",
    city: "Medan",
    province: "Sumatera Utara",
    barAssociation: "KAI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 11,
    rating: 4.8,
    completedSessions: 162,
    responseSlaMinutes: 4,
    status: "online",
    languages: ["Indonesia", "Inggris"],
    primaryCategory: "Korporasi & Kontrak",
    specialties: [
      "Audit Hukum (Legal Due Diligence)",
      "Kepatuhan Perpajakan & Sengketa Pajak",
      "Kontrak Perkebunan & Logistik",
      "Mitigasi Risiko Korporasi",
    ],
    education: "S2 Hukum Bisnis, Universitas Sumatera Utara",
    bio: "Fokus pada pemeriksaan kepatuhan hukum (LDD), mitigasi temuan audit perusahaan, serta penyelesaian keberatan dan banding perpajakan bagi pelaku usaha perkebunan dan logistik.",
    reviewHighlights: [
      {
        client: "Komisaris — Perusahaan Logistik",
        quote: "Berhasil memetakan seluruh celah perizinan dan pajak sebelum transaksi akuisisi dilakukan.",
      },
    ],
    pricingPackages: buildPackages(100_000, 195_000, 425_000),
  },
  {
    id: "adv-andi-mappanyukki",
    name: "Andi Fajar Mappanyukki, S.H., M.H.",
    initials: "AM",
    avatarBg: "#ECFDF5",
    avatarText: "#047857",
    lawFirm: "Mappanyukki Advocacy & Civil Rights",
    city: "Makassar",
    province: "Sulawesi Selatan",
    barAssociation: "PERADI",
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: 8,
    rating: 4.9,
    completedSessions: 224,
    responseSlaMinutes: 3,
    status: "jadwal",
    languages: ["Indonesia"],
    primaryCategory: "Perdata & Pidana",
    specialties: [
      "Mediasi & Penyelesaian Utang Piutang",
      "Perlindungan Konsumen & UMKM",
      "Pendampingan Warga & Hak Pekerja",
      "Gugatan Sederhana Pengadilan Negeri",
    ],
    education: "S2 Ilmu Hukum, Universitas Hasanuddin",
    bio: "Advokat yang komunikatif dengan pendekatan bahasa sederhana dan solutif bagi UMKM, individu, dan pekerja dalam sengketa utang piutang, gugatan sederhana, dan mediasi kekeluargaan.",
    reviewHighlights: [
      {
        client: "Pelaku UMKM — Makassar",
        quote: "Penjelasannya sangat membumi, tarif terjangkau, dan langsung dibantu susun surat somasi.",
      },
    ],
    pricingPackages: buildPackages(75_000, 150_000, 300_000),
  },
];

export function getPartnerLawyerById(id: string): PartnerLawyer | undefined {
  return PARTNER_LAWYERS.find((l) => l.id === id);
}
