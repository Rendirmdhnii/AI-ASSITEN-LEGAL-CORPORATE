import {
  KURATOR_CASE_BUNDLES,
  KURATOR_DOCUMENTS,
  KURATOR_MODULES,
} from "@/lib/kurator-catalog";
import {
  NOTARIS_CASE_BUNDLES,
  NOTARIS_DOCUMENTS,
  NOTARIS_MODULES,
} from "@/lib/notaris-catalog";
import type {
  CaseBundlePreset,
  CatalogDocumentItem,
  InstitutionModuleDef,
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
      "Legalitas, tata kelola PT, kontrak, ketenagakerjaan, aset/HKI, dan kepatuhan.",
    defaultDivision: "Legal Corporate",
    reviewFocusSummary:
      "KUHPerdata, UU PT, UU Cipta Kerja, UU PDP, UU ITE, dan OSS RBA (PP 5/2021).",
  },
  {
    id: "lawfirm",
    label: "Kantor Hukum (Law Firm)",
    shortLabel: "Kantor Hukum",
    description:
      "Administrasi klien, non-litigasi, litigasi perdata/pidana, dan upaya hukum.",
    defaultDivision: "Legal Litigasi",
    reviewFocusSummary:
      "Syarat formil & materiil gugatan/eksepsi/memori (HIR/RBg, KUHAP, UU Advokat, potensi obscuur libel/error in persona).",
  },
  {
    id: "lbh",
    label: "Lembaga Bantuan Hukum (LBH)",
    shortLabel: "LBH",
    description:
      "Penerimaan perkara bahasa sederhana & rekaman suara, pendampingan, mediasi, dan advokasi.",
    defaultDivision: "Legal Litigasi",
    reviewFocusSummary:
      "UU Bantuan Hukum No. 16/2011, hak konstitusional & pembuktian pro bono, serta argumentasi HAM/kebijakan publik.",
  },
  {
    id: "audit",
    label: "Audit (termasuk Audit Hukum)",
    shortLabel: "Audit Hukum",
    description:
      "Perencanaan, kertas kerja pelaksanaan, objek pemeriksaan, dan laporan hasil audit.",
    defaultDivision: "Legal Operation",
    reviewFocusSummary:
      "Kelengkapan legalitas, identifikasi red flags / material adverse findings, kepatuhan korporasi, dan rekomendasi Management Letter.",
  },
  {
    id: "pemerintahan",
    label: "Lembaga Pemerintahan",
    shortLabel: "Pemerintahan",
    description:
      "Pembentukan peraturan, keputusan/naskah dinas, kerja sama/PBJ, perkara PTUN, dan JDIH.",
    defaultDivision: "Chief Legal Counsel",
    reviewFocusSummary:
      "Teknik penyusunan peraturan (UU 12/2011 jo. UU 13/2022), kewenangan & AUPB (UU 30/2014), UU PTUN, dan tata naskah dinas.",
  },
  {
    id: "kurator_pkpu",
    label: "Kurator & Pengurus PKPU",
    shortLabel: "Kurator & PKPU",
    description:
      "Pengurusan PKPU, pencocokan piutang, proposal perdamaian, pemberesan boedel pailit, lelang, 10 register, dan kalkulator UU No. 37/2004.",
    defaultDivision: "Legal Litigasi",
    reviewFocusSummary:
      "UU No. 37/2004 tentang Kepailitan & PKPU (batas 45/270 hari, verifikasi piutang, kuorum voting Pasal 281, pemberesan boedel, dan lelang gagal).",
  },
  {
    id: "notaris_ppat",
    label: "Notaris & PPAT",
    shortLabel: "Notaris & PPAT",
    description:
      "Konsep akta badan usaha (AHU), perjanjian/waris, akta PPAT pertanahan (AJB/APHT), jaminan fidusia, PMPJ, 7 register wajib, komparisi, & kalkulator pajak.",
    defaultDivision: "Legal Corporate",
    reviewFocusSummary:
      "UU No. 2/2014 (Perubahan UUJN), PP No. 24/2016 (PPAT), UU No. 4/1996 (Hak Tanggungan), UU No. 42/1999 (Fidusia), Permenkumham PMPJ, dan kepatuhan laporan berkala MPD/BPN/AHU.",
  },
];

export function getInstitutionProfile(id: InstitutionType): InstitutionProfile {
  return (
    INSTITUTION_PROFILES.find((p) => p.id === id) ?? INSTITUTION_PROFILES[0]
  );
}

// =========================================================================
// 24 MODUL DEDIKASI PER INSTANSI (SESUAI KONSEP BISNIS BAGIAN 3.2)
// =========================================================================
export const INSTITUTION_MODULES: InstitutionModuleDef[] = [
  // A. Perusahaan (Divisi Legal) — 6 Modul
  {
    id: "corp-legalitas",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    label: "Legalitas & Perizinan",
    description:
      "Kelola dan periksa akta pendirian, pengesahan Kemenkum, NIB/OSS, NPWP, PKKPR, lingkungan, serta PBG/SLF.",
  },
  {
    id: "corp-tatakelola",
    institution: "perusahaan",
    category: "Tata Kelola",
    label: "Tata Kelola",
    description:
      "Susun dan periksa risalah RUPS, keputusan sirkuler, keputusan Direksi/Komisaris, DPS, dan surat kuasa.",
  },
  {
    id: "corp-kontrak",
    institution: "perusahaan",
    category: "Kontrak",
    label: "Kontrak",
    description:
      "Susun draf, periksa risiko, dan bandingkan versi kontrak komersial (MoU, PKS, jual beli, sewa, pengadaan, NDA, adendum).",
    shortcut: "compare",
  },
  {
    id: "corp-ketenagakerjaan",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    label: "Ketenagakerjaan",
    description:
      "Kelola PKWT, PKWTT, Peraturan Perusahaan/PKB, Surat Peringatan, serta dokumen PHK sesuai UU Cipta Kerja & PP 35/2021.",
  },
  {
    id: "corp-aset-hki",
    institution: "perusahaan",
    category: "Aset & HKI",
    label: "Aset & HKI",
    description:
      "Kelola dan periksa dokumen resmi sertifikat tanah, BPKB, sertifikat merek, paten, serta hak cipta perusahaan.",
  },
  {
    id: "corp-kepatuhan",
    institution: "perusahaan",
    category: "Kepatuhan & Sengketa",
    label: "Kepatuhan & Sengketa",
    description:
      "Susun pendapat hukum, laporan kepatuhan, kebijakan internal, somasi, serta Legal Memo 4 perspektif.",
    shortcut: "legal_memo",
  },

  // B. Kantor Hukum (Law Firm) — 5 Modul
  {
    id: "lf-admin",
    institution: "lawfirm",
    category: "Administrasi Klien",
    label: "Administrasi Klien",
    description:
      "Perjanjian jasa hukum, surat kuasa khusus, formulir KYC, conflict check, dan invoice jasa hukum.",
  },
  {
    id: "lf-non-litigasi",
    institution: "lawfirm",
    category: "Non-Litigasi",
    label: "Non-Litigasi",
    description:
      "Legal Opinion, Legal Memorandum (IRAC + 4 Perspektif), laporan LDD, draf kontrak, somasi, dan akta perdamaian.",
    shortcut: "legal_memo",
  },
  {
    id: "lf-perdata",
    institution: "lawfirm",
    category: "Perdata",
    label: "Perdata",
    description:
      "Gugatan/permohonan, jawaban, replik, duplik, daftar bukti tertulis, dan kesimpulan perdata.",
  },
  {
    id: "lf-pidana",
    institution: "lawfirm",
    category: "Pidana",
    label: "Pidana",
    description:
      "Laporan/pengaduan, penangguhan penahanan, praperadilan, eksepsi, pleidoi, dan duplik pidana.",
  },
  {
    id: "lf-upaya-hukum",
    institution: "lawfirm",
    category: "Upaya Hukum",
    label: "Upaya Hukum",
    description:
      "Memori & kontra memori banding, memori & kontra memori kasasi, serta permohonan Peninjauan Kembali (PK).",
  },

  // C. Lembaga Bantuan Hukum (LBH) — 4 Modul
  {
    id: "lbh-penerimaan",
    institution: "lbh",
    category: "Penerimaan Perkara",
    label: "Penerimaan Perkara",
    description:
      "Formulir bahasa sederhana, rekam/upload VN, verifikasi KTP/KK & SKTM, kronologi terstruktur, dan dokumen perkara.",
    shortcut: "lbh_intake",
  },
  {
    id: "lbh-pendampingan",
    institution: "lbh",
    category: "Pendampingan",
    label: "Pendampingan",
    description:
      "Surat kuasa khusus pro bono, catatan konsultasi, serta berkas litigasi sesuai jenis perkara.",
  },
  {
    id: "lbh-non-litigasi",
    institution: "lbh",
    category: "Non-Litigasi",
    label: "Non-Litigasi",
    description:
      "Materi penyuluhan hukum, catatan mediasi, laporan investigasi kasus, dan pendampingan di luar pengadilan.",
  },
  {
    id: "lbh-advokasi",
    institution: "lbh",
    category: "Advokasi & Pelaporan",
    label: "Advokasi & Pelaporan",
    description:
      "Policy brief, amicus curiae, laporan kegiatan bantuan hukum, dan pertanggungjawaban dana.",
  },

  // D. Audit (termasuk Audit Hukum) — 4 Modul
  {
    id: "aud-perencanaan",
    institution: "audit",
    category: "Perencanaan",
    label: "Perencanaan",
    description:
      "Surat tugas / engagement letter, rencana & program audit, serta daftar permintaan dokumen (DRL).",
  },
  {
    id: "aud-pelaksanaan",
    institution: "audit",
    category: "Pelaksanaan",
    label: "Pelaksanaan",
    description:
      "Kertas kerja audit, daftar periksa kepatuhan, notulen wawancara, BAP lapangan, dan surat representasi manajemen.",
  },
  {
    id: "aud-objek",
    institution: "audit",
    category: "Objek yang Diperiksa",
    label: "Objek yang Diperiksa",
    description:
      "Kelola dan periksa dokumen sumber auditee: akta, izin, kontrak, ketenagakerjaan, aset, pajak, dan daftar perkara.",
  },
  {
    id: "aud-hasil",
    institution: "audit",
    category: "Hasil Audit",
    label: "Hasil Audit",
    description:
      "Generator daftar temuan, analisis risiko, Laporan Hasil Audit (LHA), Management Letter, dan Rencana Tindak Lanjut.",
    shortcut: "audit_lha",
  },

  // E. Lembaga Pemerintahan — 5 Modul
  {
    id: "gov-peraturan",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    label: "Pembentukan Peraturan",
    description:
      "Naskah Akademik, RUU/Raperda, PP, Perpres, Permen, Perkada, dan dokumen harmonisasi sesuai UU 12/2011.",
  },
  {
    id: "gov-naskah-dinas",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    label: "Keputusan & Naskah Dinas",
    description:
      "Surat Keputusan (SK), Surat Edaran (SE), Instruksi, Surat Tugas, dan Nota Dinas sesuai UU 30/2014.",
  },
  {
    id: "gov-kerjasama",
    institution: "pemerintahan",
    category: "Kerja Sama & Pengadaan",
    label: "Kerja Sama & Pengadaan",
    description:
      "Nota Kesepahaman antar-instansi, Perjanjian Kerja Sama, serta Kontrak Pengadaan Barang/Jasa Pemerintah.",
  },
  {
    id: "gov-perkara",
    institution: "pemerintahan",
    category: "Penanganan Perkara",
    label: "Penanganan Perkara",
    description:
      "Surat kuasa instansi, jawaban gugatan/PTUN (uji 90 hari & AUPB), daftar bukti, dan pendapat hukum.",
  },
  {
    id: "gov-jdih",
    institution: "pemerintahan",
    category: "Dokumentasi JDIH",
    label: "Dokumentasi JDIH",
    description:
      "Kelola dan periksa publikasi JDIH, Lembaran Negara/Daerah, serta Berita Negara/Daerah resmi.",
  },
  ...KURATOR_MODULES,
  ...NOTARIS_MODULES,
];

export function getModulesForInstitution(
  institution: InstitutionType
): InstitutionModuleDef[] {
  return INSTITUTION_MODULES.filter((m) => m.institution === institution);
}

export function getModuleById(
  moduleId: string
): InstitutionModuleDef | undefined {
  return INSTITUTION_MODULES.find((m) => m.id === moduleId);
}

export function getDefaultModuleForInstitution(
  institution: InstitutionType
): InstitutionModuleDef {
  return (
    INSTITUTION_MODULES.find((m) => m.institution === institution) ??
    INSTITUTION_MODULES[0]
  );
}

// =========================================================================
// KATALOG DOKUMEN LENGKAP (100% SESUAI 5 INSTANSI & 24 MODUL)
// =========================================================================
export const DOCUMENT_CATALOG: CatalogDocumentItem[] = [
  // -----------------------------------------------------------------------
  // A. PERUSAHAAN (DIVISI LEGAL)
  // -----------------------------------------------------------------------
  // 1. Legalitas & Perizinan (9 dokumen — SEMUA manage_and_check_only)
  {
    id: "corp-akta-pendirian",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Akta Pendirian & Perubahannya",
    shortDesc:
      "Akta notaris pendirian PT beserta seluruh akta perubahan anggaran dasar dan susunan organ PT.",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Akta Notaris: Komparisi, Anggaran Dasar (Maksud/Tujuan KBLI, Modal, Direksi/Komisaris, RUPS) sesuai UU PT No. 40/2007.",
  },
  {
    id: "corp-pengesahan-kemenkum",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Pengesahan Kementerian Hukum",
    shortDesc:
      "SK Pengesahan Badan Hukum dan Surat Penerimaan Pemberitahuan Perubahan Data Perseroan (SABH).",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "SK Pengesahan Kementerian Hukum RI (AHU) terkait status badan hukum PT dan persetujuan/pemberitahuan perubahan AD.",
  },
  {
    id: "corp-anggaran-dasar",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Anggaran Dasar",
    shortDesc:
      "Naskah kompilasi Anggaran Dasar perseroan yang berlaku terakhir (kewenangan Direksi, batasan RUPS/Komisaris).",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Pasal-pasal Anggaran Dasar PT: maksud dan tujuan, permodalan, kuorum RUPS, serta pembatasan kewenangan Direksi.",
  },
  {
    id: "corp-nib-oss",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "NIB / OSS",
    shortDesc:
      "Nomor Induk Berusaha yang diterbitkan melalui sistem OSS RBA beserta daftar KBLI resmi.",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Dokumen NIB terbitan OSS RBA (PP 5/2021): identitas pelaku usaha, KBLI, skala usaha, dan tingkat risiko.",
  },
  {
    id: "corp-sertifikat-standar",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Sertifikat Standar / Izin Usaha",
    shortDesc:
      "Sertifikat Standar terverifikasi atau Izin Usaha sektoral sesuai tingkat risiko KBLI.",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Sertifikat Standar / Izin Usaha OSS RBA beserta status verifikasi pemenuhan komitmen instansi teknis.",
  },
  {
    id: "corp-npwp",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "NPWP",
    shortDesc:
      "Nomor Pokok Wajib Pajak Badan dan Surat Keterangan Terdaftar (SKT) / SPPKP dari DJP.",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Kartu/Dokumen NPWP Badan, SKT, dan status Pengusaha Kena Pajak (PKP) yang diterbitkan Direktorat Jenderal Pajak.",
  },
  {
    id: "corp-pkkpr",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "PKKPR",
    shortDesc:
      "Persetujuan Kesesuaian Kegiatan Pemanfaatan Ruang sebagai persyaratan dasar perizinan berusaha.",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Dokumen PKKPR/KKPR terbitan OSS/Kementerian ATR/BPN yang memuat koordinat lokasi dan kesesuaian tata ruang.",
  },
  {
    id: "corp-persetujuan-lingkungan",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "Persetujuan Lingkungan",
    shortDesc:
      "SPPL, PKPLH (UKL-UPL), atau SKKL (AMDAL) resmi dari instansi lingkungan hidup.",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Dokumen Persetujuan Lingkungan (AMDAL/UKL-UPL/SPPL) sesuai PP No. 22 Tahun 2021.",
  },
  {
    id: "corp-pbg-slf",
    institution: "perusahaan",
    category: "Legalitas & Perizinan",
    name: "PBG / SLF",
    shortDesc:
      "Persetujuan Bangunan Gedung (PBG) dan Sertifikat Laik Fungsi (SLF) fasilitas usaha.",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Dokumen PBG dan SLF resmi pemerintah daerah beserta masa berlaku kelaikan fungsi gedung.",
  },

  // 2. Tata Kelola (5 dokumen — SEMUA draft_and_check)
  {
    id: "corp-risalah-rups",
    institution: "perusahaan",
    category: "Tata Kelola",
    name: "Risalah & Keputusan RUPS",
    shortDesc:
      "Risalah resmi RUPS Tahunan atau RUPS Luar Biasa lengkap dengan perhitungan kuorum.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Judul Risalah RUPS, Waktu & Tempat, Kehadiran & Kuorum (UU PT), Mata Acara, Pembahasan, Keputusan Rapat, dan Tanda Tangan Pimpinan Rapat.",
  },
  {
    id: "corp-keputusan-sirkuler",
    institution: "perusahaan",
    category: "Tata Kelola",
    name: "Keputusan Sirkuler",
    shortDesc:
      "Keputusan mengikat di luar RUPS (Pasal 91 UU PT) yang ditandatangani seluruh pemegang saham.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Judul Keputusan Sirkuler Pengganti RUPS (Pasal 91 UU PT), Identitas Seluruh Pemegang Saham, Konsiderans, Diktum Keputusan, Kuasa Pernyataan Notaris, dan Tanda Tangan.",
  },
  {
    id: "corp-keputusan-direksi-komisaris",
    institution: "perusahaan",
    category: "Tata Kelola",
    name: "Keputusan Direksi / Dewan Komisaris",
    shortDesc:
      "Surat Keputusan Direksi atau Persetujuan Tertulis Dewan Komisaris sesuai Anggaran Dasar.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Kop PT, Nomor SK, Menimbang, Mengingat (AD & UU PT), Memutuskan/Menetapkan, Tanggal Berlaku, dan Tanda Tangan Direksi/Komisaris.",
  },
  {
    id: "corp-dps",
    institution: "perusahaan",
    category: "Tata Kelola",
    name: "Daftar Pemegang Saham",
    shortDesc:
      "Buku Daftar Pemegang Saham (DPS) resmi perseroan sesuai Pasal 50 UU PT.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Identitas Perseroan, Struktur Modal, Tabel Pemegang Saham (Nama, Alamat, Jumlah Saham, Nilai Nominal, Persentase, Catatan Gadai/Fidusia), dan Pengesahan Direksi.",
  },
  {
    id: "corp-surat-kuasa-direksi",
    institution: "perusahaan",
    category: "Tata Kelola",
    name: "Surat Kuasa",
    shortDesc:
      "Pemberian kuasa tertulis dari Direksi untuk tindakan hukum atau operasional tertentu.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Judul Surat Kuasa, Identitas Pemberi Kuasa (Direksi), Identitas Penerima Kuasa, Ruang Lingkup Kuasa Khusus, Hak Substitusi, Masa Berlaku, dan Tanda Tangan Bermeterai.",
  },

  // 3. Kontrak (7 dokumen — SEMUA draft_and_check)
  {
    id: "corp-mou",
    institution: "perusahaan",
    category: "Kontrak",
    name: "MoU",
    shortDesc:
      "Nota Kesepahaman awal kerja sama strategis sebelum penandatanganan perjanjian definitif.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Judul & Nomor MoU, Komparisi, Premis, Maksud & Tujuan, Ruang Lingkup, Sifat Mengikat/Tidak Mengikat, Kerahasiaan, Jangka Waktu, Korespondensi, dan Tanda Tangan.",
  },
  {
    id: "corp-pks",
    institution: "perusahaan",
    category: "Kontrak",
    name: "Perjanjian Kerja Sama",
    shortDesc:
      "Perjanjian kemitraan bisnis, distribusi, atau bagi hasil antar badan usaha.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Judul & Nomor PKS, Komparisi, Premis, Definisi, Ruang Lingkup, Hak & Kewajiban, Nilai & Skema Pembayaran/Bagi Hasil, Jangka Waktu, Kerahasiaan & UU PDP, HKI, Liability Cap, Force Majeure, Pengakhiran, Sengketa, dan Tanda Tangan.",
  },
  {
    id: "corp-jual-beli",
    institution: "perusahaan",
    category: "Kontrak",
    name: "Perjanjian Jual Beli",
    shortDesc:
      "Perjanjian jual beli barang, aset, atau komoditas korporasi.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi Penjual & Pembeli, Objek & Spesifikasi Barang, Harga & Pajak, Penyerahan & Peralihan Risiko, Jaminan Cacat Tersembunyi, Wanprestasi, Force Majeure, Sengketa, dan Tanda Tangan.",
  },
  {
    id: "corp-sewa",
    institution: "perusahaan",
    category: "Kontrak",
    name: "Perjanjian Sewa",
    shortDesc:
      "Perjanjian sewa menyewa ruang kantor, gudang, atau peralatan operasional.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Objek Sewa, Jangka Waktu & Perpanjangan, Uang Sewa & Deposit, Pemeliharaan, Larangan Sub-sewa, Pengakhiran & Pengosongan, dan Tanda Tangan.",
  },
  {
    id: "corp-vendor-msa",
    institution: "perusahaan",
    category: "Kontrak",
    name: "Perjanjian Pengadaan",
    shortDesc:
      "Perjanjian induk pengadaan barang/jasa/vendor (MSA) dengan SLA, HKI, UU PDP, dan liability cap.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Ruang Lingkup & SLA, Biaya & Termin, HKI Hasil Pekerjaan, Pelindungan Data Pribadi (UU PDP), Batasan Tanggung Jawab, Pemutusan (30 hari + cure period), Force Majeure, Sengketa, dan Tanda Tangan.",
  },
  {
    id: "corp-nda",
    institution: "perusahaan",
    category: "Kontrak",
    name: "NDA",
    shortDesc:
      "Perjanjian Kerahasiaan (Mutual / One-Way) dengan pengecualian baku dan durasi proporsional.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Definisi Informasi Rahasia & Pengecualian Baku, Kewajiban Perlindungan, Data Pribadi, Pengembalian/Pemusnahan, Jangka Waktu, Ganti Rugi Proporsional, Sengketa, dan Tanda Tangan.",
  },
  {
    id: "corp-adendum",
    institution: "perusahaan",
    category: "Kontrak",
    name: "Adendum",
    shortDesc:
      "Perubahan, penambahan, atau perpanjangan klausul atas perjanjian induk yang sedang berjalan.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Judul Adendum, Komparisi, Premis Merujuk Perjanjian Induk (Nomor & Tanggal), Pasal Perubahan (Semula vs Menjadi), Keberlakuan Ketentuan Lain, Tanggal Efektif, dan Tanda Tangan.",
  },

  // 4. Ketenagakerjaan (5 dokumen — SEMUA draft_and_check)
  {
    id: "corp-pkwt",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "PKWT",
    shortDesc:
      "Perjanjian Kerja Waktu Tertentu sesuai UU Cipta Kerja & PP No. 35/2021 termasuk uang kompensasi.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi Pengusaha & Pekerja, Jabatan & Lokasi, Jangka Waktu (maks 5 tahun), Upah & Tunjangan, Waktu Kerja & Cuti, Kerahasiaan, Uang Kompensasi PKWT (PP 35/2021), Pengakhiran, dan Tanda Tangan.",
  },
  {
    id: "corp-pkwtt",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "PKWTT",
    shortDesc:
      "Perjanjian Kerja Waktu Tidak Tertentu untuk karyawan tetap lengkap dengan masa percobaan maks 3 bulan.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Jabatan & Uraian Tugas, Masa Percobaan (maks 3 bulan), Upah & BPJS, Tata Tertib & Kerahasiaan, Benturan Kepentingan, Pengakhiran sesuai UU Ketenagakerjaan, dan Tanda Tangan.",
  },
  {
    id: "corp-pp-pkb",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "Peraturan Perusahaan / PKB",
    shortDesc:
      "Draf pokok Peraturan Perusahaan atau Perjanjian Kerja Bersama untuk pengesahan Disnaker.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "BAB I Ketentuan Umum, BAB II Hubungan Kerja, BAB III Hari & Waktu Kerja, BAB IV Pengupahan & Kesejahteraan, BAB V Tata Tertib & Sanksi Disiplin, BAB VI Penyelesaian Keluh Kesah & PHK.",
  },
  {
    id: "corp-sp",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "Surat Peringatan",
    shortDesc:
      "Surat peringatan pelanggaran disiplin karyawan (SP 1 / SP 2 / SP 3) dengan masa berlaku 6 bulan.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Perusahaan, Nomor Surat, Identitas Karyawan, Uraian Pelanggaran & Pasal PP/PKB, Status SP (1/2/3), Masa Berlaku (6 bulan), Konsekuensi, dan Tanda Tangan HR & Tanda Terima.",
  },
  {
    id: "corp-phk-pb",
    institution: "perusahaan",
    category: "Ketenagakerjaan",
    name: "Dokumen PHK",
    shortDesc:
      "Pemberitahuan PHK 14 hari kerja dan Perjanjian Bersama hak pesangon sesuai PP 35/2021.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Alasan & Tanggal Efektif PHK, Rincian Perhitungan Pesangon/UPMK/UPH (PP 35/2021), Jadwal Pembayaran, Pelepasan Tuntutan (Acquit et de Charge), Pendaftaran ke PHI, dan Tanda Tangan.",
  },

  // 5. Aset & HKI (5 dokumen — SEMUA manage_and_check_only)
  {
    id: "corp-sertifikat-tanah",
    institution: "perusahaan",
    category: "Aset & HKI",
    name: "Sertifikat Tanah",
    shortDesc:
      "Sertifikat SHM, HGB, atau Hak Pakai resmi dari BPN beserta catatan pembebanan hak tanggungan.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Dokumen resmi Sertifikat Tanah BPN: jenis hak, nomor sertifikat, luas, pemegang hak, masa berlaku HGB, dan status beban/sengketa.",
  },
  {
    id: "corp-bpkb",
    institution: "perusahaan",
    category: "Aset & HKI",
    name: "BPKB",
    shortDesc:
      "Buku Pemilik Kendaraan Bermotor atas nama perusahaan beserta status jaminan fidusia.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Dokumen resmi BPKB Kepolisian RI: identitas kendaraan, nomor rangka/mesin, pemegang hak, dan status jaminan.",
  },
  {
    id: "corp-sertifikat-merek",
    institution: "perusahaan",
    category: "Aset & HKI",
    name: "Sertifikat Merek",
    shortDesc:
      "Sertifikat pendaftaran merek dagang/jasa dari DJKI Kemenkum (masa berlaku 10 tahun & perpanjangan).",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Sertifikat Merek DJKI: nomor pendaftaran, kelas barang/jasa, pemilik merek, tanggal penerimaan, dan batas perpanjangan 10 tahun.",
  },
  {
    id: "corp-paten",
    institution: "perusahaan",
    category: "Aset & HKI",
    name: "Paten",
    shortDesc:
      "Sertifikat Paten atau Paten Sederhana terbitan DJKI termasuk jadwal pembayaran biaya tahunan (annuity).",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Sertifikat Paten DJKI: nomor paten, judul invensi, pemegang paten, masa perlindungan, dan kepatuhan biaya tahunan.",
  },
  {
    id: "corp-hak-cipta",
    institution: "perusahaan",
    category: "Aset & HKI",
    name: "Hak Cipta",
    shortDesc:
      "Surat Pencatatan Ciptaan resmi dari DJKI atas perangkat lunak, karya tulis, desain, atau aset kreatif.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Surat Pencatatan Ciptaan DJKI: nomor pencatatan, jenis ciptaan, pencipta, pemegang hak cipta, dan tanggal pengumuman pertama.",
  },

  // 6. Kepatuhan & Sengketa (4 dokumen — SEMUA draft_and_check)
  {
    id: "corp-pendapat-hukum-internal",
    institution: "perusahaan",
    category: "Kepatuhan & Sengketa",
    name: "Pendapat Hukum",
    shortDesc:
      "Analisis hukum internal bagi Direksi atas rencana transaksi, risiko regulasi, atau kebijakan bisnis.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Header Memo, Latar Belakang & Fakta, Rumusan Isu Hukum, Dasar Hukum Positif RI, Analisis Risiko, Kesimpulan & Rekomendasi Direksi, dan Disclaimer.",
  },
  {
    id: "corp-compliance-report",
    institution: "perusahaan",
    category: "Kepatuhan & Sengketa",
    name: "Laporan Kepatuhan",
    shortDesc:
      "Laporan berkala status kepatuhan regulasi, perizinan OSS, dan pelindungan data pribadi perusahaan.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Ringkasan Eksekutif, Periode Pelaporan, Matriks Status Kepatuhan per Regulasi, Temuan Gap & Risiko, Remediation Plan, dan Pengesahan.",
  },
  {
    id: "corp-sop-legal",
    institution: "perusahaan",
    category: "Kepatuhan & Sengketa",
    name: "Kebijakan Internal",
    shortDesc:
      "Kebijakan internal / SOP peninjauan kontrak, pelindungan data pribadi (UU PDP), atau tata kelola anti-suap.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Header SOP (Nomor, Versi, Tanggal Berlaku), Tujuan & Ruang Lingkup, Definisi, Dasar Hukum, Prosedur & Alur Persetujuan, Tanggung Jawab, Sanksi, dan Pengesahan.",
  },
  {
    id: "corp-somasi",
    institution: "perusahaan",
    category: "Kepatuhan & Sengketa",
    name: "Somasi",
    shortDesc:
      "Surat teguran hukum resmi (ingebrekestelling) atas wanprestasi mitra, vendor, atau debitur.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Kop Perusahaan, Nomor & Perihal Somasi I/II/Terakhir, Pihak Dituju, Fakta Wanprestasi (Pasal 1243 KUHPerdata), Tuntutan & Tenggat Waktu, Peringatan Upaya Hukum, dan Tanda Tangan.",
  },

  // -----------------------------------------------------------------------
  // B. KANTOR HUKUM (LAW FIRM)
  // -----------------------------------------------------------------------
  // 1. Administrasi Klien (5 dokumen — SEMUA draft_and_check)
  {
    id: "lf-engagement-retainer",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Perjanjian Jasa Hukum",
    shortDesc:
      "Surat penunjukan & perjanjian layanan advokat (engagement letter / retainer / per perkara).",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi Kantor Hukum & Klien, Ruang Lingkup Layanan, Struktur Biaya (Retainer/Hourly/Success Fee & Disbursement), Kerahasiaan (UU Advokat No. 18/2003), Conflict of Interest, Pengakhiran, dan Tanda Tangan.",
  },
  {
    id: "lf-surat-kuasa-khusus",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Surat Kuasa Khusus",
    shortDesc:
      "Surat kuasa khusus beracara di pengadilan atau instansi sesuai SEMA & HIR.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "SURAT KUASA KHUSUS, Identitas Pemberi Kuasa, Identitas Para Advokat Penerima Kuasa, Khusus (objek perkara, pihak lawan, pengadilan tujuan secara spesifik), Kewenangan, Hak Substitusi & Retensi, dan Tanda Tangan Bermeterai.",
  },
  {
    id: "lf-kyc",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Formulir Identitas Klien",
    shortDesc:
      "Formulir KYC / Prinsip Mengenali Pengguna Jasa (PMPJ) dan verifikasi beneficial owner.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Data Identitas Klien (Perorangan/Korporasi), Pemilik Manfaat (Beneficial Owner), Sumber Dana & Tujuan Transaksi, Verifikasi Dokumen Legalitas, Penilaian Risiko TPPU, dan Pernyataan Klien.",
  },
  {
    id: "lf-conflict-check",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Pemeriksaan Benturan Kepentingan",
    shortDesc:
      "Formulir conflict check sebelum menerima mandat klien baru sesuai Kode Etik Advokat.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Nama Calon Klien & Afiliasi, Pihak Lawan, Uraian Perkara, Hasil Penelusuran Basis Data Klien, Kesimpulan (Clear / Waiver Required / Declined), dan Persetujuan Managing Partner.",
  },
  {
    id: "lf-invoice",
    institution: "lawfirm",
    category: "Administrasi Klien",
    name: "Invoice",
    shortDesc:
      "Rincian tagihan jasa hukum, timesheet, PPN/PPh 23, dan biaya operasional perkara (disbursement).",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Kantor Hukum, Nomor & Tanggal Invoice, Ditujukan Kepada, Rincian Jasa Hukum & Disbursement, Subtotal, Pajak, Total Tagihan, Rekening Pembayaran, dan Tanda Tangan.",
  },

  // 2. Non-Litigasi (6 dokumen — SEMUA draft_and_check)
  {
    id: "lf-legal-opinion",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Legal Opinion",
    shortDesc:
      "Pendapat hukum formal tertulis dari advokat berlisensi untuk transaksi korporasi atau sengketa.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Kantor Hukum, Penerima LO, Latar Belakang & Dokumen Diperiksa, Asumsi & Kualifikasi, Isu Hukum, Dasar Hukum Positif RI, Analisis Mendalam, Kesimpulan & Rekomendasi, dan Tanda Tangan Partner.",
  },
  {
    id: "lf-legal-memo",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Legal Memorandum",
    shortDesc:
      "Memorandum hukum berformat IRAC untuk panduan strategi hukum klien.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Header Memo (Kepada, Dari, Tanggal, Perihal), Ringkasan Eksekutif, Issue, Rule, Application, Conclusion, dan Langkah Tindak Lanjut.",
  },
  {
    id: "lf-ldd-report",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Laporan Legal Due Diligence",
    shortDesc:
      "Laporan uji tuntas hukum korporasi untuk M&A, investasi, atau pembiayaan.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Ringkasan Eksekutif & Red Flags, Ruang Lingkup & Metodologi, Bab I Anggaran Dasar, Bab II Perizinan, Bab III Aset, Bab IV Kontrak Material, Bab V Ketenagakerjaan, Bab VI Sengketa, dan Rekomendasi Conditions Precedent.",
  },
  {
    id: "lf-kontrak-komersial",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Draf Kontrak",
    shortDesc:
      "Penyusunan perjanjian bisnis kustom berstandar firma hukum.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Premis, Definisi, Objek & Ruang Lingkup, Harga & Pembayaran, Representations & Warranties, Covenants, Indemnification, Force Majeure, Pengakhiran, Sengketa, dan Tanda Tangan.",
  },
  {
    id: "lf-somasi-jawaban",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Somasi & Jawabannya",
    shortDesc:
      "Surat teguran hukum oleh kuasa hukum atau tanggapan resmi atas somasi pihak lawan.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Kop Kantor Hukum, Dasar Kuasa Khusus, Kronologi & Bantahan/Tuntutan Hukum, Rujukan Pasal KUHPerdata/Regulasi, Tenggat Waktu / Usulan Musyawarah, dan Tanda Tangan Kuasa Hukum.",
  },
  {
    id: "lf-akta-perdamaian",
    institution: "lawfirm",
    category: "Non-Litigasi",
    name: "Akta Perdamaian",
    shortDesc:
      "Kesepakatan perdamaian (dading) mengakhiri sengketa sesuai Pasal 1851 KUHPerdata.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi Para Pihak, Premis Sengketa/Perkara, Kesepakatan Penyelesaian & Kompensasi, Jadwal Pelaksanaan, Pencabutan Gugatan/Laporan, Pelepasan Tuntutan Timbal Balik, dan Tanda Tangan.",
  },

  // 3. Perdata (6 dokumen — SEMUA draft_and_check)
  {
    id: "lf-gugatan-perdata",
    institution: "lawfirm",
    category: "Perdata",
    name: "Gugatan / Permohonan",
    shortDesc:
      "Surat gugatan wanprestasi/PMH atau permohonan perdata lengkap dengan posita dan petitum.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua PN, Identitas Penggugat & Kuasa, Identitas Tergugat/Turut Tergugat, Posita (Fakta & Dasar Hukum), Provisi/Sita Jaminan, Petitum (Primair & Subsidair), dan Tanda Tangan Advokat.",
  },
  {
    id: "lf-jawaban-tergugat",
    institution: "lawfirm",
    category: "Perdata",
    name: "Jawaban",
    shortDesc:
      "Jawaban Tergugat mencakup Eksepsi, Pokok Perkara, dan Rekonvensi.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, I. Dalam Eksepsi (Kompetensi/Obscuur Libel/Error in Persona), II. Dalam Pokok Perkara, III. Dalam Rekonvensi (opsional), Petitum, dan Tanda Tangan.",
  },
  {
    id: "lf-replik",
    institution: "lawfirm",
    category: "Perdata",
    name: "Replik",
    shortDesc:
      "Tanggapan Penggugat atas Eksepsi dan Jawaban Tergugat.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Tanggapan Menolak Eksepsi, Penegasan Dalil Gugatan dalam Pokok Perkara, Tanggapan Rekonvensi, Petitum, dan Tanda Tangan.",
  },
  {
    id: "lf-duplik-perdata",
    institution: "lawfirm",
    category: "Perdata",
    name: "Duplik",
    shortDesc:
      "Tanggapan akhir Tergugat terhadap Replik Penggugat sebelum tahap pembuktian.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Penguatan Dalil Eksepsi, Bantahan Terhadap Replik, Penguatan Rekonvensi, Petitum, dan Tanda Tangan.",
  },
  {
    id: "lf-daftar-bukti",
    institution: "lawfirm",
    category: "Perdata",
    name: "Daftar Bukti",
    shortDesc:
      "Daftar bukti surat (P-1/T-1 dst.) dilengkapi penjelasan maksud pembuktian.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Pengantar (Pasal 164 HIR / Pasal 5 UU ITE), Tabel Daftar Bukti (Kode, Nama Dokumen, Asli/Fotokopi, Hal yang Dibuktikan), dan Tanda Tangan.",
  },
  {
    id: "lf-kesimpulan-perdata",
    institution: "lawfirm",
    category: "Perdata",
    name: "Kesimpulan",
    shortDesc:
      "Kesimpulan akhir merangkum dalil, bukti surat, saksi/ahli, dan petitum.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Pendahuluan, Fakta Hukum Persidangan, Analisis Yuridis atas Eksepsi & Pokok Perkara, Kesimpulan & Permohonan Putusan, dan Tanda Tangan.",
  },

  // 4. Pidana (6 dokumen — SEMUA draft_and_check)
  {
    id: "lf-laporan-polisi",
    institution: "lawfirm",
    category: "Pidana",
    name: "Laporan / Pengaduan",
    shortDesc:
      "Surat pengaduan dugaan tindak pidana korporasi, penipuan, atau penggelapan ke Kepolisian.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Pejabat Kepolisian, Identitas Pelapor & Kuasa, Identitas Terlapor, Kronologi (Locus & Tempus Delicti), Dugaan Pasal Pidana, Bukti Awal & Saksi, Permohonan Penyelidikan, dan Tanda Tangan.",
  },
  {
    id: "lf-penangguhan-penahanan",
    institution: "lawfirm",
    category: "Pidana",
    name: "Permohonan Penangguhan Penahanan",
    shortDesc:
      "Permohonan penangguhan atau pengalihan jenis penahanan beserta penjamin (Pasal 31 KUHAP).",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Penyidik/JPU/Majelis Hakim, Identitas Tersangka/Terdakwa, Alasan Subjektif & Objektif, Pernyataan Penjamin, Permohonan, dan Tanda Tangan.",
  },
  {
    id: "lf-praperadilan",
    institution: "lawfirm",
    category: "Pidana",
    name: "Praperadilan",
    shortDesc:
      "Permohonan uji keabsahan penangkapan, penahanan, penetapan tersangka, atau SP3.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua PN, Identitas Pemohon & Termohon, Kewenangan Praperadilan (Pasal 77 KUHAP jo. Putusan MK), Fakta & Cacat Prosedur, Petitum Praperadilan, dan Tanda Tangan.",
  },
  {
    id: "lf-eksepsi-pidana",
    institution: "lawfirm",
    category: "Pidana",
    name: "Eksepsi",
    shortDesc:
      "Nota keberatan atas surat dakwaan JPU sesuai Pasal 156 & Pasal 143 ayat (2) KUHAP.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara & Terdakwa, Pendahuluan, Keberatan Kewenangan / Dakwaan Tidak Dapat Diterima / Dakwaan Batal Demi Hukum, Permohonan Putusan Sela, dan Tanda Tangan.",
  },
  {
    id: "lf-pleidoi",
    institution: "lawfirm",
    category: "Pidana",
    name: "Pleidoi",
    shortDesc:
      "Nota pembelaan terdakwa menanggapi surat tuntutan JPU (Requisitoir).",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Pendahuluan, Fakta Persidangan, Analisis Unsur Pasal Dakwaan (Pasal 183–184 KUHAP), Pertimbangan Keringanan/Pembebasan, Permohonan (Vrijspraak / Ontslag), dan Tanda Tangan.",
  },
  {
    id: "lf-duplik-pidana",
    institution: "lawfirm",
    category: "Pidana",
    name: "Duplik Pidana",
    shortDesc:
      "Tanggapan penasihat hukum terhadap Replik Penuntut Umum.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Tanggapan atas Replik JPU, Penegasan Argumentasi Pleidoi, Permohonan Putusan Majelis Hakim, dan Tanda Tangan.",
  },

  // 5. Upaya Hukum (3 dokumen — SEMUA draft_and_check)
  {
    id: "lf-memori-banding",
    institution: "lawfirm",
    category: "Upaya Hukum",
    name: "Memori & Kontra Memori Banding",
    shortDesc:
      "Keberatan atau tanggapan atas putusan Pengadilan Negeri ke Pengadilan Tinggi.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua PT melalui Ketua PN, Identitas Pembanding & Terbanding, Tenggang Waktu 14 Hari, Kutipan Amar Putusan PN, Keberatan atas Judex Facti, Petitum, dan Tanda Tangan.",
  },
  {
    id: "lf-memori-kasasi",
    institution: "lawfirm",
    category: "Upaya Hukum",
    name: "Memori & Kontra Memori Kasasi",
    shortDesc:
      "Alasan kasasi ke Mahkamah Agung atas salah penerapan hukum atau melampaui wewenang.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua MA melalui Ketua PN, Syarat Formil & Tenggang Waktu 14 Hari, Alasan Kasasi (Pasal 30 UU MA), Petitum Kasasi, dan Tanda Tangan.",
  },
  {
    id: "lf-pk",
    institution: "lawfirm",
    category: "Upaya Hukum",
    name: "Permohonan Peninjauan Kembali",
    shortDesc:
      "Upaya hukum luar biasa (PK) ke MA berdasarkan novum atau kekhilafan nyata hakim.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Ketua MA RI, Identitas Pemohon PK, Syarat Formil & Alasan PK (Novum dengan Berita Acara Sumpah / Kekhilafan Nyata Hakim), Analisis Yuridis, Petitum PK, dan Tanda Tangan.",
  },

  // -----------------------------------------------------------------------
  // C. LEMBAGA BANTUAN HUKUM (LBH)
  // -----------------------------------------------------------------------
  // 1. Penerimaan Perkara (5 dokumen: 2 draft_and_check, 3 manage_and_check_only)
  {
    id: "lbh-form-permohonan",
    institution: "lbh",
    category: "Penerimaan Perkara",
    name: "Formulir Permohonan Bantuan Hukum",
    shortDesc:
      "Formulir penerimaan pemohon bantuan hukum gratis sesuai UU No. 16/2011.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop LBH, Nomor Registrasi, Data Pemohon, Jenis Perkara, Ringkasan Masalah, Status SKTM/DTKS, Pernyataan Kebenaran Data, dan Tanda Tangan Pemohon & Petugas.",
  },
  {
    id: "lbh-ktp-kk",
    institution: "lbh",
    category: "Penerimaan Perkara",
    name: "KTP / KK",
    shortDesc:
      "Salinan Kartu Tanda Penduduk (KTP) dan Kartu Keluarga (KK) pemohon bantuan hukum.",
    mode: "manage_and_check_only",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Dokumen kependudukan resmi terbitan Dukcapil sebagai identitas pemohon bantuan hukum.",
  },
  {
    id: "lbh-verifikasi-sktm",
    institution: "lbh",
    category: "Penerimaan Perkara",
    name: "SKTM / Bukti Tidak Mampu",
    shortDesc:
      "Surat Keterangan Tidak Mampu dari Lurah/Kepala Desa atau kartu DTKS/BPJS PBI sesuai UU 16/2011.",
    mode: "manage_and_check_only",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Dokumen resmi pembuktian kategori orang atau kelompok orang miskin sesuai Pasal 14 UU No. 16/2011.",
  },
  {
    id: "lbh-kronologi",
    institution: "lbh",
    category: "Penerimaan Perkara",
    name: "Kronologi",
    shortDesc:
      "Dokumentasi kronologi kejadian terstruktur berbasis tanggal, pihak, dan bukti pendukung.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Identitas Pemohon & Para Pihak, Ringkasan Kasus, Tabel Kronologi Peristiwa (Tanggal, Kejadian, Pihak Terlibat, Bukti), Kerugian, dan Harapan Pemohon.",
  },
  {
    id: "lbh-dokumen-perkara",
    institution: "lbh",
    category: "Penerimaan Perkara",
    name: "Dokumen Perkara",
    shortDesc:
      "Berkas bukti awal dari pemohon (surat panggilan, slip gaji, surat PHK, sertifikat, atau bukti transaksi).",
    mode: "manage_and_check_only",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Dokumen bukti faktual milik pemohon/pihak terkait yang diunggah untuk diverifikasi dan dianalisis.",
  },

  // 2. Pendampingan (3 dokumen — SEMUA draft_and_check)
  {
    id: "lbh-kuasa-probono",
    institution: "lbh",
    category: "Pendampingan",
    name: "Surat Kuasa Khusus",
    shortDesc:
      "Surat kuasa khusus bantuan hukum cuma-cuma (pro bono) bagi Advokat/Paralegal LBH.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "SURAT KUASA KHUSUS (BANTUAN HUKUM CUMA-CUMA / UU 16/2011), Identitas Pemberi Kuasa, Identitas Tim Advokat LBH, Objek Khusus Pendampingan, Penegasan Tanpa Biaya, dan Tanda Tangan.",
  },
  {
    id: "lbh-catatan-konsultasi",
    institution: "lbh",
    category: "Pendampingan",
    name: "Catatan Konsultasi",
    shortDesc:
      "Rekam sesi konsultasi hukum klien dan nasihat hukum yang diberikan.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Tanggal & Lokasi Konsultasi, Identitas Klien & Konselor, Pokok Pertanyaan, Nasihat & Edukasi Hukum, Tindak Lanjut, dan Paraf.",
  },
  {
    id: "lbh-berkas-litigasi",
    institution: "lbh",
    category: "Pendampingan",
    name: "Berkas Litigasi Sesuai Jenis Perkara",
    shortDesc:
      "Draf gugatan, jawaban, eksepsi, atau nota pembelaan perkara bantuan hukum.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Pengadilan, Identitas Klien & Tim Kuasa LBH, Uraian Fakta & Pelanggaran Hak, Dasar Hukum Nasional & HAM, Petitum/Permohonan, dan Tanda Tangan.",
  },

  // 3. Non-Litigasi (4 dokumen — SEMUA draft_and_check)
  {
    id: "lbh-penyuluhan",
    institution: "lbh",
    category: "Non-Litigasi",
    name: "Materi Penyuluhan Hukum",
    shortDesc:
      "Modul edukasi hukum berbahasa lugas untuk masyarakat tentang hak konstitusional warga.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Judul Materi & Sasaran Peserta, Tujuan Pembelajaran, Pokok Hak & Kewajiban Hukum, Studi Kasus Praktis, Langkah Jika Menghadapi Masalah, dan Kontak Layanan LBH.",
  },
  {
    id: "lbh-berita-acara-mediasi",
    institution: "lbh",
    category: "Non-Litigasi",
    name: "Catatan Mediasi",
    shortDesc:
      "Dokumentasi jalannya mediasi dan berita acara kesepakatan/ketidaksepakatan para pihak.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Waktu, Tempat & Daftar Hadir, Pokok Sengketa, Posisi Masing-Masing Pihak, Poin Kesepakatan / Tindak Lanjut, dan Tanda Tangan Para Pihak & Mediator.",
  },
  {
    id: "lbh-laporan-investigasi",
    institution: "lbh",
    category: "Non-Litigasi",
    name: "Laporan Investigasi Kasus",
    shortDesc:
      "Laporan pencari fakta lapangan atas dugaan pelanggaran hukum atau hak warga.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Latar Belakang & Tujuan Investigasi, Metodologi & Sumber Informasi, Temuan Fakta Lapangan, Analisis Pelanggaran Hukum/HAM, Kesimpulan, dan Rekomendasi Advokasi.",
  },
  {
    id: "lbh-laporan-pendampingan",
    institution: "lbh",
    category: "Non-Litigasi",
    name: "Pendampingan di Luar Pengadilan",
    shortDesc:
      "Laporan pendampingan negosiasi, audiensi instansi, atau pemberdayaan masyarakat.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Identitas Kasus & Penerima Manfaat, Rangkaian Kegiatan Pendampingan, Hasil yang Dicapai, Kendala, dan Rencana Tindak Lanjut.",
  },

  // 4. Advokasi & Pelaporan (4 dokumen — SEMUA draft_and_check)
  {
    id: "lbh-policy-brief",
    institution: "lbh",
    category: "Advokasi & Pelaporan",
    name: "Policy Brief",
    shortDesc:
      "Kertas kebijakan berbasis bukti hukum untuk advokasi DPR, kementerian, atau pemda.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Judul Policy Brief, Ringkasan Eksekutif, Latar Belakang & Urgensi, Analisis Celah Regulasi & Dampak Sosial, Opsi Kebijakan, Rekomendasi Konkret, dan Referensi.",
  },
  {
    id: "lbh-amicus-curiae",
    institution: "lbh",
    category: "Advokasi & Pelaporan",
    name: "Amicus Curiae",
    shortDesc:
      "Pendapat hukum sahabat pengadilan kepada Majelis Hakim atas perkara berkepentingan publik.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Majelis Hakim, Identitas & Kepentingan Hukum Amicus Curiae (Pasal 5 ayat 1 UU Kekuasaan Kehakiman), Ringkasan Isu Publik, Analisis Hukum & HAM, Kesimpulan, dan Tanda Tangan.",
  },
  {
    id: "lbh-laporan-kegiatan",
    institution: "lbh",
    category: "Advokasi & Pelaporan",
    name: "Laporan Kegiatan",
    shortDesc:
      "Laporan berkala pelaksanaan layanan litigasi & non-litigasi ke BPHN/Pemangku Kepentingan.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Periode Pelaporan, Statistik Penerima Manfaat, Ringkasan Kasus Litigasi & Non-Litigasi, Dampak & Tantangan, serta Rekomendasi Penguatan Layanan.",
  },
  {
    id: "lbh-lpj-dana",
    institution: "lbh",
    category: "Advokasi & Pelaporan",
    name: "Pertanggungjawaban Dana Bantuan Hukum",
    shortDesc:
      "LPJ penggunaan anggaran bantuan hukum sesuai standar verifikasi BPHN Kemenkum.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Identitas OBH, Dasar Perjanjian Pelaksanaan, Realisasi Kegiatan & Anggaran per Tahap Perkara, Daftar Bukti Pengeluaran, Pernyataan Tanggung Jawab Mutlak, dan Pengesahan Pimpinan LBH.",
  },

  // -----------------------------------------------------------------------
  // D. AUDIT (TERMASUK AUDIT HUKUM)
  // -----------------------------------------------------------------------
  // 1. Perencanaan (3 dokumen — SEMUA draft_and_check)
  {
    id: "aud-engagement-letter",
    institution: "audit",
    category: "Perencanaan",
    name: "Surat Tugas / Engagement Letter",
    shortDesc:
      "Surat penunjukan resmi tim auditor hukum lengkap dengan ruang lingkup dan kerahasiaan.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Kop Tim Audit, Nomor Surat Tugas, Identitas Entitas Diaudit, Ruang Lingkup & Periode Audit, Susunan Tim, Akses Dokumen & Kerahasiaan, Jadwal, dan Tanda Tangan.",
  },
  {
    id: "aud-rencana-program",
    institution: "audit",
    category: "Perencanaan",
    name: "Rencana & Program Audit",
    shortDesc:
      "Metodologi, area risiko prioritas, prosedur pengujian, dan linimasa audit hukum.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Tujuan Audit, Objek & Asumsi, Pemetaan Risiko Awal, Tabel Program Kerja Audit (Area, Prosedur Uji, Dokumen Sumber, PIC, Target), dan Klasifikasi Temuan.",
  },
  {
    id: "aud-drl",
    institution: "audit",
    category: "Perencanaan",
    name: "Daftar Permintaan Dokumen",
    shortDesc:
      "Document Request List (DRL) seluruh dokumen korporasi, izin, kontrak, aset, pajak, dan perkara.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Pengantar & Tenggat Penyerahan, Tabel DRL per Kategori (Korporasi, Perizinan, Kontrak, Ketenagakerjaan, Aset, Pajak, Sengketa) lengkap kolom Status & Catatan.",
  },

  // 2. Pelaksanaan (5 dokumen — SEMUA draft_and_check)
  {
    id: "aud-working-paper",
    institution: "audit",
    category: "Pelaksanaan",
    name: "Kertas Kerja Audit",
    shortDesc:
      "Catatan pengujian dokumen, deviasi regulasi, dan bukti audit per item pemeriksaan.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Kode Kertas Kerja, Entitas & Area Audit, Dokumen Diuji, Kriteria Hukum, Hasil Pengujian (Kondisi), Selisih/Temuan, Bukti Pendukung, dan Paraf Auditor.",
  },
  {
    id: "aud-compliance-checklist",
    institution: "audit",
    category: "Pelaksanaan",
    name: "Daftar Periksa Kepatuhan",
    shortDesc:
      "Matriks uji kepatuhan terhadap UU PT, OSS RBA, UU PDP, dan Ketenagakerjaan.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Identitas Entitas, Tabel Checklist per Regulasi (Kewajiban, Dasar Pasal, Bukti Kepatuhan, Status Patuh/Tidak Patuh, Catatan Gap), dan Ringkasan Skor Kepatuhan.",
  },
  {
    id: "aud-notulen-wawancara",
    institution: "audit",
    category: "Pelaksanaan",
    name: "Notulen Wawancara",
    shortDesc:
      "Rekaman terstruktur hasil klarifikasi dengan Direksi atau kepala divisi entitas.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Waktu, Lokasi & Peserta Wawancara, Topik Klarifikasi, Ringkasan Pertanyaan & Jawaban Narasumber, Konfirmasi Dokumen Susulan, dan Paraf.",
  },
  {
    id: "aud-bap-lapangan",
    institution: "audit",
    category: "Pelaksanaan",
    name: "Berita Acara Pemeriksaan Lapangan",
    shortDesc:
      "Dokumentasi resmi verifikasi fisik aset, lokasi usaha, dan arsip asli di lapangan.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul Berita Acara, Hari/Tanggal & Lokasi, Tim Pemeriksa & Perwakilan Entitas, Objek Diperiksa Fisik, Hasil Observasi, dan Tanda Tangan Para Pihak.",
  },
  {
    id: "aud-mrl",
    institution: "audit",
    category: "Pelaksanaan",
    name: "Surat Representasi Manajemen",
    shortDesc:
      "Management Representation Letter Direksi atas kelengkapan pengungkapan data dan perkara.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Kop Entitas Diaudit, Ditujukan ke Tim Auditor, Pernyataan Kelengkapan Dokumen, Tidak Ada Sengketa Tersembunyi, Peristiwa Setelah Cut-off, dan Tanda Tangan Direktur Utama.",
  },

  // 3. Objek yang Diperiksa (7 dokumen — SEMUA manage_and_check_only)
  {
    id: "aud-obj-akta",
    institution: "audit",
    category: "Objek yang Diperiksa",
    name: "Akta",
    shortDesc:
      "Akta pendirian, perubahan anggaran dasar, pengesahan Kemenkum, dan susunan organ auditee.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Dokumen akta notaris & pengesahan Kemenkum milik entitas auditee yang diverifikasi keabsahannya.",
  },
  {
    id: "aud-obj-izin",
    institution: "audit",
    category: "Objek yang Diperiksa",
    name: "Izin",
    shortDesc:
      "NIB, Sertifikat Standar, PKKPR, Persetujuan Lingkungan, PBG/SLF, dan izin sektoral auditee.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Dokumen perizinan berusaha & sektoral milik auditee yang diperiksa kesesuaian dan masa berlakunya.",
  },
  {
    id: "aud-obj-kontrak",
    institution: "audit",
    category: "Objek yang Diperiksa",
    name: "Kontrak",
    shortDesc:
      "Kontrak komersial material, perjanjian kredit, vendor utama, dan klausul change of control auditee.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Dokumen perjanjian material milik auditee yang diperiksa eksposur risiko dan kewajibannya.",
  },
  {
    id: "aud-obj-ketenagakerjaan",
    institution: "audit",
    category: "Objek yang Diperiksa",
    name: "Dokumen Ketenagakerjaan",
    shortDesc:
      "PKWT/PKWTT, pengesahan PP/PKB, WLKP, kepesertaan BPJS, dan catatan perselisihan industrial.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Dokumen ketenagakerjaan auditee yang diuji kepatuhannya terhadap UU Cipta Kerja & PP 35/2021.",
  },
  {
    id: "aud-obj-aset",
    institution: "audit",
    category: "Objek yang Diperiksa",
    name: "Aset",
    shortDesc:
      "Bukti kepemilikan aset tetap (SHM/HGB/BPKB), HKI, serta dokumen pembebanan hak tanggungan/fidusia.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Dokumen kepemilikan aset & HKI milik auditee yang diverifikasi bebas sengketa/beban.",
  },
  {
    id: "aud-obj-pajak",
    institution: "audit",
    category: "Objek yang Diperiksa",
    name: "Pajak",
    shortDesc:
      "NPWP, SPT Tahunan/Masa, SKP/STP, serta bukti kepatuhan atau sengketa perpajakan auditee.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Dokumen perpajakan auditee yang diperiksa potensi tunggakan atau liabilitas kontinjensi.",
  },
  {
    id: "aud-obj-perkara",
    institution: "audit",
    category: "Objek yang Diperiksa",
    name: "Daftar Perkara",
    shortDesc:
      "Berkas gugatan, somasi, perkara PHI, pidana, PKPU/pailit, dan surat keterangan bebas perkara.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Daftar perkara aktif/potensial auditee yang dievaluasi dampak materialnya.",
  },

  // 4. Hasil Audit (5 dokumen — SEMUA draft_and_check)
  {
    id: "aud-daftar-temuan",
    institution: "audit",
    category: "Hasil Audit",
    name: "Daftar Temuan",
    shortDesc:
      "Rekapitulasi temuan hukum berstruktur Kondisi, Kriteria, Sebab, Akibat, dan Rekomendasi.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Ringkasan Jumlah Temuan per Tingkat Risiko, Rincian per Temuan (Kondisi, Kriteria Hukum, Sebab, Akibat, Rekomendasi), dan Tanggapan Manajemen.",
  },
  {
    id: "aud-matriks-risiko",
    institution: "audit",
    category: "Hasil Audit",
    name: "Analisis Risiko",
    shortDesc:
      "Pemetaan probabilitas, dampak finansial/hukum, dan prioritas mitigasi hasil audit.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Metodologi Penilaian Risiko, Tabel Matriks Risiko (Area, Risiko, Kemungkinan, Dampak, Peringkat, Mitigasi), dan Profil Risiko.",
  },
  {
    id: "aud-lha",
    institution: "audit",
    category: "Hasil Audit",
    name: "Laporan Hasil Audit",
    shortDesc:
      "Laporan komprehensif hasil pemeriksaan hukum menyeluruh (LHA) siap serah terima ke Direksi.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Ringkasan Eksekutif, Dasar Penugasan & Batasan, Profil Entitas, Temuan Material per Bidang, Opini Kepatuhan, Rekomendasi Prioritas, dan Tanda Tangan Lead Auditor.",
  },
  {
    id: "aud-management-letter",
    institution: "audit",
    category: "Hasil Audit",
    name: "Management Letter",
    shortDesc:
      "Surat rekomendasi kelemahan pengendalian internal & tata kelola hukum kepada Direksi.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Ditujukan kepada Direksi/Komite Audit, Tujuan Management Letter, Daftar Kelemahan Pengendalian, Rekomendasi Perbaikan Praktis, Tanggapan Manajemen, dan Penutup.",
  },
  {
    id: "aud-action-plan",
    institution: "audit",
    category: "Hasil Audit",
    name: "Rencana Tindak Lanjut",
    shortDesc:
      "Action Plan perbaikan temuan audit lengkap dengan PIC, indikator selesai, dan tenggat waktu.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Tabel Action Plan (Kode Temuan, Rekomendasi, Rencana Aksi Konkret, Deliverable, Penanggung Jawab, Target Tanggal, Status).",
  },

  // -----------------------------------------------------------------------
  // E. LEMBAGA PEMERINTAHAN
  // -----------------------------------------------------------------------
  // 1. Pembentukan Peraturan (7 dokumen — SEMUA draft_and_check)
  {
    id: "gov-naskah-akademik",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Naskah Akademik",
    shortDesc:
      "Naskah Akademik RUU/Raperda sesuai sistematika Lampiran I UU No. 12/2011 jo. UU 13/2022.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Judul Naskah Akademik, BAB I Pendahuluan, BAB II Kajian Teoretis & Praktik Empiris, BAB III Evaluasi Peraturan Terkait, BAB IV Landasan Filosofis/Sosiologis/Yuridis, BAB V Jangkauan & Ruang Lingkup Materi Muatan, BAB VI Penutup.",
  },
  {
    id: "gov-ruu-raperda",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Rancangan UU / Perda",
    shortDesc:
      "Draf peraturan tingkat UU atau Perda sesuai teknik legal drafting Lampiran II UU 12/2011.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Judul, Pembukaan (Dengan Rahmat Tuhan YME, Menimbang, Mengingat, Persetujuan Bersama), Batang Tubuh (BAB I Ketentuan Umum s.d. Ketentuan Penutup), Pengesahan/Pengundangan, dan Penjelasan.",
  },
  {
    id: "gov-pp",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Peraturan Pemerintah",
    shortDesc:
      "Rancangan Peraturan Pemerintah (RPP) untuk menjalankan perintah Undang-Undang.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Judul RPP, Pembukaan, Konsiderans Menimbang (delegasi UU), Dasar Hukum Mengingat (Pasal 5 ayat 2 UUD 1945 & UU Induk), Batang Tubuh, Penetapan, Pengundangan, dan Penjelasan.",
  },
  {
    id: "gov-perpres",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Peraturan Presiden",
    shortDesc:
      "Rancangan Peraturan Presiden (RPerpres) atas perintah UU/PP atau kewenangan pemerintahan Presiden.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Judul RPerpres, Pembukaan, Menimbang, Mengingat (Pasal 4 ayat 1 UUD 1945 & regulasi terkait), Memutuskan Menetapkan, Batang Tubuh, dan Pengundangan.",
  },
  {
    id: "gov-permen",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Peraturan Menteri",
    shortDesc:
      "Rancangan Peraturan Menteri (RPermen) sesuai ruang lingkup urusan kementerian.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Judul RPermen, Pembukaan, Menimbang, Mengingat (UU Kementerian Negara, Perpres Organisasi, delegasi peraturan lebih tinggi), Batang Tubuh, Penetapan, dan Pengundangan dalam Berita Negara.",
  },
  {
    id: "gov-perkada",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Peraturan Kepala Daerah",
    shortDesc:
      "Rancangan Peraturan Gubernur, Bupati, atau Wali Kota (RPerkada) pelaksana Perda/kewenangan daerah.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Judul RPerkada, Pembukaan, Menimbang, Mengingat (UU Pemda & Perda terkait), Memutuskan Menetapkan, Batang Tubuh, dan Pengundangan dalam Berita Daerah.",
  },
  {
    id: "gov-harmonisasi",
    institution: "pemerintahan",
    category: "Pembentukan Peraturan",
    name: "Dokumen Harmonisasi",
    shortDesc:
      "Matriks pengharmonisasian, pembulatan, dan pemantapan konsepsi rancangan peraturan.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Identitas Rancangan, Uji Vertikal (Hierarki UU 12/2011) & Uji Horizontal, Matriks Sandingan Pasal (Draf Awal vs Masukan vs Final), dan Berita Acara Harmonisasi.",
  },

  // 2. Keputusan & Naskah Dinas (5 dokumen — SEMUA draft_and_check)
  {
    id: "gov-sk",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Surat Keputusan",
    shortDesc:
      "Keputusan Tata Usaha Negara (beschikking) bersifat konkret, individual, dan final (UU 30/2014).",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Instansi, KEPUTUSAN [PEJABAT] NOMOR ... TENTANG ..., Menimbang, Mengingat, MEMUTUSKAN: Menetapkan (KESATU, KEDUA, dst.), Ditetapkan di & Tanggal, Jabatan & Tanda Tangan, dan Tembusan.",
  },
  {
    id: "gov-se",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Surat Edaran",
    shortDesc:
      "Naskah dinas pemberitahuan atau petunjuk teknis pelaksanaan kebijakan instansi.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Instansi, Yth., SURAT EDARAN NOMOR ... TENTANG ..., 1. Latar Belakang, 2. Maksud & Tujuan, 3. Ruang Lingkup, 4. Dasar Hukum, 5. Isi Edaran, 6. Penutup, dan Tanda Tangan.",
  },
  {
    id: "gov-instruksi",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Instruksi",
    shortDesc:
      "Arahan pelaksanaan kebijakan dari pimpinan instansi kepada jajaran di bawahnya.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Instansi, INSTRUKSI [PEJABAT] NOMOR ... TENTANG ..., Konsiderans, MENGINSTRUKSIKAN: Kepada, Untuk (KESATU, KEDUA, dst.), Tanggal, dan Tanda Tangan.",
  },
  {
    id: "gov-surat-tugas",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Surat Tugas",
    shortDesc:
      "Penugasan resmi aparatur sipil negara untuk pelaksanaan tugas kedinasan tertentu.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Instansi, SURAT TUGAS NOMOR ..., Menimbang & Dasar, Memberi Tugas Kepada (Nama, NIP, Jabatan), Untuk (Uraian Tugas, Waktu, Tempat), Kewajiban Pelaporan, dan Tanda Tangan.",
  },
  {
    id: "gov-nota-dinas",
    institution: "pemerintahan",
    category: "Keputusan & Naskah Dinas",
    name: "Nota Dinas",
    shortDesc:
      "Komunikasi resmi internal antar-unit kerja di lingkungan instansi pemerintah.",
    mode: "draft_and_check",
    formSchemaType: "government_reg",
    structureGuide:
      "Kop Unit Kerja, NOTA DINAS (Yth., Dari, Tanggal, Nomor, Sifat, Lampiran, Hal), Uraian Laporan/Usulan, Dasar Pertimbangan, Saran Tindak Lanjut, dan Tanda Tangan.",
  },

  // 3. Kerja Sama & Pengadaan (3 dokumen — SEMUA draft_and_check)
  {
    id: "gov-mou-instansi",
    institution: "pemerintahan",
    category: "Kerja Sama & Pengadaan",
    name: "Nota Kesepahaman",
    shortDesc:
      "Kesepakatan bersama antar-kementerian, lembaga, atau pemerintah daerah.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Judul Kesepakatan Bersama & Nomor, Komparisi Pejabat Berwenang, Dasar Hukum Kewenangan, Maksud & Tujuan, Ruang Lingkup, Pelaksanaan (PKS), Pembiayaan (APBN/APBD), Jangka Waktu, Perselisihan, dan Tanda Tangan.",
  },
  {
    id: "gov-pks-pemerintah",
    institution: "pemerintahan",
    category: "Kerja Sama & Pengadaan",
    name: "Perjanjian Kerja Sama",
    shortDesc:
      "Perjanjian teknis operasional kerja sama instansi pemerintah dengan mitra.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Komparisi, Dasar Hukum, Objek & Ruang Lingkup, Hak & Kewajiban, Pembiayaan & Akuntabilitas Keuangan Negara, Monitoring & Evaluasi, Keadaan Kahar, Pengakhiran, Sengketa, dan Tanda Tangan.",
  },
  {
    id: "gov-kontrak-pengadaan",
    institution: "pemerintahan",
    category: "Kerja Sama & Pengadaan",
    name: "Kontrak Pengadaan Barang/Jasa",
    shortDesc:
      "Surat Perjanjian Pengadaan (PPK & Penyedia) sesuai regulasi PBJP (Perpres 16/2018 & perubahannya).",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Judul Surat Perjanjian & Nomor, Komparisi PPK & Penyedia, Ruang Lingkup & Nilai Kontrak (DIPA/DPA), Hirarki Dokumen, SSUK & SSKK Pokok, Jaminan Pelaksanaan, Denda 1/1000 per hari, PHO/FHO, Pemutusan, dan Tanda Tangan.",
  },

  // 4. Penanganan Perkara (4 dokumen — SEMUA draft_and_check)
  {
    id: "gov-surat-kuasa-instansi",
    institution: "pemerintahan",
    category: "Penanganan Perkara",
    name: "Surat Kuasa",
    shortDesc:
      "Pemberian kuasa dari Kepala Instansi/Daerah kepada Biro Hukum atau Jaksa Pengacara Negara.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Kop Instansi, SURAT KUASA KHUSUS, Pemberi Kuasa, Penerima Kuasa (Biro Hukum / JPN), Khusus Mewakili Instansi pada Perkara PN/PTUN, Kewenangan, Hak Substitusi, dan Tanda Tangan.",
  },
  {
    id: "gov-jawaban-ptun",
    institution: "pemerintahan",
    category: "Penanganan Perkara",
    name: "Jawaban Gugatan / PTUN",
    shortDesc:
      "Jawaban Tergugat Pejabat TUN mencakup Eksepsi Tenggang Waktu 90 Hari & Uji AUPB.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Tujuan Majelis Hakim PTUN/PN, Identitas Perkara, I. Dalam Eksepsi (Kompetensi, Tenggang Waktu 90 Hari Pasal 55 UU PTUN, Legal Standing), II. Dalam Pokok Perkara (Wewenang, Prosedur, Substansi & AUPB UU 30/2014), Petitum, dan Tanda Tangan.",
  },
  {
    id: "gov-daftar-bukti",
    institution: "pemerintahan",
    category: "Penanganan Perkara",
    name: "Daftar Bukti",
    shortDesc:
      "Inventarisasi dokumen tata usaha negara (T-1 dst.) sebagai alat bukti sah di persidangan.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Identitas Perkara, Pengantar Penyerahan Bukti Surat Instansi, Tabel Bukti (Kode T-1 dst., Nama SK/Dokumen, Tanggal, Keterangan Pembuktian Prosedur & AUPB), dan Tanda Tangan.",
  },
  {
    id: "gov-lo-instansi",
    institution: "pemerintahan",
    category: "Penanganan Perkara",
    name: "Pendapat Hukum",
    shortDesc:
      "Telaahan staf / pendapat hukum Biro Hukum terkait diskresi, kewenangan, atau kebijakan publik.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Biro Hukum, Nomor & Perihal, Latar Belakang, Dasar Hukum & Asas AUPB (UU 30/2014), Analisis Kewenangan & Risiko PTUN/Tipikor, Kesimpulan & Saran Pimpinan.",
  },

  // 5. Dokumentasi JDIH (3 dokumen — SEMUA manage_and_check_only)
  {
    id: "gov-jdih-publikasi",
    institution: "pemerintahan",
    category: "Dokumentasi JDIH",
    name: "Publikasi JDIH",
    shortDesc:
      "Dokumen hukum resmi terpublikasi beserta metadata & status keberlakuan pada portal JDIHN.",
    mode: "manage_and_check_only",
    formSchemaType: "government_reg",
    structureGuide:
      "Publikasi resmi portal JDIH instansi sesuai standar metadata Permenkumham tentang Standar Pengelolaan JDIHN.",
  },
  {
    id: "gov-lembaran-negara",
    institution: "pemerintahan",
    category: "Dokumentasi JDIH",
    name: "Lembaran Negara / Daerah",
    shortDesc:
      "Naskah pengundangan resmi UU, PP, Perpres, atau Perda dalam Lembaran Negara/Lembaran Daerah.",
    mode: "manage_and_check_only",
    formSchemaType: "government_reg",
    structureGuide:
      "Dokumen resmi Lembaran Negara / Lembaran Daerah (LN/LD) beserta Tambahan Lembaran (Penjelasan).",
  },
  {
    id: "gov-berita-negara",
    institution: "pemerintahan",
    category: "Dokumentasi JDIH",
    name: "Berita Negara / Daerah",
    shortDesc:
      "Naskah pengundangan resmi Peraturan Menteri atau Peraturan Kepala Daerah dalam Berita Negara/Daerah.",
    mode: "manage_and_check_only",
    formSchemaType: "government_reg",
    structureGuide:
      "Dokumen resmi Berita Negara / Berita Daerah (BN/BD) yang diundangkan pejabat berwenang.",
  },
  ...KURATOR_DOCUMENTS,
  ...NOTARIS_DOCUMENTS,
];

export const CASE_BUNDLE_PRESETS: CaseBundlePreset[] = [
  {
    id: "bundle-corp-pendirian-izin",
    institution: "perusahaan",
    title: "Pendirian & Perizinan PT (OSS RBA)",
    description:
      "Kelengkapan legalitas dasar badan hukum, pengesahan Kemenkum, NIB, PKKPR, lingkungan, PBG/SLF, serta tata kelola awal PT.",
    requiredDocIds: [
      "corp-akta-pendirian",
      "corp-pengesahan-kemenkum",
      "corp-anggaran-dasar",
      "corp-nib-oss",
      "corp-sertifikat-standar",
      "corp-npwp",
      "corp-pkkpr",
      "corp-persetujuan-lingkungan",
      "corp-pbg-slf",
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
      "corp-sertifikat-tanah",
      "corp-pks",
      "corp-pendapat-hukum-internal",
    ],
  },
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
  {
    id: "bundle-lbh-penerimaan-perkara",
    institution: "lbh",
    title: "Permohonan Bantuan Hukum LBH (PHK / Lahan / Warga)",
    description:
      "Verifikasi syarat UU No. 16/2011 (KTP/KK & SKTM), formulir permohonan, kronologi, dokumen perkara, dan kuasa pro bono.",
    requiredDocIds: [
      "lbh-form-permohonan",
      "lbh-ktp-kk",
      "lbh-verifikasi-sktm",
      "lbh-kronologi",
      "lbh-dokumen-perkara",
      "lbh-kuasa-probono",
    ],
  },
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
      "gov-jdih-publikasi",
      "gov-lembaran-negara",
    ],
  },
  ...KURATOR_CASE_BUNDLES,
  ...NOTARIS_CASE_BUNDLES,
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

export function getDocumentsForModule(
  institution: InstitutionType,
  category: string
): CatalogDocumentItem[] {
  return DOCUMENT_CATALOG.filter(
    (d) => d.institution === institution && d.category === category
  );
}
