import type {
  CaseBundlePreset,
  CatalogDocumentItem,
  DocumentHandlingMode,
  InstitutionType,
  LegalDivision,
} from "@/types/legal";

export interface InstitutionProfile {
  id: InstitutionType;
  label: string;
  shortLabel: string;
  description: string;
  defaultDivision: LegalDivision;
  reviewFocusSummary: string;
}

export const INSTITUTION_PROFILES: InstitutionProfile[] = [
  {
    id: "perusahaan",
    label: "Perusahaan (Divisi Legal)",
    shortLabel: "Perusahaan",
    description:
      "Legalitas PT, tata kelola RUPS, kontrak komersial, ketenagakerjaan, HKI, dan kepatuhan.",
    defaultDivision: "Legal Corporate",
    reviewFocusSummary:
      "KUHPerdata, UU PT, UU Cipta Kerja, UU PDP, UU ITE, dan OSS RBA (PP 5/2021).",
  },
  {
    id: "lawfirm",
    label: "Kantor Hukum (Law Firm)",
    shortLabel: "Kantor Hukum",
    description:
      "Administrasi klien, non-litigasi (LO/LDD), litigasi perdata, litigasi pidana, dan upaya hukum.",
    defaultDivision: "Legal Litigasi",
    reviewFocusSummary:
      "Syarat formil & materiil gugatan/eksepsi/memori (HIR/RBg, KUHAP, UU Advokat, potensi obscuur libel/error in persona).",
  },
  {
    id: "lbh",
    label: "Lembaga Bantuan Hukum (LBH)",
    shortLabel: "LBH",
    description:
      "Penerimaan perkara pro bono, pendampingan, mediasi non-litigasi, policy brief, dan amicus curiae.",
    defaultDivision: "Legal Litigasi",
    reviewFocusSummary:
      "UU Bantuan Hukum No. 16/2011, hak konstitusional & pembuktian pro bono, serta argumentasi HAM/kebijakan publik.",
  },
  {
    id: "audit",
    label: "Audit & Audit Hukum",
    shortLabel: "Audit Hukum",
    description:
      "Perencanaan audit (DRL), kertas kerja, pemeriksaan objek hukum, LHA, dan Management Letter.",
    defaultDivision: "Legal Operation",
    reviewFocusSummary:
      "Kelengkapan legalitas, identifikasi red flags / material adverse findings, kepatuhan korporasi, dan rekomendasi Management Letter.",
  },
  {
    id: "pemerintahan",
    label: "Lembaga Pemerintahan",
    shortLabel: "Pemerintahan",
    description:
      "Pembentukan peraturan (NA/Raperda/Permen), SK/SE/Nota Dinas, pengadaan, perkara PTUN, dan JDIH.",
    defaultDivision: "Chief Legal Counsel",
    reviewFocusSummary:
      "Teknik penyusunan peraturan (UU 12/2011 jo. UU 13/2022), kewenangan & AUPB (UU 30/2014), UU PTUN, dan tata naskah dinas.",
  },
];

export function getInstitutionProfile(id: InstitutionType): InstitutionProfile {
  return (
    INSTITUTION_PROFILES.find((p) => p.id === id) ?? INSTITUTION_PROFILES[0]
  );
}

const MANAGE_ONLY_IDS = new Set<string>([
  "corp-akta-pendirian",
  "corp-kemenkum-ad",
  "corp-nib-oss",
  "corp-npwp-pkkpr",
  "corp-persetujuan-lingkungan",
  "corp-pbg-slf",
  "corp-aset-tanah-bpkb",
  "corp-hki-merek-paten-cipta",
  "lbh-verifikasi-sktm",
  "gov-lembaran-negara",
  "gov-berita-negara",
]);

type RawCatalogItem = Omit<CatalogDocumentItem, "mode"> & {
  mode?: DocumentHandlingMode;
};

const RAW_DOCUMENT_CATALOG: RawCatalogItem[] = [
  // =========================================================================
  // A. PERUSAHAAN (DIVISI LEGAL) — 6 Kategori
  // =========================================================================
  // 1. Legalitas & Perizinan
  {
    id: "corp-akta-pendirian",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Akta Pendirian & Perubahan (Draf/Review)",
    shortDesc: "Draf ketentuan pokok akta pendirian atau perubahan anggaran dasar PT.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Judul Akta/Draf Perubahan, Komparisi Penghadap, Maksud & Tujuan (KBLI), Struktur Modal & Saham, Susunan Direksi & Dewan Komisaris, Ketentuan RUPS, dan Penutup sesuai UU PT No. 40/2007.",
  },
  {
    id: "corp-kemenkum-ad",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Checklist Pengesahan Kemenkum & Anggaran Dasar",
    shortDesc: "Daftar periksa pengesahan badan hukum dan penyesuaian AD PT.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Identitas Perseroan, Tabel Verifikasi Persyaratan SABH Kemenkum, Status Pengesahan/Pemberitahuan, Catatan Kekurangan, dan Tindak Lanjut Notaris.",
  },
  {
    id: "corp-nib-oss",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Draf Permohonan & Checklist NIB (OSS) & Izin Usaha",
    shortDesc: "Kelengkapan NIB, Sertifikat Standar, dan klasifikasi risiko KBLI (PP 5/2021).",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Identitas Pelaku Usaha, Daftar KBLI & Tingkat Risiko (Rendah/Menengah/Tinggi), Persyaratan Dasar (KKPR, Lingkungan, PBG), Pernyataan Mandiri K3L, dan Matriks Pemenuhan OSS RBA.",
  },
  {
    id: "corp-npwp-pkkpr",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Surat Permohonan NPWP Badan & PKKPR",
    shortDesc: "Permohonan kesesuaian kegiatan pemanfaatan ruang & registrasi pajak badan.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Kop Perusahaan, Tujuan Instansi, Identitas Badan Usaha, Koordinat/Lokasi Usaha, Daftar Lampiran Teknis, dan Penutup.",
  },
  {
    id: "corp-persetujuan-lingkungan",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Dokumen Komitmen Persetujuan Lingkungan (SPPL/UKL-UPL)",
    shortDesc: "Pernyataan kesanggupan pengelolaan dan pemantauan lingkungan hidup.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Identitas Penanggung Jawab Usaha, Lokasi & Skala Kegiatan, Dampak Lingkungan yang Ditimbulkan, Komitmen Pengelolaan & Pemantauan, dan Pernyataan Tanda Tangan.",
  },
  {
    id: "corp-pbg-slf",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Checklist & Permohonan PBG / SLF",
    shortDesc: "Persetujuan Bangunan Gedung dan Sertifikat Laik Fungsi fasilitas usaha.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Data Pemohon & Bangunan, Kelengkapan Dokumen Teknis Arsitektur/Struktur/MEP, Checklist Kelaikan Fungsi, dan Surat Permohonan Resmi.",
  },

  // 2. Tata Kelola (Corporate Governance)
  {
    id: "corp-risalah-rups",
    institution: "perusahaan",
    category: "Tata Kelola (Corporate Governance)",
    name: "Risalah & Keputusan RUPS",
    shortDesc: "Risalah resmi RUPS Tahunan atau RUPS Luar Biasa lengkap dengan kuorum.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Judul Risalah RUPS, Waktu & Tempat, Kehadiran & Perhitungan Kuorum (UU PT), Mata Acara Rapat, Jalannya Pembahasan, Keputusan Rapat (Menyetujui/Menetapkan), dan Tanda Tangan Pimpinan Rapat.",
  },
  {
    id: "corp-keputusan-sirkuler",
    institution: "perusahaan",
    category: "Tata Kelola (Corporate Governance)",
    name: "Keputusan Sirkuler Pemegang Saham",
    shortDesc: "Keputusan mengikat di luar RUPS (Pasal 91 UU PT) ditandatangani seluruh pemegang saham.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Judul Keputusan Sirkuler Pengganti RUPS (Pasal 91 UU PT), Identitas Seluruh Pemegang Saham & Jumlah Saham, Konsiderans, Diktum Keputusan, Kuasa Pernyataan Notaris, dan Blok Tanda Tangan Seluruh Pemegang Saham.",
  },
  {
    id: "corp-keputusan-direksi-komisaris",
    institution: "perusahaan",
    category: "Tata Kelola (Corporate Governance)",
    name: "Keputusan Direksi / Dewan Komisaris",
    shortDesc: "Surat Keputusan Direksi atau Persetujuan Tertulis Dewan Komisaris.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Kop PT, Nomor SK, Menimbang, Mengingat (Anggaran Dasar & UU PT), Memutuskan / Menetapkan (Pasal/Diktum), Tanggal Berlaku, dan Tanda Tangan Direksi/Komisaris.",
  },
  {
    id: "corp-dps",
    institution: "perusahaan",
    category: "Tata Kelola (Corporate Governance)",
    name: "Daftar Pemegang Saham (DPS)",
    shortDesc: "Buku Daftar Pemegang Saham resmi sesuai Pasal 50 UU PT.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Identitas Perseroan, Struktur Modal (Dasar/Ditempatkan/Disetor), Tabel Pemegang Saham (Nama, Alamat, Jumlah Saham, Nilai Nominal, Persentase, Tanggal Perolehan, Catatan Gadai/Fidusia), dan Pengesahan Direksi.",
  },
  {
    id: "corp-surat-kuasa-direksi",
    institution: "perusahaan",
    category: "Tata Kelola (Corporate Governance)",
    name: "Surat Kuasa Direksi",
    shortDesc: "Pemberian kuasa tertulis dari Direksi untuk tindakan hukum atau operasional tertentu.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Judul Surat Kuasa, Identitas Pemberi Kuasa (Direksi berdasarkan AD), Identitas Penerima Kuasa, Ruang Lingkup Kuasa Khusus, Hak Substitusi (ada/tidak), Masa Berlaku, dan Tanda Tangan Bermeterai.",
  },

  // 3. Kontrak Komersial
  {
    id: "corp-mou",
    institution: "perusahaan",
    category: "Kontrak Komersial",
    name: "Nota Kesepahaman (MoU)",
    shortDesc: "Kesepahaman awal kerja sama strategis sebelum perjanjian definitif.",
    formSchemaType: "contract",
    structureGuide:
      "Judul & Nomor MoU, Komparisi Para Pihak, Premis, Pasal Maksud & Tujuan, Ruang Lingkup, Sifat Mengikat/Tidak Mengikat, Kerahasiaan, Jangka Waktu, Korespondensi, dan Blok Tanda Tangan.",
  },
  {
    id: "corp-pks",
    institution: "perusahaan",
    category: "Kontrak Komersial",
    name: "Perjanjian Kerja Sama (PKS)",
    shortDesc: "Perjanjian kemitraan bisnis, distribusi, atau bagi hasil antar badan usaha.",
    formSchemaType: "contract",
    structureGuide:
      "Judul & Nomor PKS, Komparisi, Premis, Pasal Definisi, Ruang Lingkup, Hak & Kewajiban, Nilai & Skema Pembayaran, Jangka Waktu, Kerahasiaan & UU PDP, HKI, Liability Cap, Force Majeure, Pengakhiran (Pasal 1266 KUHPerdata seimbang), Penyelesaian Sengketa, dan Tanda Tangan.",
  },
  {
    id: "corp-jual-beli",
    institution: "perusahaan",
    category: "Kontrak Komersial",
    name: "Perjanjian Jual Beli",
    shortDesc: "Perjanjian jual beli barang, aset, atau komoditas korporasi.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi Penjual & Pembeli, Objek & Spesifikasi Barang, Harga & Pajak, Syarat Penyerahan & Peralihan Risiko, Jaminan Cacat Tersembunyi, Wanprestasi, Force Majeure, Penyelesaian Sengketa, dan Tanda Tangan.",
  },
  {
    id: "corp-sewa",
    institution: "perusahaan",
    category: "Kontrak Komersial",
    name: "Perjanjian Sewa",
    shortDesc: "Perjanjian sewa menyewa ruang kantor, gudang, atau peralatan operasional.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Objek Sewa, Jangka Waktu & Opsi Perpanjangan, Uang Sewa & Deposit, Pemeliharaan & Utilitas, Larangan Sub-sewa, Pengakhiran & Pengosongan, dan Tanda Tangan.",
  },
  {
    id: "corp-vendor-msa",
    institution: "perusahaan",
    category: "Kontrak Komersial",
    name: "Perjanjian Pengadaan / Vendor (MSA)",
    shortDesc: "Perjanjian induk pengadaan jasa/IT dengan SLA, HKI, UU PDP, dan batas ganti rugi.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Ruang Lingkup & SLA, Biaya & Termin, HKI Hasil Pekerjaan, Pelindungan Data Pribadi (UU PDP), Batasan Tanggung Jawab, Pemutusan (30 hari + cure period), Force Majeure, Sengketa, dan Tanda Tangan.",
  },
  {
    id: "corp-nda",
    institution: "perusahaan",
    category: "Kontrak Komersial",
    name: "Perjanjian Kerahasiaan (NDA)",
    shortDesc: "Mutual atau One-Way NDA dengan pengecualian baku dan durasi proporsional.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Definisi Informasi Rahasia & Pengecualian Baku, Kewajiban Perlindungan & Pengungkapan yang Diwajibkan Hukum, Data Pribadi, Pengembalian/Pemusnahan, Jangka Waktu, Ganti Rugi Proporsional, Sengketa, dan Tanda Tangan.",
  },
  {
    id: "corp-adendum",
    institution: "perusahaan",
    category: "Kontrak Komersial",
    name: "Adendum Perjanjian",
    shortDesc: "Perubahan, penambahan, atau perpanjangan klausul atas perjanjian induk.",
    formSchemaType: "contract",
    structureGuide:
      "Judul Adendum ke-..., Komparisi, Premis Merujuk Perjanjian Induk (Nomor & Tanggal), Pasal Perubahan Klausul (Semula vs Menjadi), Keberlakuan Ketentuan Lain, Tanggal Efektif, dan Tanda Tangan.",
  },

  // 4. Ketenagakerjaan
  {
    id: "corp-pkwt",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "Perjanjian Kerja Waktu Tertentu (PKWT)",
    shortDesc: "Kontrak kerja waktu tertentu sesuai UU Cipta Kerja & PP No. 35/2021 (termasuk uang kompensasi).",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi Pengusaha & Pekerja, Jabatan & Lokasi Kerja, Jangka Waktu (maks 5 tahun), Upah & Tunjangan, Waktu Kerja & Cuti, Kerahasiaan, Uang Kompensasi Berakhirnya PKWT (PP 35/2021), Pengakhiran, dan Tanda Tangan.",
  },
  {
    id: "corp-pkwtt",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "Perjanjian Kerja Waktu Tidak Tertentu (PKWTT)",
    shortDesc: "Kontrak kerja karyawan tetap lengkap dengan masa percobaan maksimal 3 bulan.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Jabatan & Uraian Tugas, Masa Percobaan (maks 3 bulan), Upah & BPJS, Tata Tertib & Kerahasiaan, Benturan Kepentingan, Pengakhiran sesuai UU Ketenagakerjaan/Cipta Kerja, dan Tanda Tangan.",
  },
  {
    id: "corp-pp-pkb",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "Peraturan Perusahaan (PP) / PKB",
    shortDesc: "Draf pokok Peraturan Perusahaan atau Perjanjian Kerja Bersama.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "BAB I Ketentuan Umum, BAB II Hubungan Kerja, BAB III Hari & Waktu Kerja, BAB IV Pengupahan & Kesejahteraan, BAB V Tata Tertib & Sanksi Disiplin, BAB VI Penyelesaian Keluh Kesah & PHK, dan Penutup.",
  },
  {
    id: "corp-sp",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "Surat Peringatan (SP 1 / SP 2 / SP 3)",
    shortDesc: "Surat peringatan pelanggaran disiplin karyawan dengan masa berlaku 6 bulan.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Perusahaan, Nomor Surat, Identitas Karyawan, Uraian Pelanggaran & Rujukan Pasal PP/PKB, Status SP (1/2/3), Masa Berlaku (6 bulan), Konsekuensi Pengulangan, dan Tanda Tangan HR/Atasan serta Tanda Terima.",
  },
  {
    id: "corp-phk-pb",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "Dokumen & Perjanjian Bersama (PB) PHK",
    shortDesc: "Pemberitahuan PHK 14 hari kerja dan Perjanjian Bersama hak pesangon sesuai PP 35/2021.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi Pengusaha & Pekerja, Alasan & Tanggal Efektif PHK, Rincian Perhitungan Pesangon/UPMK/UPH (PP 35/2021), Jadwal Pembayaran, Pernyataan Pelepasan Tuntutan (Acquit et de Charge), Pendaftaran ke PHI, dan Tanda Tangan.",
  },

  // 5. Aset & Kekayaan Intelektual
  {
    id: "corp-aset-tanah-bpkb",
    institution: "perusahaan",
    category: "Aset & Kekayaan Intelektual",
    name: "Berita Acara Verifikasi Sertifikat Tanah & BPKB",
    shortDesc: "Laporan verifikasi kepemilikan, beban hak tanggungan/fidusia, dan status aset perusahaan.",
    formSchemaType: "audit",
    structureGuide:
      "Identitas Aset (SHM/HGB/BPKB), Nama Pemegang Hak, Pemeriksaan BPN/Samsat, Status Beban Jaminan/Sengketa, Kesimpulan Keabsahan, dan Rekomendasi Pengamanan Aset.",
  },
  {
    id: "corp-hki-merek-paten-cipta",
    institution: "perusahaan",
    category: "Aset & Kekayaan Intelektual",
    name: "Perjanjian Lisensi / Pengalihan Merek, Paten & Hak Cipta",
    shortDesc: "Pengalihan atau lisensi HKI dan kelengkapan pendaftaran DJKI.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Objek HKI (Nomor Permohonan/Sertifikat & Kelas), Ruang Lingkup Lisensi/Pengalihan, Royalti, Jaminan Orisinalitas, Pencatatan di DJKI, Pengakhiran, dan Tanda Tangan.",
  },

  // 6. Kepatuhan & Sengketa
  {
    id: "corp-pendapat-hukum-internal",
    institution: "perusahaan",
    category: "Kepatuhan & Sengketa",
    name: "Pendapat Hukum Internal (Internal Legal Opinion)",
    shortDesc: "Analisis hukum internal bagi Direksi atas rencana transaksi atau kebijakan bisnis.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Header Memo, Latar Belakang & Fakta, Rumusan Isu Hukum, Dasar Hukum Positif RI, Analisis Risiko, Kesimpulan & Rekomendasi Direksi, dan Disclaimer.",
  },
  {
    id: "corp-compliance-report",
    institution: "perusahaan",
    category: "Kepatuhan & Sengketa",
    name: "Laporan Kepatuhan (Compliance Report)",
    shortDesc: "Laporan berkala status kepatuhan regulasi, perizinan, dan UU PDP perusahaan.",
    formSchemaType: "audit",
    structureGuide:
      "Ringkasan Eksekutif, Periode Pelaporan, Matriks Status Kepatuhan per Regulasi, Temuan Gap & Risiko, Rencana Perbaikan (Remediation Plan), dan Tanda Tangan Compliance Officer.",
  },
  {
    id: "corp-sop-legal",
    institution: "perusahaan",
    category: "Kepatuhan & Sengketa",
    name: "Kebijakan Internal / SOP Legal",
    shortDesc: "Standard Operating Procedure peninjauan kontrak, pelindungan data, atau anti-suap.",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Header Dokumen SOP (Nomor, Versi, Tanggal Berlaku), Tujuan & Ruang Lingkup, Definisi, Dasar Hukum, Prosedur & Alur Persetujuan, Tanggung Jawab, Sanksi Pelanggaran, dan Pengesahan.",
  },
  {
    id: "corp-somasi",
    institution: "perusahaan",
    category: "Kepatuhan & Sengketa",
    name: "Somasi / Teguran Hukum",
    shortDesc: "Surat peringatan resmi (ingebrekestelling) atas wanprestasi mitra atau debitur.",
    formSchemaType: "litigation",
    structureGuide:
      "Kop Perusahaan, Nomor & Perihal Somasi I/II/Terakhir, Pihak Dituju, Uraian Perjanjian & Fakta Wanprestasi (Pasal 1243 KUHPerdata), Tuntutan Pemenuhan & Tenggat Waktu (mis. 7 hari kalender), Peringatan Upaya Hukum, dan Tanda Tangan.",
  },

  // =========================================================================
  // B. KANTOR HUKUM (LAW FIRM) — 5 Kategori
  // =========================================================================
  // 1. Administrasi Klien
  {
    id: "lf-engagement-retainer",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Perjanjian Jasa Hukum (Engagement / Retainer)",
    shortDesc: "Surat penunjukan & perjanjian layanan advokat (retainer atau per perkara).",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi Kantor Hukum & Klien, Ruang Lingkup Layanan, Struktur Biaya (Retainer/Hourly/Success Fee & Disbursement), Kerahasiaan (UU Advokat No. 18/2003), Conflict of Interest, Pengakhiran, dan Tanda Tangan.",
  },
  {
    id: "lf-surat-kuasa-khusus",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Surat Kuasa Khusus",
    shortDesc: "Surat kuasa khusus beracara di pengadilan atau instansi sesuai SEMA & HIR.",
    formSchemaType: "litigation",
    structureGuide:
      "Judul SURAT KUASA KHUSUS, Identitas Pemberi Kuasa, Identitas Para Advokat Penerima Kuasa (bersama-sama maupun sendiri-sendiri), Khusus (objek perkara, pihak lawan, pengadilan tujuan secara spesifik), Kewenangan Formil & Materiil, Hak Substitusi & Retensi, dan Tanda Tangan Bermeterai.",
  },
  {
    id: "lf-kyc",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Formulir Identitas Klien (KYC)",
    shortDesc: "Formulir Customer Due Diligence / Prinsip Mengenali Pengguna Jasa (PMPJ).",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Data Identitas Klien (Perorangan/Korporasi), Pemilik Manfaat (Beneficial Owner), Sumber Dana & Tujuan Transaksi, Verifikasi Dokumen Legalitas, Penilaian Risiko TPPU, dan Pernyataan Klien.",
  },
  {
    id: "lf-conflict-check",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Formulir Pemeriksaan Benturan Kepentingan (Conflict Check)",
    shortDesc: "Catatan pengecekan benturan kepentingan sebelum menerima mandat klien baru.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Nama Calon Klien & Afiliasi, Pihak Lawan / Counterparty, Uraian Singkat Perkara, Hasil Penelusuran Basis Data Klien, Kesimpulan (Clear / Conflict Waiver Required / Declined), dan Persetujuan Managing Partner.",
  },
  {
    id: "lf-invoice",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Invoice Jasa Hukum",
    shortDesc: "Rincian tagihan jasa advokat, timesheet, dan biaya operasional perkara.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Kantor Hukum, Nomor & Tanggal Invoice, Ditujukan Kepada, Rincian Jasa Hukum & Biaya (Disbursement), Subtotal, PPN/PPh 23, Total Tagihan, Informasi Rekening, dan Tanda Tangan.",
  },

  // 2. Non-Litigasi
  {
    id: "lf-legal-opinion",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Legal Opinion (LO)",
    shortDesc: "Pendapat hukum formal tertulis dari advokat berlisensi untuk transaksi atau sengketa.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Kantor Hukum, Penerima LO, Latar Belakang & Dokumen yang Diperiksa, Asumsi & Kualifikasi, Isu Hukum, Dasar Hukum Positif RI, Analisis Mendalam, Kesimpulan & Rekomendasi, dan Tanda Tangan Partner.",
  },
  {
    id: "lf-legal-memo",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Legal Memorandum",
    shortDesc: "Memorandum hukum ringkas berformat IRAC untuk panduan strategi klien.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Header Memo (Kepada, Dari, Tanggal, Perihal), Ringkasan Eksekutif, Issue, Rule, Application, Conclusion, dan Langkah Tindak Lanjut.",
  },
  {
    id: "lf-ldd-report",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Laporan Legal Due Diligence (LDD)",
    shortDesc: "Laporan uji tuntas hukum korporasi untuk M&A, IPO, atau pembiayaan.",
    formSchemaType: "audit",
    structureGuide:
      "Ringkasan Eksekutif & Red Flags, Ruang Lingkup & Metodologi, Bab I Anggaran Dasar & Korporasi, Bab II Perizinan, Bab III Aset, Bab IV Kontrak Material, Bab V Ketenagakerjaan, Bab VI Perkara/Sengketa, dan Rekomendasi Conditions Precedent.",
  },
  {
    id: "lf-kontrak-komersial",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Draf Kontrak Komersial (Bespoke)",
    shortDesc: "Penyusunan perjanjian bisnis kustom berstandar firma hukum.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Premis, Definisi, Objek & Ruang Lingkup, Harga & Pembayaran, Pernyataan & Jaminan (Representations & Warranties), Covenants, Indemnification, Force Majeure, Pengakhiran, Sengketa, dan Tanda Tangan.",
  },
  {
    id: "lf-somasi-jawaban",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Somasi & Jawaban Somasi",
    shortDesc: "Surat teguran hukum oleh kuasa hukum atau tanggapan resmi atas somasi lawan.",
    formSchemaType: "litigation",
    structureGuide:
      "Kop Kantor Hukum, Dasar Kuasa Khusus, Kronologi & Bantahan/Tuntutan Hukum, Rujukan Pasal KUHPerdata/Regulasi, Tenggat Waktu / Usulan Pertemuan Musyawarah, dan Tanda Tangan Kuasa Hukum.",
  },
  {
    id: "lf-akta-perdamaian",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Akta Perdamaian (Dading)",
    shortDesc: "Kesepakatan perdamaian mengakhiri sengketa sesuai Pasal 1851 KUHPerdata.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi Para Pihak, Premis Sengketa/Perkara, Kesepakatan Penyelesaian & Kompensasi, Jadwal Pelaksanaan, Pencabutan Gugatan/Laporan, Pelepasan Tuntutan Timbal Balik, dan Tanda Tangan.",
  },

  // 3. Litigasi Perdata
  {
    id: "lf-gugatan-perdata",
    institution: "lawfirm",
    category: "Litigasi Perdata",
    name: "Gugatan / Permohonan Perdata",
    shortDesc: "Surat gugatan wanprestasi atau PMH lengkap dengan posita dan petitum.",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua Pengadilan Negeri, Identitas Penggugat & Kuasa Hukum, Identitas Tergugat/Turut Tergugat, Dasar Gugatan / Posita (Uraian Fakta & Dasar Hukum), Permohonan Sita Jaminan/Provisi (bila ada), Petitum (Primair & Subsidair), dan Tanda Tangan Advokat.",
  },
  {
    id: "lf-jawaban-tergugat",
    institution: "lawfirm",
    category: "Litigasi Perdata",
    name: "Jawaban Tergugat (Eksepsi & Pokok Perkara)",
    shortDesc: "Jawaban atas gugatan perdata mencakup Eksepsi, Pokok Perkara, dan Rekonvensi.",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara & Para Pihak, I. Dalam Eksepsi (Kompetensi/Obscuur Libel/Error in Persona/Plurium Litis Consortium), II. Dalam Pokok Perkara (Bantahan Sistematis), III. Dalam Rekonvensi (opsional), Petitum, dan Tanda Tangan.",
  },
  {
    id: "lf-replik",
    institution: "lawfirm",
    category: "Litigasi Perdata",
    name: "Replik Perdata",
    shortDesc: "Tanggapan Penggugat atas Eksepsi dan Jawaban Tergugat.",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Tanggapan Menolak Eksepsi Tergugat, Penegasan Dalil Gugatan dalam Pokok Perkara, Tanggapan atas Rekonvensi (bila ada), Petitum, dan Tanda Tangan.",
  },
  {
    id: "lf-duplik-perdata",
    institution: "lawfirm",
    category: "Litigasi Perdata",
    name: "Duplik Perdata",
    shortDesc: "Tanggapan akhir Tergugat terhadap Replik Penggugat sebelum pembuktian.",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Penguatan Dalil Eksepsi, Bantahan Terhadap Replik dalam Pokok Perkara, Penguatan Rekonvensi, Petitum, dan Tanda Tangan.",
  },
  {
    id: "lf-daftar-bukti",
    institution: "lawfirm",
    category: "Litigasi Perdata",
    name: "Daftar Bukti Tertulis",
    shortDesc: "Daftar bukti surat (P-1/T-1 dst.) dilengkapi penjelasan maksud pembuktian.",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Pengantar Penyerahan Bukti (Pasal 164 HIR / Pasal 5 UU ITE), Tabel Daftar Bukti (Kode Bukti, Nama Dokumen, Keterangan Asli/Fotokopi, Hal yang Dibuktikan), dan Tanda Tangan.",
  },
  {
    id: "lf-kesimpulan-perdata",
    institution: "lawfirm",
    category: "Litigasi Perdata",
    name: "Kesimpulan Perdata",
    shortDesc: "Kesimpulan akhir merangkum dalil, bukti surat, saksi/ahli, dan petitum.",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Pendahuluan, Fakta Hukum Persidangan (Bukti Surat & Saksi), Analisis Yuridis atas Pokok Perkara & Eksepsi, Kesimpulan & Permohonan Putusan, dan Tanda Tangan.",
  },

  // 4. Litigasi Pidana
  {
    id: "lf-laporan-polisi",
    institution: "lawfirm",
    category: "Litigasi Pidana",
    name: "Laporan / Pengaduan Polisi",
    shortDesc: "Surat pengaduan tindak pidana korporasi/penipuan/penggelapan ke Kepolisian.",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Pejabat Kepolisian (Bareskrim/Polda/Polres), Identitas Pelapor & Kuasa, Identitas Terlapor, Kronologi Peristiwa (Locus & Tempus Delicti), Dugaan Pasal Pidana, Daftar Bukti Awal & Saksi, Permohonan Penyelidikan, dan Tanda Tangan.",
  },
  {
    id: "lf-penangguhan-penahanan",
    institution: "lawfirm",
    category: "Litigasi Pidana",
    name: "Permohonan Penangguhan Penahanan",
    shortDesc: "Permohonan penangguhan atau pengalihan jenis penahanan beserta penjamin (Pasal 31 KUHAP).",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Penyidik/JPU/Majelis Hakim, Identitas Tersangka/Terdakwa, Alasan Subjektif & Objektif (kooperatif, tidak melarikan diri, kesehatan/keluarga), Pernyataan Penjamin, Permohonan, dan Tanda Tangan.",
  },
  {
    id: "lf-praperadilan",
    institution: "lawfirm",
    category: "Litigasi Pidana",
    name: "Permohonan Praperadilan",
    shortDesc: "Uji keabsahan penangkapan, penahanan, penetapan tersangka, atau penghentian penyidikan.",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua PN, Identitas Pemohon & Termohon, Kewenangan Praperadilan (Pasal 77 KUHAP jo. Putusan MK), Fakta & Cacat Prosedur Penyidikan, Petitum Praperadilan, dan Tanda Tangan.",
  },
  {
    id: "lf-eksepsi-pidana",
    institution: "lawfirm",
    category: "Litigasi Pidana",
    name: "Eksepsi (Nota Keberatan Pidana)",
    shortDesc: "Nota keberatan atas surat dakwaan JPU sesuai Pasal 156 KUHAP.",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara & Terdakwa, Pendahuluan, Keberatan atas Kewenangan Mengadili / Dakwaan Tidak Dapat Diterima / Dakwaan Batal Demi Hukum (Pasal 143 ayat 2 KUHAP), Permohonan Putusan Sela, dan Tanda Tangan.",
  },
  {
    id: "lf-pleidoi",
    institution: "lawfirm",
    category: "Litigasi Pidana",
    name: "Pleidoi (Nota Pembelaan)",
    shortDesc: "Nota pembelaan terdakwa menanggapi tuntutan JPU (Requisitoir).",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Pendahuluan, Fakta Persidangan (Saksi, Ahli, Surat, Terdakwa), Analisis Unsur Pasal Dakwaan (Pasal 183–184 KUHAP), Pertimbangan Keringanan/Pembebasan, Permohonan (Vrijspraak / Ontslag / Keringanan), dan Tanda Tangan.",
  },
  {
    id: "lf-duplik-pidana",
    institution: "lawfirm",
    category: "Litigasi Pidana",
    name: "Duplik Pidana",
    shortDesc: "Tanggapan penasihat hukum terhadap Replik Penuntut Umum.",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Tanggapan atas Replik JPU, Penegasan Argumentasi Pleidoi, Permohonan Putusan Majelis Hakim, dan Tanda Tangan.",
  },

  // 5. Upaya Hukum
  {
    id: "lf-memori-banding",
    institution: "lawfirm",
    category: "Upaya Hukum",
    name: "Memori & Kontra Memori Banding",
    shortDesc: "Keberatan atau tanggapan atas putusan Pengadilan Negeri ke Pengadilan Tinggi.",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua Pengadilan Tinggi melalui Ketua PN, Identitas Pembanding & Terbanding, Tenggang Waktu & Syarat Formil, Kutipan Amar Putusan PN, Keberatan/Tanggapan atas Pertimbangan Judex Facti, Petitum, dan Tanda Tangan.",
  },
  {
    id: "lf-memori-kasasi",
    institution: "lawfirm",
    category: "Upaya Hukum",
    name: "Memori & Kontra Memori Kasasi",
    shortDesc: "Alasan kasasi ke Mahkamah Agung atas salah penerapan hukum atau melampaui wewenang.",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua Mahkamah Agung RI melalui Ketua PN, Syarat Formil & Tenggang Waktu 14 Hari, Alasan Kasasi (Pasal 30 UU MA: tidak berwenang, salah menerapkan hukum, lalai memenuhi syarat UU), Petitum Kasasi, dan Tanda Tangan.",
  },
  {
    id: "lf-pk",
    institution: "lawfirm",
    category: "Upaya Hukum",
    name: "Permohonan Peninjauan Kembali (PK)",
    shortDesc: "Upaya hukum luar biasa ke MA berdasarkan novum atau kekhilafan nyata hakim.",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua Mahkamah Agung RI, Identitas Pemohon PK, Syarat Formil & Alasan PK (Novum dengan Berita Acara Sumpah / Kekhilafan Nyata Hakim), Analisis Yuridis, Petitum PK, dan Tanda Tangan.",
  },

  // =========================================================================
  // C. LEMBAGA BANTUAN HUKUM (LBH) — 4 Kategori
  // =========================================================================
  // 1. Penerimaan Perkara
  {
    id: "lbh-form-permohonan",
    institution: "lbh",
    category: "Penerimaan Perkara",
    name: "Formulir Permohonan Bantuan Hukum",
    shortDesc: "Formulir penerimaan pemohon bantuan hukum gratis sesuai UU No. 16/2011.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop LBH, Nomor Registrasi, Data Pemohon (NIK, Alamat, Pekerjaan, Penghasilan), Jenis Perkara, Ringkasan Masalah, Status SKTM/DTKS, Pernyataan Kebenaran Data, dan Tanda Tangan Pemohon & Petugas.",
  },
  {
    id: "lbh-verifikasi-sktm",
    institution: "lbh",
    category: "Penerimaan Perkara",
    name: "Checklist Verifikasi Identitas (KTP/KK) & SKTM",
    shortDesc: "Lembar verifikasi kelayakan penerima bantuan hukum miskin/tidak mampu.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Nomor Registrasi, Checklist KTP/KK/SKTM/Kartu Jaminan Sosial, Verifikasi Kelayakan Substansi & Ekonomi (UU 16/2011), Keputusan Penerimaan (Diterima/Rujukan), dan Paraf Koordinator.",
  },
  {
    id: "lbh-kronologi",
    institution: "lbh",
    category: "Penerimaan Perkara",
    name: "Kronologi Perkara Terstruktur",
    shortDesc: "Dokumentasi kronologi kejadian berbasis tanggal, pihak, dan bukti pendukung.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Identitas Pemohon & Para Pihak, Ringkasan Kasus, Tabel Kronologi Peristiwa (Tanggal, Kejadian, Pihak Terlibat, Bukti), Kerugian yang Dialami, dan Harapan Pemohon.",
  },
  {
    id: "lbh-ringkasan-berkas",
    institution: "lbh",
    category: "Penerimaan Perkara",
    name: "Ringkasan Berkas Perkara (Case Brief)",
    shortDesc: "Ikhtisar posisi kasus, isu HAM/hukum, dan rekomendasi strategi penanganan LBH.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Identitas Perkara, Fakta Kunci, Analisis Awal Hukum & Hak Konstitusional, Peta Pihak & Risiko, Rekomendasi Jalur (Litigasi/Non-Litigasi), dan Pembagian Tim Penanganan.",
  },

  // 2. Pendampingan
  {
    id: "lbh-kuasa-probono",
    institution: "lbh",
    category: "Pendampingan",
    name: "Surat Kuasa Khusus Bantuan Hukum (Pro Bono)",
    shortDesc: "Surat kuasa khusus cuma-cuma bagi Advokat/Paralegal LBH.",
    formSchemaType: "litigation",
    structureGuide:
      "Judul SURAT KUASA KHUSUS (BANTUAN HUKUM CUMA-CUMA / UU 16/2011), Identitas Pemberi Kuasa, Identitas Tim Advokat LBH, Objek Khusus Pendampingan, Penegasan Tanpa Biaya (Pro Bono), dan Tanda Tangan.",
  },
  {
    id: "lbh-catatan-konsultasi",
    institution: "lbh",
    category: "Pendampingan",
    name: "Catatan Konsultasi Hukum",
    shortDesc: "Rekam sesi konsultasi hukum klien dan nasihat hukum yang diberikan.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Tanggal & Lokasi Konsultasi, Identitas Klien & Konselor, Pokok Pertanyaan Klien, Nasihat & Edukasi Hukum yang Diberikan, Tindak Lanjut, dan Paraf.",
  },
  {
    id: "lbh-berkas-litigasi",
    institution: "lbh",
    category: "Pendampingan",
    name: "Berkas Litigasi Bantuan Hukum (Gugatan / Pembelaan)",
    shortDesc: "Draf gugatan, jawaban, atau nota pembelaan perkara bantuan hukum.",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Pengadilan, Identitas Klien & Tim Kuasa LBH, Uraian Fakta & Pelanggaran Hak, Dasar Hukum Nasional & HAM, Petitum/Permohonan, dan Tanda Tangan.",
  },

  // 3. Non-Litigasi
  {
    id: "lbh-penyuluhan",
    institution: "lbh",
    category: "Non-Litigasi",
    name: "Materi Penyuluhan Hukum Masyarakat",
    shortDesc: "Modul edukasi hukum yang mudah dipahami masyarakat tentang hak warga.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Judul Materi & Sasaran Peserta, Tujuan Pembelajaran, Pokok Hak & Kewajiban Hukum (Bahasa Lugast/Populer), Studi Kasus Praktis, Langkah Jika Menghadapi Masalah, dan Kontak Layanan LBH.",
  },
  {
    id: "lbh-berita-acara-mediasi",
    institution: "lbh",
    category: "Non-Litigasi",
    name: "Catatan & Berita Acara Mediasi",
    shortDesc: "Dokumentasi jalannya mediasi dan butir kesepakatan/ketidaksepakatan para pihak.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Waktu, Tempat & Daftar Hadir, Pokok Sengketa, Posisi Masing-Masing Pihak, Poin Kesepakatan / Tindak Lanjut, dan Tanda Tangan Para Pihak & Mediator.",
  },
  {
    id: "lbh-laporan-investigasi",
    institution: "lbh",
    category: "Non-Litigasi",
    name: "Laporan Investigasi Kasus",
    shortDesc: "Laporan pencari fakta lapangan atas dugaan pelanggaran hukum atau hak warga.",
    formSchemaType: "audit",
    structureGuide:
      "Latar Belakang & Tujuan Investigasi, Metodologi & Sumber Informasi, Temuan Fakta Lapangan, Analisis Pelanggaran Hukum/HAM, Kesimpulan, dan Rekomendasi Advokasi.",
  },
  {
    id: "lbh-laporan-pendampingan",
    institution: "lbh",
    category: "Non-Litigasi",
    name: "Laporan Pendampingan di Luar Pengadilan",
    shortDesc: "Laporan pendampingan negosiasi, audiensi instansi, atau pemberdayaan masyarakat.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Identitas Kasus & Penerima Manfaat, Rangkaian Kegiatan Pendampingan, Hasil yang Dicapai, Kendala, dan Rencana Tindak Lanjut.",
  },

  // 4. Advokasi & Pelaporan
  {
    id: "lbh-policy-brief",
    institution: "lbh",
    category: "Advokasi & Pelaporan",
    name: "Policy Brief (Kertas Kebijakan)",
    shortDesc: "Kertas kebijakan berbasis bukti hukum untuk advokasi DPR, kementerian, atau pemda.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Judul Policy Brief, Ringkasan Eksekutif, Latar Belakang & Urgensi Masalah, Analisis Celah Regulasi & Dampak Sosial, Opsi Kebijakan, Rekomendasi Konkret kepada Pembuat Kebijakan, dan Referensi.",
  },
  {
    id: "lbh-amicus-curiae",
    institution: "lbh",
    category: "Advokasi & Pelaporan",
    name: "Amicus Curiae (Sahabat Pengadilan)",
    shortDesc: "Pendapat hukum pihak ketiga yang berkepentingan publik kepada Majelis Hakim.",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Majelis Hakim, Identitas & Kepentingan Hukum Amicus Curiae (Pasal 5 ayat 1 UU Kekuasaan Kehakiman), Ringkasan Isu Publik Perkara, Analisis Hukum & Yurisprudensi/HAM, Kesimpulan & Harapan Pertimbangan Hakim, dan Tanda Tangan.",
  },
  {
    id: "lbh-laporan-kegiatan",
    institution: "lbh",
    category: "Advokasi & Pelaporan",
    name: "Laporan Kegiatan Bantuan Hukum",
    shortDesc: "Laporan berkala pelaksanaan layanan litigasi & non-litigasi ke BPHN/Pemangku Kepentingan.",
    formSchemaType: "audit",
    structureGuide:
      "Periode Pelaporan, Statistik Penerima Manfaat, Ringkasan Kasus Litigasi & Non-Litigasi, Dampak & Tantangan, serta Rekomendasi Penguatan Layanan.",
  },
  {
    id: "lbh-lpj-dana",
    institution: "lbh",
    category: "Advokasi & Pelaporan",
    name: "Laporan Pertanggungjawaban (LPJ) Dana Bantuan Hukum",
    shortDesc: "LPJ penggunaan anggaran bantuan hukum sesuai standar verifikasi BPHN Kemenkum.",
    formSchemaType: "audit",
    structureGuide:
      "Identitas Pemberi Bantuan Hukum (OBH), Dasar Perjanjian Pelaksanaan, Realisasi Kegiatan & Anggaran per Tahap Perkara, Daftar Bukti Pengeluaran, Pernyataan Tanggung Jawab Mutlak, dan Pengesahan Pimpinan LBH.",
  },

  // =========================================================================
  // D. AUDIT (TERMASUK AUDIT HUKUM / LEGAL AUDIT) — 4 Kategori
  // =========================================================================
  // 1. Perencanaan Audit
  {
    id: "aud-engagement-letter",
    institution: "audit",
    category: "Perencanaan Audit",
    name: "Surat Tugas / Engagement Letter Audit",
    shortDesc: "Surat penunjukan resmi tim auditor hukum lengkap dengan ruang lingkup dan kerahasiaan.",
    formSchemaType: "audit",
    structureGuide:
      "Kop Kantor/Tim Audit, Nomor Surat Tugas, Identitas Entitas Diaudit, Ruang Lingkup & Periode Audit, Susunan Tim Auditor, Akses Dokumen & Kerahasiaan, Jadwal Pelaksanaan, dan Tanda Tangan.",
  },
  {
    id: "aud-rencana-program",
    institution: "audit",
    category: "Perencanaan Audit",
    name: "Rencana & Program Audit Hukum",
    shortDesc: "Metodologi, area risiko prioritas, prosedur pengujian, dan linimasa audit hukum.",
    formSchemaType: "audit",
    structureGuide:
      "Tujuan Audit, Objek & Asumsi Pemeriksaan, Pemetaan Area Risiko Awal, Tabel Program Kerja Audit (Area, Prosedur Uji, Dokumen Sumber, PIC, Target), dan Metodologi Klasifikasi Temuan.",
  },
  {
    id: "aud-drl",
    institution: "audit",
    category: "Perencanaan Audit",
    name: "Daftar Permintaan Dokumen (DRL / Document Request List)",
    shortDesc: "Daftar terstruktur seluruh dokumen korporasi, izin, kontrak, dan perkara yang wajib diserahkan.",
    formSchemaType: "audit",
    structureGuide:
      "Pengantar & Tenggat Penyerahan, Tabel DRL per Kategori (Korporasi & Akta, Perizinan OSS, Kontrak Material, Ketenagakerjaan, Aset & HKI, Pajak & Keuangan, Litigasi/Sengketa) lengkap kolom Status & Catatan.",
  },

  // 2. Pelaksanaan Audit
  {
    id: "aud-working-paper",
    institution: "audit",
    category: "Pelaksanaan Audit",
    name: "Kertas Kerja Audit (Audit Working Paper)",
    shortDesc: "Catatan pengujian dokumen, deviasi regulasi, dan bukti audit per item pemeriksaan.",
    formSchemaType: "audit",
    structureGuide:
      "Kode Kertas Kerja, Entitas & Area Audit, Dokumen yang Diuji, Kriteria Hukum/Standar Acuan, Hasil Pengujian (Kondisi), Selisih/Temuan, Bukti Pendukung, dan Paraf Auditor/Reviewer.",
  },
  {
    id: "aud-compliance-checklist",
    institution: "audit",
    category: "Pelaksanaan Audit",
    name: "Daftar Periksa Kepatuhan (Compliance Checklist)",
    shortDesc: "Matriks uji kepatuhan terhadap UU PT, OSS RBA, UU PDP, dan Ketenagakerjaan.",
    formSchemaType: "audit",
    structureGuide:
      "Identitas Entitas, Tabel Checklist per Regulasi (Kewajiban Hukum, Dasar Pasal, Bukti Kepatuhan, Status Patuh/Tidak Patuh/N/A, Catatan Gap), dan Ringkasan Skor Kepatuhan.",
  },
  {
    id: "aud-notulen-wawancara",
    institution: "audit",
    category: "Pelaksanaan Audit",
    name: "Notulen Wawancara Audit",
    shortDesc: "Rekaman terstruktur hasil klarifikasi dengan Direksi atau kepala divisi entitas.",
    formSchemaType: "audit",
    structureGuide:
      "Waktu, Lokasi & Peserta Wawancara, Topik Klarifikasi, Ringkasan Pertanyaan & Jawaban Narasumber, Konfirmasi Dokumen Susulan, dan Paraf Pewawancara & Narasumber.",
  },
  {
    id: "aud-bap-lapangan",
    institution: "audit",
    category: "Pelaksanaan Audit",
    name: "Berita Acara Pemeriksaan Lapangan",
    shortDesc: "Dokumentasi resmi verifikasi fisik aset, lokasi usaha, dan arsip asli di lapangan.",
    formSchemaType: "audit",
    structureGuide:
      "Judul Berita Acara, Hari/Tanggal & Lokasi, Tim Pemeriksa & Perwakilan Entitas, Objek yang Diperiksa Fisik, Hasil Observasi & Kesesuaian dengan Dokumen, dan Tanda Tangan Para Pihak.",
  },
  {
    id: "aud-mrl",
    institution: "audit",
    category: "Pelaksanaan Audit",
    name: "Surat Representasi Manajemen (Management Representation Letter)",
    shortDesc: "Pernyataan tertulis Direksi bahwa seluruh dokumen dan informasi hukum telah diungkapkan secara lengkap.",
    formSchemaType: "audit",
    structureGuide:
      "Kop Entitas Diaudit, Ditujukan ke Tim Auditor Hukum, Pernyataan Kelengkapan Dokumen, Pernyataan Tidak Ada Sengketa/Utang Tersembunyi di Luar yang Diungkapkan, Pernyataan Peristiwa Setelah Tanggal Cut-off, dan Tanda Tangan Direktur Utama.",
  },

  // 3. Objek Pemeriksaan (Review Checklist & Matriks)
  {
    id: "aud-obj-korporasi",
    institution: "audit",
    category: "Objek Pemeriksaan",
    name: "Matriks Pemeriksaan Akta & Korporasi",
    shortDesc: "Penelusuran riwayat akta pendirian, perubahan saham, pengesahan Kemenkum, dan organ PT.",
    formSchemaType: "audit",
    structureGuide:
      "Ringkasan Status Badan Hukum, Kronologi Akta & SK Kemenkum, Struktur Permodalan & Pemegang Saham, Masa Jabatan Direksi/Komisaris, dan Identifikasi Cacat Korporasi.",
  },
  {
    id: "aud-obj-perizinan",
    institution: "audit",
    category: "Objek Pemeriksaan",
    name: "Matriks Pemeriksaan Perizinan",
    shortDesc: "Audit masa berlaku dan kesesuaian NIB, KBLI, PKKPR, AMDAL/UKL-UPL, dan izin sektoral.",
    formSchemaType: "audit",
    structureGuide:
      "Tabel Inventarisasi Izin (Jenis Izin, Nomor, Instansi Penerbit, Masa Berlaku, Status Pemenuhan Komitmen), Gap Analisis OSS RBA, dan Risiko Sanksi Administratif.",
  },
  {
    id: "aud-obj-kontrak",
    institution: "audit",
    category: "Objek Pemeriksaan",
    name: "Matriks Pemeriksaan Kontrak Material",
    shortDesc: "Ringkasan klausul kritis kontrak strategis (change of control, penalti, expiry).",
    formSchemaType: "audit",
    structureGuide:
      "Tabel Kontrak Material (Para Pihak, Nilai, Jangka Waktu, Klausul Change of Control/Assignment, Potensi Wanprestasi), Temuan Risiko Utama, dan Persetujuan Pihak Ketiga yang Diperlukan.",
  },
  {
    id: "aud-obj-ketenagakerjaan",
    institution: "audit",
    category: "Objek Pemeriksaan",
    name: "Matriks Pemeriksaan Ketenagakerjaan",
    shortDesc: "Audit kepatuhan PKWT/PKWTT, PP/PKB, BPJS, wajib lapor ketenagakerjaan, dan risiko perselisihan.",
    formSchemaType: "audit",
    structureGuide:
      "Komposisi Tenaga Kerja, Status PP/PKB & WLKP, Kepatuhan Upah Minimum & BPJS, Risiko Status PKWT menjadi PKWTT, dan Rekomendasi Perbaikan.",
  },
  {
    id: "aud-obj-aset-pajak",
    institution: "audit",
    category: "Objek Pemeriksaan",
    name: "Matriks Pemeriksaan Aset & Pajak",
    shortDesc: "Verifikasi bukti kepemilikan aset tetap, jaminan kebendaan, HKI, dan kepatuhan SPT/pajak.",
    formSchemaType: "audit",
    structureGuide:
      "Daftar Aset Tetap & HKI, Status Pembebanan (Hak Tanggungan/Fidusia), Status Kepatuhan Pajak & Tunggakan, dan Potensi Liabilitas Kontinjensi.",
  },
  {
    id: "aud-obj-sengketa",
    institution: "audit",
    category: "Objek Pemeriksaan",
    name: "Matriks Pemeriksaan Daftar Perkara / Sengketa",
    shortDesc: "Inventarisasi perkara perdata, pidana, PHI, pajak, PKPU/pailit, dan somasi aktif.",
    formSchemaType: "audit",
    structureGuide:
      "Tabel Perkara Aktif & Potensial (Nomor Perkara, Forum, Pihak, Nilai Tuntutan, Tahap Proses, Estimasi Probabilitas Risiko), dan Dampak Material terhadap Entitas.",
  },

  // 4. Hasil Audit
  {
    id: "aud-daftar-temuan",
    institution: "audit",
    category: "Hasil Audit",
    name: "Daftar Temuan Audit (Audit Findings Register)",
    shortDesc: "Rekapitulasi temuan hukum berstruktur Kondisi, Kriteria, Sebab, Akibat, dan Rekomendasi.",
    formSchemaType: "audit",
    structureGuide:
      "Ringkasan Jumlah Temuan per Tingkat Risiko (Kritis/Tinggi/Sedang/Rendah), Rincian per Temuan (Kondisi, Kriteria Hukum, Sebab, Akibat/Dampak, Rekomendasi), dan Tanggapan Manajemen.",
  },
  {
    id: "aud-matriks-risiko",
    institution: "audit",
    category: "Hasil Audit",
    name: "Matriks Analisis Risiko Audit",
    shortDesc: "Pemetaan probabilitas, dampak finansial/hukum, dan prioritas mitigasi hasil audit.",
    formSchemaType: "audit",
    structureGuide:
      "Metodologi Penilaian Risiko, Tabel Matriks Risiko (Area, Deskripsi Risiko, Kemungkinan, Dampak, Peringkat Risiko, Kontrol Saat Ini, Mitigasi Tambahan), dan Kesimpulan Profil Risiko.",
  },
  {
    id: "aud-lha",
    institution: "audit",
    category: "Hasil Audit",
    name: "Laporan Hasil Audit Hukum (LHA)",
    shortDesc: "Laporan komprehensif hasil pemeriksaan hukum menyeluruh siap serah terima ke Direksi.",
    formSchemaType: "audit",
    structureGuide:
      "Halaman Judul & Ringkasan Eksekutif, Dasar Penugasan & Batasan, Profil Entitas, Ringkasan Temuan Material per Bidang, Kesimpulan Opini Kepatuhan, Rekomendasi Prioritas, dan Tanda Tangan Lead Auditor.",
  },
  {
    id: "aud-management-letter",
    institution: "audit",
    category: "Hasil Audit",
    name: "Management Letter",
    shortDesc: "Surat rekomendasi kelemahan pengendalian internal & tata kelola hukum kepada Direksi.",
    formSchemaType: "audit",
    structureGuide:
      "Ditujukan kepada Direksi/Komite Audit, Pengantar Tujuan Management Letter, Daftar Kelemahan Pengendalian & Risiko Kepatuhan, Rekomendasi Perbaikan Praktis, Kolom Tanggapan Manajemen, dan Penutup.",
  },
  {
    id: "aud-action-plan",
    institution: "audit",
    category: "Hasil Audit",
    name: "Rencana Tindak Lanjut (Action Plan Audit)",
    shortDesc: "Jadwal perbaikan temuan audit lengkap dengan PIC, indikator selesai, dan tenggat.",
    formSchemaType: "audit",
    structureGuide:
      "Tabel Action Plan (Kode Temuan, Ringkasan Rekomendasi, Rencana Aksi Konkret, Bukti Penyelesaian/Deliverable, Penanggung Jawab, Target Tanggal, Status Monitoring).",
  },

  // =========================================================================
  // E. LEMBAGA PEMERINTAHAN — 5 Kategori
  // =========================================================================
  // 1. Pembentukan Peraturan
  {
    id: "gov-naskah-akademik",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Naskah Akademik",
    shortDesc: "Naskah Akademik RUU/Raperda sesuai sistematika Lampiran I UU No. 12/2011 jo. UU 13/2022.",
    formSchemaType: "government_reg",
    structureGuide:
      "Judul Naskah Akademik, BAB I Pendahuluan, BAB II Kajian Teoretis dan Praktik Empiris, BAB III Evaluasi dan Analisis Peraturan Perundang-undangan Terkait, BAB IV Landasan Filosofis, Sosiologis, dan Yuridis, BAB V Jangkauan, Arah Pengaturan, dan Ruang Lingkup Materi Muatan, BAB VI Penutup.",
  },
  {
    id: "gov-ruu-raperda",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Rancangan Undang-Undang (RUU) / Raperda",
    shortDesc: "Draf peraturan tingkat UU atau Perda sesuai teknik legal drafting Lampiran II UU 12/2011.",
    formSchemaType: "government_reg",
    structureGuide:
      "Judul Peraturan, Pembukaan (Dengan Rahmat Tuhan YME, Jabatan Pembentuk, Konsiderans Menimbang, Dasar Hukum Mengingat, Dengan Persetujuan Bersama...), Batang Tubuh (BAB I Ketentuan Umum s.d. Ketentuan Peralihan & Penutup), Pengesahan/Pengundangan, dan Penjelasan.",
  },
  {
    id: "gov-pp-perpres-permen",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Rancangan PP / Perpres / Permen / Perkada",
    shortDesc: "Draf peraturan pelaksana tingkat pusat maupun daerah (Peraturan Kepala Daerah).",
    formSchemaType: "government_reg",
    structureGuide:
      "Judul, Frasa Pembukaan, Menimbang (Filosofis/Sosiologis/Yuridis), Mengingat (Hierarki Pasal 7 UU 12/2011), Memutuskan Menetapkan, Batang Tubuh (Pasal & Ayat), Ketentuan Penutup, dan Blok Penetapan/Pengundangan.",
  },
  {
    id: "gov-harmonisasi",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Dokumen Harmonisasi Peraturan",
    shortDesc: "Matriks pengharmonisasian, pembulatan, dan pemantapan konsepsi rancangan peraturan.",
    formSchemaType: "government_reg",
    structureGuide:
      "Identitas Rancangan Peraturan, Hasil Uji Vertikal (Hierarki UU 12/2011) & Uji Horizontal (Sinkronisasi Antar-Peraturan), Matriks Sandingan Pasal (Draf Awal vs Masukan Harmonisasi vs Rumusan Final), dan Berita Acara Harmonisasi.",
  },

  // 2. Keputusan & Naskah Dinas
  {
    id: "gov-sk",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Surat Keputusan (SK)",
    shortDesc: "Keputusan Tata Usaha Negara (beschikking) bersifat konkret, individual, dan final (UU 30/2014).",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Instansi, Judul KEPUTUSAN [PEJABAT] NOMOR ... TENTANG ..., Menimbang, Mengingat, MEMUTUSKAN: Menetapkan (KESATU, KEDUA, dst.), Ditetapkan di & Tanggal, Jabatan & Tanda Tangan Pejabat, dan Tembusan.",
  },
  {
    id: "gov-se",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Surat Edaran (SE)",
    shortDesc: "Naskah dinas pemberitahuan atau petunjuk teknis pelaksanaan kebijakan instansi.",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Instansi, Yth. Penerima Edaran, SURAT EDARAN NOMOR ... TENTANG ..., 1. Latar Belakang, 2. Maksud dan Tujuan, 3. Ruang Lingkup, 4. Dasar Hukum, 5. Isi Edaran/Pedoman Pelaksanaan, 6. Penutup, dan Tanda Tangan Pejabat.",
  },
  {
    id: "gov-instruksi",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Instruksi Pejabat",
    shortDesc: "Arahan pelaksanaan kebijakan dari pimpinan instansi kepada jajaran di bawahnya.",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Instansi, INSTRUKSI [PEJABAT] NOMOR ... TENTANG ..., Konsiderans, MENGINSTRUKSIKAN: Kepada (Daftar Pejabat), Untuk (KESATU, KEDUA, dst.), Tanggal Dikeluarkan, dan Tanda Tangan.",
  },
  {
    id: "gov-surat-tugas",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Surat Tugas Dinas",
    shortDesc: "Penugasan resmi aparatur sipil negara untuk pelaksanaan tugas kedinasan tertentu.",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Instansi, SURAT TUGAS NOMOR ..., Menimbang & Dasar, Memberi Tugas Kepada (Nama, NIP, Pangkat/Golongan, Jabatan), Untuk (Uraian Tugas, Waktu, Tempat), Kewajiban Pelaporan, dan Tanda Tangan Pejabat.",
  },
  {
    id: "gov-nota-dinas",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Nota Dinas",
    shortDesc: "Komunikasi resmi internal antar-unit kerja di lingkungan instansi pemerintah.",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Unit Kerja, NOTA DINAS (Yth., Dari, Tanggal, Nomor, Sifat, Lampiran, Hal), Uraian Laporan/Usulan Kebijakan, Dasar Pertimbangan, Saran Tindak Lanjut, dan Tanda Tangan Pejabat.",
  },

  // 3. Kerja Sama & Pengadaan
  {
    id: "gov-mou-instansi",
    institution: "pemerintahan",
    category: "Kerja Sama & Pengadaan",
    name: "Nota Kesepahaman (MoU) Antar-Instansi",
    shortDesc: "Kesepakatan bersama antar-kementerian, lembaga, atau pemerintah daerah.",
    formSchemaType: "contract",
    structureGuide:
      "Judul Kesepakatan Bersama & Nomor Masing-Masing Pihak, Komparisi Pejabat Berwenang, Dasar Hukum Kewenangan, Maksud & Tujuan, Objek & Ruang Lingkup, Pelaksanaan (PKS Turunan), Pembiayaan (APBN/APBD), Jangka Waktu, Penyelesaian Perselisihan, dan Tanda Tangan.",
  },
  {
    id: "gov-pks-pemerintah",
    institution: "pemerintahan",
    category: "Kerja Sama & Pengadaan",
    name: "Perjanjian Kerja Sama (PKS) Pemerintahan",
    shortDesc: "Perjanjian teknis operasional kerja sama instansi pemerintah dengan mitra.",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Dasar Hukum, Objek & Ruang Lingkup, Hak & Kewajiban, Sumber Pembiayaan & Akuntabilitas Keuangan Negara, Monitoring & Evaluasi, Keadaan Kahar, Pengakhiran, Penyelesaian Sengketa, dan Tanda Tangan.",
  },
  {
    id: "gov-kontrak-pengadaan",
    institution: "pemerintahan",
    category: "Kerja Sama & Pengadaan",
    name: "Kontrak Pengadaan Barang/Jasa Pemerintah",
    shortDesc: "Surat Perjanjian Pengadaan (PPK & Penyedia) sesuai regulasi PBJP (Perpres 16/2018 & perubahannya).",
    formSchemaType: "contract",
    structureGuide:
      "Judul Surat Perjanjian & Nomor, Komparisi PPK & Penyedia, Ruang Lingkup & Nilai Kontrak (Sumber Dana DIPA/DPA), Hirarki Dokumen Kontrak, SSUK & SSKK Pokok, Jaminan Pelaksanaan, Denda Keterlambatan (1/1000 per hari), Serah Terima (PHO/FHO), Pemutusan & Daftar Hitam, dan Tanda Tangan.",
  },

  // 4. Penanganan Perkara
  {
    id: "gov-surat-kuasa-instansi",
    institution: "pemerintahan",
    category: "Penanganan Perkara",
    name: "Surat Kuasa Khusus Instansi",
    shortDesc: "Pemberian kuasa dari Kepala Instansi/Daerah kepada Biro Hukum atau Jaksa Pengacara Negara.",
    formSchemaType: "litigation",
    structureGuide:
      "Kop Instansi, SURAT KUASA KHUSUS, Pemberi Kuasa (Jabatan & Dasar Kewenangan), Penerima Kuasa (Biro Hukum / JPN), Khusus Mewakili Instansi pada Perkara PN/PTUN, Ruang Lingkup Kewenangan, Hak Substitusi, dan Tanda Tangan.",
  },
  {
    id: "gov-jawaban-ptun",
    institution: "pemerintahan",
    category: "Penanganan Perkara",
    name: "Jawaban Gugatan (termasuk Sengketa PTUN)",
    shortDesc: "Jawaban Tergugat Pejabat TUN mencakup Eksepsi Tenggang Waktu 90 Hari & Uji AUPB.",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Majelis Hakim PTUN/PN, Identitas Perkara, I. Dalam Eksepsi (Kompetensi Absolut, Tenggang Waktu 90 Hari Pasal 55 UU PTUN, Legal Standing), II. Dalam Pokok Perkara (Pembuktian Wewenang, Prosedur, Substansi & AUPB UU 30/2014), Petitum, dan Tanda Tangan.",
  },
  {
    id: "gov-daftar-bukti",
    institution: "pemerintahan",
    category: "Penanganan Perkara",
    name: "Daftar Bukti Persidangan Instansi",
    shortDesc: "Inventarisasi dokumen tata usaha negara (T-1 dst.) sebagai alat bukti sah di pengadilan.",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Pengantar Penyerahan Bukti Surat Instansi, Tabel Bukti (Kode T-1 dst., Nama SK/Dokumen Dinas, Tanggal, Keterangan Pembuktian Kepatuhan Prosedur & AUPB), dan Tanda Tangan.",
  },
  {
    id: "gov-lo-instansi",
    institution: "pemerintahan",
    category: "Penanganan Perkara",
    name: "Pendapat Hukum (Legal Opinion) Instansi",
    shortDesc: "Telaahan staf / pendapat hukum Biro Hukum terkait diskresi, kewenangan, atau kebijakan publik.",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Biro Hukum, Nomor & Perihal, Latar Belakang Permasalahan, Dasar Hukum & Asas AUPB (UU 30/2014), Analisis Kewenangan & Risiko Gugatan PTUN/Tipikor, Kesimpulan & Saran Kebijakan Pimpinan.",
  },

  // 5. Dokumentasi Hukum
  {
    id: "gov-jdih-metadata",
    institution: "pemerintahan",
    category: "Dokumentasi Hukum",
    name: "Metadata & Abstrak Publikasi JDIH",
    shortDesc: "Standar metadata dan abstrak dokumen hukum sesuai Permenkumham tentang Standar JDIHN.",
    formSchemaType: "government_reg",
    structureGuide:
      "Tipe Dokumen, Judul, TEU Badan, Nomor & Tahun Peraturan, Singkatan Jenis, Tempat & Tanggal Penetapan/Pengundangan, Sumber (LN/LD/BN/BD), Subjek, Status (Berlaku/Mengubah/Mencabut), dan Abstrak (Dasar Pertimbangan, Materi Pokok, Catatan).",
  },
  {
    id: "gov-lembaran-negara",
    institution: "pemerintahan",
    category: "Dokumentasi Hukum",
    name: "Draf Lembaran Negara / Lembaran Daerah",
    shortDesc: "Format naskah pengundangan resmi peraturan dalam Lembaran Negara/Daerah.",
    formSchemaType: "government_reg",
    structureGuide:
      "Header LEMBARAN NEGARA / LEMBARAN DAERAH (Nomor & Tahun), Judul Peraturan, Teks Pengundangan Resmi oleh Menteri Hukum / Sekretaris Daerah, dan Tambahan Lembaran (Penjelasan).",
  },
  {
    id: "gov-berita-negara",
    institution: "pemerintahan",
    category: "Dokumentasi Hukum",
    name: "Draf Berita Negara / Berita Daerah",
    shortDesc: "Format naskah pengundangan Permen/Perkada dalam Berita Negara atau Berita Daerah.",
    formSchemaType: "government_reg",
    structureGuide:
      "Header BERITA NEGARA / BERITA DAERAH (Nomor & Tahun), Identitas Peraturan Menteri/Kepala Daerah, Rumusan Pengundangan Resmi, Tanggal Berlaku, dan Autentikasi Pejabat Pengundangan.",
  },
];

export const DOCUMENT_CATALOG: CatalogDocumentItem[] = RAW_DOCUMENT_CATALOG.map(
  (item) => ({
    ...item,
    mode:
      item.mode ??
      (MANAGE_ONLY_IDS.has(item.id)
        ? "manage_and_check_only"
        : "draft_and_check"),
  })
);

export const CASE_BUNDLE_PRESETS: CaseBundlePreset[] = [
  // Perusahaan
  {
    id: "bundle-corp-pendirian-izin",
    institution: "perusahaan",
    title: "Pendirian & Perizinan PT (OSS RBA)",
    description:
      "Kelengkapan legalitas dasar badan hukum, pengesahan Kemenkum, NIB, PKKPR, lingkungan, PBG/SLF, serta tata kelola awal PT.",
    requiredDocIds: [
      "corp-akta-pendirian",
      "corp-kemenkum-ad",
      "corp-nib-oss",
      "corp-npwp-pkkpr",
      "corp-persetujuan-lingkungan",
      "corp-pbg-slf",
      "corp-dps",
      "corp-sop-legal",
    ],
  },
  {
    id: "bundle-corp-akuisisi-ldd",
    institution: "perusahaan",
    title: "Akuisisi / Transaksi Komersial & LDD Perusahaan",
    description:
      "Berkas pra-transaksi M&A atau kerja sama strategis termasuk NDA, MoU, RUPS persetujuan aset, dan verifikasi legalitas.",
    requiredDocIds: [
      "corp-nda",
      "corp-mou",
      "corp-risalah-rups",
      "corp-akta-pendirian",
      "corp-aset-tanah-bpkb",
      "corp-pks",
      "corp-pendapat-hukum-internal",
    ],
  },
  // Law Firm
  {
    id: "bundle-lf-gugatan-perdata",
    institution: "lawfirm",
    title: "Gugatan Wanprestasi / PMH Perdata",
    description:
      "Kelengkapan administrasi klien, conflict check, surat kuasa khusus, somasi, gugatan, dan daftar bukti tertulis.",
    requiredDocIds: [
      "lf-kyc",
      "lf-conflict-check",
      "lf-engagement-retainer",
      "lf-surat-kuasa-khusus",
      "lf-somasi-jawaban",
      "lf-gugatan-perdata",
      "lf-daftar-bukti",
    ],
  },
  {
    id: "bundle-lf-pembelaan-pidana",
    institution: "lawfirm",
    title: "Pembelaan Perkara Pidana Korporasi",
    description:
      "Berkas pendampingan tersangka/terdakwa mulai kuasa khusus, penangguhan penahanan, eksepsi, hingga pleidoi.",
    requiredDocIds: [
      "lf-kyc",
      "lf-surat-kuasa-khusus",
      "lf-penangguhan-penahanan",
      "lf-praperadilan",
      "lf-eksepsi-pidana",
      "lf-pleidoi",
    ],
  },
  // LBH
  {
    id: "bundle-lbh-penerimaan-perkara",
    institution: "lbh",
    title: "Permohonan Bantuan Hukum LBH (PHK / Lahan / Warga)",
    description:
      "Verifikasi syarat UU No. 16/2011 (KTP/KK & SKTM), formulir permohonan, kronologi, kuasa pro bono, dan berita acara mediasi.",
    requiredDocIds: [
      "lbh-form-permohonan",
      "lbh-verifikasi-sktm",
      "lbh-kronologi",
      "lbh-ringkasan-berkas",
      "lbh-kuasa-probono",
      "lbh-berita-acara-mediasi",
    ],
  },
  {
    id: "bundle-lbh-advokasi",
    institution: "lbh",
    title: "Advokasi Kebijakan & Amicus Curiae",
    description:
      "Kelengkapan laporan investigasi, kertas kebijakan (Policy Brief), Amicus Curiae, dan laporan kegiatan.",
    requiredDocIds: [
      "lbh-laporan-investigasi",
      "lbh-policy-brief",
      "lbh-amicus-curiae",
      "lbh-laporan-kegiatan",
    ],
  },
  // Audit Hukum
  {
    id: "bundle-audit-kepatuhan",
    institution: "audit",
    title: "Audit Kepatuhan Hukum Korporasi",
    description:
      "Siklus penuh audit hukum dari Surat Tugas, DRL, Kertas Kerja, Compliance Checklist, MRL, LHA, hingga Management Letter.",
    requiredDocIds: [
      "aud-engagement-letter",
      "aud-drl",
      "aud-working-paper",
      "aud-compliance-checklist",
      "aud-mrl",
      "aud-lha",
      "aud-management-letter",
      "aud-action-plan",
    ],
  },
  // Pemerintahan
  {
    id: "bundle-gov-raperda-sk",
    institution: "pemerintahan",
    title: "Penyusunan Raperda / Peraturan / SK Dinas",
    description:
      "Alur pembentukan regulasi sesuai UU 12/2011 jo. UU 13/2022 dari Naskah Akademik, Rancangan, Harmonisasi, hingga JDIH.",
    requiredDocIds: [
      "gov-naskah-akademik",
      "gov-ruu-raperda",
      "gov-harmonisasi",
      "gov-sk",
      "gov-jdih-metadata",
      "gov-lembaran-negara",
    ],
  },
  {
    id: "bundle-gov-sengketa-ptun",
    institution: "pemerintahan",
    title: "Penanganan Sengketa PTUN Instansi",
    description:
      "Kelengkapan pembelaan Pejabat TUN mencakup Surat Kuasa Instansi, Jawaban PTUN (uji 90 hari & AUPB), Daftar Bukti, dan LO.",
    requiredDocIds: [
      "gov-surat-kuasa-instansi",
      "gov-jawaban-ptun",
      "gov-daftar-bukti",
      "gov-lo-instansi",
    ],
  },
];

export function getCategoriesForInstitution(
  institution: InstitutionType | "all"
): string[] {
  const items =
    institution === "all"
      ? DOCUMENT_CATALOG
      : DOCUMENT_CATALOG.filter((d) => d.institution === institution);
  return Array.from(new Set(items.map((d) => d.category)));
}
