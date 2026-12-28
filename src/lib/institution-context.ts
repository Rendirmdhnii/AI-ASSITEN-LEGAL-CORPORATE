import type { InstitutionType } from "@/types/legal";

export interface InstitutionSubContextOption {
  id: string;
  label: string;
  desc: string;
}

export interface InstitutionContextConfig {
  sectionLabel: string;
  hasChiefCounselLayer: boolean;
  options: InstitutionSubContextOption[];
}

export const INSTITUTION_CONTEXT_CONFIG: Record<
  InstitutionType,
  InstitutionContextConfig
> = {
  perusahaan: {
    sectionLabel: "Bidang Hukum Perusahaan",
    hasChiefCounselLayer: false,
    options: [
      {
        id: "legal_corporate",
        label: "Korporasi & Tata Kelola",
        desc: "PT, RUPS, M&A & Legalitas",
      },
      {
        id: "legal_operation",
        label: "Kontrak & Kepatuhan",
        desc: "Kontrak Komersial, Ketenagakerjaan & SOP",
      },
      {
        id: "legal_litigasi",
        label: "Sengketa & Mitigasi",
        desc: "Perdata, Pidana & Arbitrase",
      },
    ],
  },
  lawfirm: {
    sectionLabel: "Bidang Praktik Kantor Hukum",
    hasChiefCounselLayer: false,
    options: [
      {
        id: "lf_admin",
        label: "Administrasi Klien",
        desc: "Engagement, Surat Kuasa, KYC & Conflict Check",
      },
      {
        id: "lf_non_litigasi",
        label: "Non-Litigasi",
        desc: "Legal Opinion, Memo, LDD, Kontrak & Somasi",
      },
      {
        id: "lf_perdata",
        label: "Perdata",
        desc: "Gugatan, Jawaban, Replik, Duplik & Bukti",
      },
      {
        id: "lf_pidana",
        label: "Pidana",
        desc: "Laporan, Praperadilan, Eksepsi & Pleidoi",
      },
      {
        id: "lf_upaya_hukum",
        label: "Upaya Hukum",
        desc: "Banding, Kasasi & Peninjauan Kembali",
      },
    ],
  },
  lbh: {
    sectionLabel: "Tahap Layanan Bantuan Hukum",
    hasChiefCounselLayer: false,
    options: [
      {
        id: "lbh_penerimaan",
        label: "Penerimaan Perkara",
        desc: "Permohonan, SKTM & Verifikasi Berkas",
      },
      {
        id: "lbh_pendampingan",
        label: "Pendampingan",
        desc: "Pro Bono, Konsultasi & Litigasi",
      },
      {
        id: "lbh_non_litigasi",
        label: "Non-Litigasi",
        desc: "Penyuluhan, Mediasi & Investigasi",
      },
      {
        id: "lbh_advokasi",
        label: "Advokasi & Pelaporan",
        desc: "Policy Brief, Amicus Curiae & LPJ",
      },
    ],
  },
  audit: {
    sectionLabel: "Tahap Audit Hukum",
    hasChiefCounselLayer: false,
    options: [
      {
        id: "audit_perencanaan",
        label: "Perencanaan",
        desc: "Surat Tugas, Program Audit & DRL",
      },
      {
        id: "audit_pelaksanaan",
        label: "Pelaksanaan",
        desc: "Kertas Kerja, Checklist & Wawancara",
      },
      {
        id: "audit_objek",
        label: "Objek Pemeriksaan",
        desc: "Akta, Izin, Kontrak, Pajak & Perkara",
      },
      {
        id: "audit_hasil",
        label: "Hasil Audit",
        desc: "Daftar Temuan, LHA & Management Letter",
      },
    ],
  },
  pemerintahan: {
    sectionLabel: "Bidang Tugas Pemerintahan",
    hasChiefCounselLayer: false,
    options: [
      {
        id: "gov_peraturan",
        label: "Pembentukan Peraturan",
        desc: "Naskah Akademik, RUU/Raperda & Harmonisasi",
      },
      {
        id: "gov_naskah",
        label: "Keputusan & Naskah Dinas",
        desc: "SK, SE, Instruksi, Surat Tugas & Nota Dinas",
      },
      {
        id: "gov_kerjasama",
        label: "Kerja Sama & Pengadaan",
        desc: "MoU, PKS & Kontrak PBJ",
      },
      {
        id: "gov_perkara",
        label: "Penanganan Perkara",
        desc: "Kuasa Instansi, Jawaban PTUN & LO",
      },
      {
        id: "gov_jdih",
        label: "Dokumentasi JDIH",
        desc: "Publikasi, Lembaran & Berita Negara/Daerah",
      },
    ],
  },
  kurator_pkpu: {
    sectionLabel: "Tahap Pengurusan PKPU & Kepailitan",
    hasChiefCounselLayer: false,
    options: [
      {
        id: "kur_permohonan",
        label: "Permohonan & Pengangkatan",
        desc: "Independensi, Rencana Kerja & Pengumuman",
      },
      {
        id: "kur_verifikasi",
        label: "Pencocokan Piutang",
        desc: "DPS, DPT, Rapat Kreditur & Hakim Pengawas",
      },
      {
        id: "kur_pkpu",
        label: "PKPU & Perdamaian",
        desc: "Perpanjangan 270 Hari, Proposal & Voting",
      },
      {
        id: "kur_pemberesan",
        label: "Pemberesan & Lelang",
        desc: "Boedel, Appraisal, Lelang Gagal & Pembagian",
      },
      {
        id: "kur_register",
        label: "Register & Laporan",
        desc: "10 Register, Kalkulator UU 37/2004 & LPJ",
      },
    ],
  },
  notaris_ppat: {
    sectionLabel: "Bidang Jabatan Notaris & PPAT",
    hasChiefCounselLayer: false,
    options: [
      {
        id: "not_badan_usaha",
        label: "Badan Usaha & AHU",
        desc: "PT, CV, Yayasan, RUPS & SABH/SABU",
      },
      {
        id: "not_perjanjian",
        label: "Perjanjian, Kuasa & Waris",
        desc: "PPJB, PKS, Kuasa, Perjanjian Kawin & Wasiat",
      },
      {
        id: "not_ppat",
        label: "Akta PPAT & Pertanahan",
        desc: "AJB, Hibah, APHB, APHT, SKMHT & Balik Nama BPN",
      },
      {
        id: "not_jaminan",
        label: "Jaminan & Perbankan",
        desc: "Akta Kredit, Fidusia, Borgtocht & Cover Note",
      },
      {
        id: "not_pmpj",
        label: "PMPJ & Pelaporan Wajib",
        desc: "CDD/EDD, Beneficial Owner, MPD, BPN & Wasiat",
      },
      {
        id: "not_protokol",
        label: "Protokol, Register & Kalkulator",
        desc: "Komparisi, Pajak Properti, 7 Register & Tenggat",
      },
    ],
  },
};

export function getDefaultSubContext(institution: InstitutionType): string {
  return INSTITUTION_CONTEXT_CONFIG[institution].options[0].id;
}

export function getSubContextOption(
  institution: InstitutionType,
  subContextId?: string
): InstitutionSubContextOption {
  const opts = INSTITUTION_CONTEXT_CONFIG[institution].options;
  return opts.find((o) => o.id === subContextId) ?? opts[0];
}
