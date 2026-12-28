import type {
  DocumentCategoryAST,
  DocumentLayoutMode,
} from "@/types/document-ast";
import type { InstitutionType } from "@/types/legal";

export interface DocumentLayoutProfileMeta {
  id: DocumentLayoutMode;
  label: string;
  shortBadge: string;
  nextSteps: string[];
}

export const DOCUMENT_LAYOUT_PROFILES: DocumentLayoutProfileMeta[] = [
  {
    id: "contract_agreement",
    label: "Perjanjian / Kontrak (12–16 Pasal)",
    shortBadge: "Perjanjian / Kontrak (KUHPerdata)",
    nextSteps: [
      "Lengkapi seluruh bagian dalam tanda kurung [ ] melalui panel Isi Cepat di atas sebelum dicetak.",
      "Cetak 2 (dua) rangkap asli di kertas A4, tempel Meterai Rp10.000 pada tanda tangan para pihak, dan pastikan penanda tangan memiliki kewenangan sah.",
      "Simpan salinan pindai bertanda tangan beserta tanggal jatuh tempo kontrak ke Kalender Tenggat.",
    ],
  },
  {
    id: "notarial_deed",
    label: "Konsep Akta Notaris / PPAT (Standar UUJN)",
    shortBadge: "Konsep Akta Notaris / PPAT (Standar UUJN)",
    nextSteps: [
      "Dokumen ini adalah konsep/rancangan akta (bukan minuta final). Serahkan ke Notaris/PPAT bersama KTP, KK, NPWP, akta nikah/pisah harta, dan sertipikat/AD asli.",
      "Pastikan Notaris/PPAT memverifikasi identitas penghadap, pengecekan sertipikat BPN, dan validasi pajak (PPh/BPHTB) sebelum pembacaan & penandatanganan minuta.",
      "Catat tenggat pendaftaran BPN (7 hari kerja) atau AHU (30/60 hari) ke Kalender Tenggat.",
    ],
  },
  {
    id: "formal_letter",
    label: "Surat Resmi / Somasi / Surat Kuasa",
    shortBadge: "Surat Resmi / Somasi / Kuasa",
    nextSteps: [
      "Sesuaikan Kop Surat dan identitas penanda tangan pada panel di atas sebelum mengunduh PDF/Word.",
      "Untuk Surat Kuasa atau Surat Pernyataan, bubuhkan Meterai Rp10.000 pada tanda tangan pemberi kuasa/pernyataan.",
      "Kirim melalui kurir tercatat/pos resmi atau email resmi agar memiliki bukti tanda terima untuk perhitungan batas waktu.",
    ],
  },
  {
    id: "court_pleading",
    label: "Berkas Pengadilan (Gugatan / Jawaban / Memori)",
    shortBadge: "Berkas Pengadilan (Litigasi)",
    nextSteps: [
      "Periksa kembali kompetensi absolut/relatif pengadilan tujuan, nomor perkara, dan susunan alat bukti (P-1/T-1) sebelum pendaftaran e-Court.",
      "Pastikan Surat Kuasa Khusus telah didaftarkan di Kepaniteraan Pengadilan yang berwenang.",
      "Verifikasi ketentuan hukum acara terbaru (termasuk KUHAP Baru & KUHP UU No. 1/2023 untuk perkara pidana) melalui JDIH resmi.",
    ],
  },
  {
    id: "government_decree",
    label: "Surat Keputusan / Naskah Dinas (SK / SE)",
    shortBadge: "Keputusan / Naskah Dinas (UU 12/2011)",
    nextSteps: [
      "Verifikasi seluruh konsiderans Mengingat di portal JDIH resmi untuk memastikan status keberlakuan peraturan rujukan.",
      "Lengkapi nomor keputusan, tanggal penetapan, NIP pejabat berwenang, serta daftar Tembusan sesuai tata naskah dinas instansi.",
    ],
  },
  {
    id: "government_regulation",
    label: "Rancangan Peraturan (RUU / Raperda / Permen)",
    shortBadge: "Rancangan Peraturan (UU 12/2011 jo. UU 13/2022)",
    nextSteps: [
      "Lakukan harmonisasi vertikal dan horizontal bersama Biro Hukum / Kanwil Kemenkum serta sertakan Naskah Akademik pendamping.",
      "Pastikan tahapan partisipasi masyarakat bermakna (meaningful participation) terdokumentasi sesuai UU No. 13 Tahun 2022.",
    ],
  },
  {
    id: "academic_book",
    label: "Naskah Akademik (Standar BPHN — Lampiran I UU 12/2011)",
    shortBadge: "Naskah Akademik (Lampiran I UU 12/2011)",
    nextSteps: [
      "Lengkapi placeholder data empiris dengan statistik resmi terbaru (BPS, KPAI, KemenPPPA, atau kementerian/dinas terkait) dan sesuaikan Nama Instansi Sampul.",
      "PDF secara otomatis menghasilkan Halaman Sampul, Kata Pengantar, Daftar Isi bernomor halaman riil, BAB I–VI, dan Daftar Pustaka siap jilid.",
      "Verifikasi status berlaku seluruh peraturan pada BAB III melalui JDIH resmi sebelum pengajuan Prolegnas/Propemperda.",
    ],
  },
  {
    id: "memo_opinion_audit",
    label: "Memo Internal / Legal Opinion / Audit LHA",
    shortBadge: "Memo Internal / Legal Opinion / Audit LHA",
    nextSteps: [
      "Tinjau Matriks Risiko dan Rencana Tindak Lanjut bersama pimpinan/klien untuk menetapkan PIC dan batas waktu penyelesaian.",
      "Verifikasi sitasi peraturan pada panel Pustaka sebelum menjadikan dokumen sebagai dasar keputusan bisnis final.",
    ],
  },
  {
    id: "minutes_pkpu",
    label: "Berita Acara / Risalah Rapat / PKPU & Lelang",
    shortBadge: "Berita Acara / Risalah / PKPU (UU 37/2004)",
    nextSteps: [
      "Lampirkan daftar hadir, bukti pengumuman koran/Berita Negara RI, atau daftar piutang pendukung yang relevan.",
      "Pastikan berita acara ditandatangani pimpinan rapat/Tim Kurator & Pengurus serta dicatat ke Register Perkara dan Kalender Tenggat.",
    ],
  },
];

export function getLayoutProfileMeta(
  layout?: DocumentLayoutMode
): DocumentLayoutProfileMeta {
  return (
    DOCUMENT_LAYOUT_PROFILES.find((p) => p.id === layout) ??
    DOCUMENT_LAYOUT_PROFILES[0]
  );
}

export function mapBlueprintFamilyToLayout(
  family: BlueprintFamily,
  hint?: string
): DocumentLayoutMode {
  const h = (hint ?? "").toLowerCase();
  if (
    h.includes("berita acara") ||
    h.includes("risalah") ||
    h.includes("proposal perdamaian") ||
    h.includes("daftar piutang") ||
    h.includes("lelang") ||
    family === "kurator_pkpu"
  ) {
    return "minutes_pkpu";
  }
  switch (family) {
    case "naskah_akademik":
      return "academic_book";
    case "notaris_akta":
      return "notarial_deed";
    case "formal_letter":
      return "formal_letter";
    case "litigation":
      return "court_pleading";
    case "surat_keputusan":
    case "government_naskah":
      return "government_decree";
    case "rancangan_peraturan":
      return "government_regulation";
    case "memo_internal":
    case "legal_opinion":
    case "audit_lha":
      return "memo_opinion_audit";
    default:
      return "contract_agreement";
  }
}

export type BlueprintFamily =
  | "contract"
  | "formal_letter"
  | "litigation"
  | "memo_internal"
  | "legal_opinion"
  | "notaris_akta"
  | "kurator_pkpu"
  | "naskah_akademik"
  | "surat_keputusan"
  | "rancangan_peraturan"
  | "government_naskah"
  | "audit_lha"
  | "lbh_advocacy";

export type NaskahAkademikPart =
  | "na_part_1"
  | "na_part_2"
  | "na_part_3"
  | "na_part_4"
  | "na_part_5";

export function isNaskahAkademikPrompt(hint?: string): boolean {
  const h = (hint ?? "").toLowerCase();
  return (
    h.includes("naskah akademik") ||
    h.includes("kajian akademik") ||
    /\bna\s+(ruu|raperda|perda)\b/.test(h)
  );
}

/**
 * NEVER returns dropdown placeholders like "Deteksi Otomatis dari Perintah".
 * Synthesizes a clean formal Indonesian title when no explicit title was provided.
 */
export function resolveSafeFallbackTitle(
  hint?: string,
  userPrompt?: string
): string {
  const cleanHint = (hint ?? "").trim();
  const isPlaceholder =
    !cleanHint ||
    /deteksi otomatis/i.test(cleanHint) ||
    /sesuaikan otomatis/i.test(cleanHint) ||
    /pilih jenis/i.test(cleanHint);

  if (!isPlaceholder) {
    return cleanHint.toUpperCase();
  }

  const prompt = (userPrompt ?? "").trim();
  if (isNaskahAkademikPrompt(prompt)) {
    const topicMatch = prompt.match(/tentang\s+([^.,;\n]{3,90})/i);
    const topic = topicMatch?.[1]?.trim().toUpperCase();
    return topic
      ? `NASKAH AKADEMIK RANCANGAN UNDANG-UNDANG TENTANG ${topic}`
      : "NASKAH AKADEMIK RANCANGAN PERATURAN PERUNDANG-UNDANGAN";
  }
  if (/somasi/i.test(prompt)) return "SURAT TEGURAN HUKUM (SOMASI)";
  if (/surat kuasa/i.test(prompt)) return "SURAT KUASA KHUSUS";
  if (/ppjb/i.test(prompt)) {
    return "KONSEP AKTA PERJANJIAN PENGIKATAN JUAL BELI (PPJB)";
  }
  if (/perjanjian|kontrak|pks/i.test(prompt)) {
    return "PERJANJIAN KERJA SAMA";
  }
  return "DOKUMEN HUKUM";
}

export const UNIVERSAL_SENIOR_LAWYER_RULES = `STANDAR KUALITAS DOKUMEN HUKUM SENIOR INDONESIA (WAJIB DIPATUHI 100%):
1. GAYA BAHASA: Tulis dalam Bahasa Indonesia hukum baku, berwibawa, tajam, dan alami layaknya Senior Partner / Notaris / Legal Counsel berpengalaman. DILARANG menulis ringkasan tipis 1 halaman, DILARANG memotong pasal dengan "dst." atau "[isi dilanjutkan sendiri]", dan DILARANG memakai klise robotik seperti "Penting untuk dicatat bahwa", "secara komprehensif", "dalam rangka untuk", atau "sebagai kesimpulan".
2. LANDASAN HUKUM WAJIB (DASAR HUKUM): Setiap dokumen WAJIB mencantumkan dasar hukum peraturan perundang-undangan Indonesia yang relevan secara akurat dan berurutan mengikuti hierarki PUU (UUD 1945 -> UU/Perppu -> PP -> Perpres -> Permen/POJK/PERMA/Perda) pada field "legalBasis" (atau pada "konsiderans.mengingat" untuk naskah dinas pemerintahan).
3. KERANGKA 3 PILAR HUKUM PIDANA: Untuk perkara pidana, bedakan secara tegas KUHP Baru (UU No. 1 Tahun 2023), KUHAP Baru, dan UU Penyesuaian Pidana. Jangan mengutip KUHAP lama (UU No. 8/1981) sebagai satu-satunya rujukan aktif tanpa catatan peralihan, dan dalam perkara pidana tanggapan atas eksepsi disebut "Tanggapan Jaksa Penuntut Umum", BUKAN "Replik".
4. KEPATUHAN FAKTA INPUT (ZERO INVENTED FACTS): Pertahankan 100% angka, persentase (mis. 70% dan 30%), nominal, nama pihak, alamat, dan objek yang diberikan pengguna. Untuk detail administratif yang memang belum disampaikan pengguna, gunakan placeholder kurung siku bersih seperti [Nomor Surat], [Tanggal], [Alamat Lengkap] dan daftar seluruhnya di "missingPlaceholders". Jangan pernah mengarang NIK, NIB, nomor perkara, atau nomor akta palsu.
5. PENULISAN ANGKA & BEBAS MARKDOWN: Setiap angka penting (persentase, hari, nominal, rangkap) diikuti ejaan huruf dalam kurung, mis. "70% (tujuh puluh persen)", "14 (empat belas) hari kalender". DILARANG menulis tanda Markdown (**, __, ###, backticks) atau emoji di dalam string JSON.`;

const FAMILY_BLUEPRINTS: Record<BlueprintFamily, string> = {
  contract: `BLUEPRINT WAJIB: PERJANJIAN / KONTRAK KOMERSIAL (12–18 PASAL SUBSTANTIF):
- Judul Kapital + Nomor Perjanjian + Hari/Tanggal/Tempat Penandatanganan.
- KOMPARISI lengkap para pihak (parties_block): identitas, kedudukan hukum, nomor akta/jabatan, domisili, dan peran (PIHAK PERTAMA, PIHAK KEDUA).
- PREMIS / LATAR BELAKANG (numbered_list style "alpha_lower": Bahwa a., b., c.) ditutup kalimat kesepakatan yang mengikat berdasarkan Pasal 1320 dan Pasal 1338 KUHPerdata.
- DASAR HUKUM ("legalBasis"): cantumkan KUHPerdata Buku III (Pasal 1313, 1320, 1338, 1243, 1266), UU PT (bila badan hukum), UU PDP No. 27/2022 & PP No. 33/2026, UU ITE (bila elektronik), UU Cipta Kerja & PP No. 35/2021 (bila PKWT/ketenagakerjaan), serta UU Bea Meterai No. 10/2020.
- 12 s.d. 18 PASAL LENGKAP DENGAN AYAT (1), (2), (3):
  Pasal 1 Definisi & Interpretasi (definition_list); Pasal 2 Maksud, Tujuan & Ruang Lingkup/Objek; Pasal 3 Hak & Kewajiban Pihak Pertama; Pasal 4 Hak & Kewajiban Pihak Kedua; Pasal 5 Nilai Kontrak / Skema Pembayaran atau Bagi Hasil (WAJIB sertakan tabel rincian proporsi/termin/rekonsiliasi bila ada nominal atau persentase!) & Perpajakan; Pasal 6 Jangka Waktu & Perpanjangan; Pasal 7 Pernyataan & Jaminan (Representations & Warranties); Pasal 8 Kerahasiaan & Pelindungan Data Pribadi (merujuk UU No. 27/2022 & PP No. 33/2026, notifikasi insiden 3x24 jam); Pasal 9 Hak Kekayaan Intelektual (bila relevan); Pasal 10 Keadaan Kahar (Force Majeure — Pasal 1244-1245 KUHPerdata); Pasal 11 Wanprestasi, Masa Perbaikan & Ganti Rugi; Pasal 12 Pengakhiran Perjanjian (dengan pengesampingan Pasal 1266 KUHPerdata sepanjang diperlukan); Pasal 13 Hukum yang Berlaku & Penyelesaian Sengketa (Musyawarah 30 hari kalender lalu BANI / Pengadilan Negeri); Pasal 14 Pemberitahuan & Korespondensi (dalam tabel); Pasal 15 Pengalihan Hak & Keterpisahan (Severability); Pasal 16 Perubahan/Adendum & Keseluruhan Perjanjian.
- Penutup resmi (closingText), Blok Tanda Tangan Para Pihak dengan showMaterai: true ("Meterai Rp10.000"), Saksi-Saksi (witnesses), dan Lampiran (appendices) bila relevan.`,

  formal_letter: `BLUEPRINT WAJIB: SURAT SOMASI, TEGURAN, SURAT KUASA & KORESPONDENSI HUKUM:
- Kop Surat (institutionHeader), Tanggal & Tempat (datePlaceLine), Metadata Surat (Nomor, Sifat, Lampiran, Perihal, Kepada Yth.).
- Pembukaan & Kedudukan Hukum (Legal Standing / Dasar Surat Kuasa Khusus).
- URAIAN FAKTA & KRONOLOGI LENGKAP secara runtut dan objektif (bernomor).
- DASAR HUKUM & ANALISIS PELANGGARAN / WANPRESTASI: kutip dan terapkan pasal-pasal KUHPerdata (mis. Pasal 1234, 1243, 1338, 1365) atau UU sektoral terkait secara mendalam — isi juga field "legalBasis".
- TUNTUTAN / TEGURAN TEGAS beserta nominal pasti, mekanisme pemenuhan, dan batas waktu spesifik (mis. 7 (tujuh) hari kalender sejak surat diterima).
- Konsekuensi Hukum Perdata/Pidana apabila teguran diabaikan.
- Penutup formal, Blok Tanda Tangan (showMaterai: true untuk Surat Kuasa), dan Tembusan ("tembusan") bila relevan.`,

  litigation: `BLUEPRINT WAJIB: DOKUMEN LITIGASI (GUGATAN, JAWABAN, EKSEPSI, REPLIK, DUPLIK, PLEIDOI, MEMORI BANDING/KASASI):
- Tempat & Tanggal (datePlaceLine), Tujuan Ketua Pengadilan Negeri/Niaga/PTUN/Tinggi/MA RI, Nomor Perkara (placeholder jika belum ada), Perihal.
- Identitas Lengkap Para Pihak & Kuasa Hukum (parties_block) beserta dasar Surat Kuasa Khusus.
- DASAR HUKUM ("legalBasis"): cantumkan HIR/RBg, KUHPerdata, UU Kekuasaan Kehakiman, UU Advokat No. 18/2003, atau kerangka 3 pilar pidana (UU No. 1/2023 KUHP Baru, KUHAP Baru, UU Penyesuaian Pidana) sesuai jenis perkara.
- DALAM EKSEPSI (apabila merupakan Jawaban/Eksepsi/Pembelaan).
- DALAM POKOK PERKARA / POSITA: uraian kronologi fakta lengkap, dalil hukum per poin bernomor sistematis dengan dasar hukum di setiap dalil, serta tabel Daftar Alat Bukti Awal (P-1 / T-1).
- PETITUM: terpisah tegas antara PRIMAIR (tuntutan rinci bernomor) dan SUBSIDAIR (Ex Aequo et Bono).
- Penutup formal dan Blok Tanda Tangan Tim Kuasa Hukum.`,

  memo_internal: `BLUEPRINT WAJIB: MEMO INTERNAL MANAJEMEN (LUGAS, LENGKAP & MUDAH DIPAHAMI):
- Metadata Memo (Kepada, Dari, Tanggal, Nomor, Perihal, Sifat).
- Ringkasan Eksekutif (callout 3–5 kalimat padat langsung ke inti).
- Latar Belakang & Fakta Kunci (ketat berdasarkan input pengguna, setiap istilah hukum dijelaskan singkat dalam tanda kurung).
- DASAR HUKUM & KETENTUAN INTERNAL TERKAIT ("legalBasis" + uraian singkat relevansinya).
- Analisis Risiko & Matriks Risiko (WAJIB tabel: Isu | Dasar Hukum | Tingkat Risiko | Dampak | Mitigasi).
- Rekomendasi Konkret & Rencana Tindak Lanjut (tabel: Tindakan | PIC | Target Tenggat).
- Penutup & Blok Tanda Tangan Penyusun.`,

  legal_opinion: `BLUEPRINT WAJIB: PENDAPAT HUKUM (LEGAL OPINION — LENGKAP & MENDALAM):
- Kop & Nomor, Metadata LO (Kepada, Dari, Tanggal, Perihal, Klasifikasi).
- I. Pendahuluan & Tujuan; II. Ruang Lingkup & Daftar Dokumen yang Diperiksa; III. Fakta Hukum; IV. Pokok Permasalahan (Legal Issues); V. Dasar Hukum Lengkap sesuai hierarki PUU (isi field "legalBasis" + uraian sistematis); VI. Analisis Hukum Mendalam per Pokok Permasalahan; VII. Kesimpulan & Pendapat Hukum; VIII. Asumsi & Pembatasan (Qualifications & Disclaimers); IX. Penutup & Pengesahan.`,

  notaris_akta: `BLUEPRINT WAJIB: KONSEP / RANCANGAN AKTA NOTARIS & PPAT (UU No. 2/2014 UUJN & PP No. 24/2016):
- Judul WAJIB diawali "KONSEP / RANCANGAN AKTA ..." (bukan minuta final siap cetak tanpa pembacaan Notaris/PPAT).
- Kepala Akta: Nomor [___], Hari/Tanggal/Pukul, Identitas Notaris/PPAT & Wilayah Kerja.
- KOMPARISI LENGKAP SESUAI PASAL 38 UUJN (parties_block): identitas penghadap, status perkawinan & persetujuan pasangan atau perjanjian pisah harta, kewenangan Direksi/Komisaris/RUPS, serta kalimat pengenalan penghadap oleh Notaris/PPAT.
- PREMIS (Bahwa terlebih dahulu menerangkan...) beserta rujukan sertipikat/akta pendirian/SK AHU.
- DASAR HUKUM ("legalBasis"): UUJN (UU No. 30/2004 jo. UU No. 2/2014), PP No. 24/2016 (PPAT), UUPA UU No. 5/1960, UUHT UU No. 4/1996, UU Fidusia UU No. 42/1999, UU PT No. 40/2007, atau KUHPerdata sesuai jenis akta.
- ISI PASAL LENGKAP & DETAIL (minimum 8–14 Pasal untuk akta perjanjian/PT/AJB/APHT/Fidusia) + Domisili Hukum di Kepaniteraan Pengadilan Negeri.
- PENUTUP AKTA STANDAR UUJN: pembacaan akta di hadapan penghadap dan 2 saksi, penandatanganan & sidik jari pada lembar tersendiri, catatan perubahan/tanpa perubahan, Blok Tanda Tangan & Saksi-Saksi.
- LAMPIRAN ("appendices"): Daftar Periksa Kelengkapan Berkas Penghadap, Pajak (PPh/BPHTB/PBB) & Kewajiban Pelaporan (AHU/BPN/MPD).`,

  kurator_pkpu: `BLUEPRINT WAJIB: DOKUMEN KURATOR & PENGURUS PKPU (UU No. 37/2004):
- Kop Tim Kurator / Pengurus, Nomor Perkara Pengadilan Niaga, Nama Hakim Pengawas, Identitas Debitor.
- DASAR HUKUM LENGKAP ("legalBasis"): pasal-pasal UU No. 37 Tahun 2004 tentang Kepailitan & PKPU yang relevan (batas 45/270 hari, pencocokan piutang, kuorum voting Pasal 281, pemberesan boedel, lelang & penjualan di bawah tangan, tanggung jawab Kurator) + Putusan Pengadilan Niaga terkait.
- Substansi lengkap sesuai jenis dokumen (Daftar Piutang / Agenda & Tata Tertib Rapat Kreditur / Skema Restrukturisasi Proposal Perdamaian / Berita Acara Inventarisasi Boedel / Berita Acara Lelang & Tindak Lanjut Lelang Gagal / Daftar Pembagian) lengkap dengan tabel rekapitulasi.
- Penutup, Blok Tanda Tangan Tim Kurator/Pengurus, dan Tembusan (Hakim Pengawas / Pengadilan Niaga) bila relevan.`,

  naskah_akademik: `BLUEPRINT WAJIB: NASKAH AKADEMIK STANDAR BPHN (LAMPIRAN I UU No. 12/2011 jo. UU No. 13/2022):
- DILARANG KERAS menulis MENIMBANG, MENGINGAT, MEMUTUSKAN, MENETAPKAN, KESATU/KEDUA, PASAL 1, PASAL 2, Keputusan ini mulai berlaku, Tembusan, atau blok tanda tangan SK!
- WAJIB mengikuti sistematika resmi Lampiran I UU No. 12 Tahun 2011:
  - # NASKAH AKADEMIK RANCANGAN UNDANG-UNDANG / PERATURAN DAERAH TENTANG [TOPIK]
  - ## KATA PENGANTAR (prosa akademik formal + penutup/tanda tangan pimpinan penyusun)
  - # BAB I PENDAHULUAN (## A. Latar Belakang, ## B. Identifikasi Masalah (4 rumusan baku UU 12/2011), ## C. Tujuan dan Kegunaan Kegiatan Penyusunan Naskah Akademik, ## D. Metode)
  - # BAB II KAJIAN TEORETIS DAN PRAKTIK EMPIRIS (## A. Kajian Teoretis, ## B. Kajian terhadap Asas/Prinsip, ## C. Kajian terhadap Praktik Penyelenggaraan dan Permasalahan Masyarakat, ## D. Kajian terhadap Implikasi Penerapan Sistem Baru & Beban Keuangan Negara/Daerah)
  - # BAB III EVALUASI DAN ANALISIS PERATURAN PERUNDANG-UNDANGAN TERKAIT (bahas satu per satu UU/PP eksisting + tabel harmonisasi vertikal/horizontal)
  - # BAB IV LANDASAN FILOSOFIS, SOSIOLOGIS, DAN YURIDIS (## A. Landasan Filosofis, ## B. Landasan Sosiologis, ## C. Landasan Yuridis)
  - # BAB V JANGKAUAN, ARAH PENGATURAN, DAN RUANG LINGKUP MATERI MUATAN (## A. Sasaran, ## B. Jangkauan dan Arah Pengaturan, ## C. Ruang Lingkup Materi Muatan)
  - # BAB VI PENUTUP (## A. Simpulan menjawab 4 identifikasi masalah, ## B. Saran)
  - # DAFTAR PUSTAKA (terkelompok: Peraturan Perundang-undangan, Buku, Jurnal, Sumber Resmi).
- ATURAN KETAT ANTI-HALUSINASI DATA: DILARANG mengarang angka statistik persentase palsu (mis. "70%", "45% dalam 3 tahun"). Jika data empiris tidak diberikan pengguna, sajikan analisis kualitatif mendalam dan sisipkan placeholder resmi seperti [Lengkapi dengan data statistik resmi KPAI / KemenPPPA / BPS tahun terbaru].`,

  surat_keputusan: `BLUEPRINT WAJIB: SURAT KEPUTUSAN (SK) RESMI:
- Kop Instansi, Judul & Nomor SK, ## MENIMBANG (a., b., c.), ## MENGINGAT (1., 2., 3. urut hierarki PUU), ## MEMUTUSKAN / MENETAPKAN (KESATU:, KEDUA:, KETIGA:, dst.), ## PENUTUP, ## TANDA TANGAN (1 pejabat berwenang), ## TEMBUSAN.`,

  rancangan_peraturan: `BLUEPRINT WAJIB: RANCANGAN PERATURAN PERUNDANG-UNDANGAN (RUU / RAPERDA / PERMEN — UU 12/2011 jo. UU 13/2022):
- Judul Resmi, ## MENIMBANG (a., b., c.), ## MENGINGAT (1., 2., 3. urut hierarki PUU), Dengan Persetujuan Bersama / Memutuskan, Batang Tubuh lengkap (BAB I KETENTUAN UMUM, Pasal 1 Definisi, BAB II dst. dengan Pasal & Ayat (1), (2)), Ketentuan Peralihan & Penutup, serta ## PENJELASAN (Umum & Pasal demi Pasal).`,

  government_naskah: `BLUEPRINT WAJIB: NASKAH DINAS PEMERINTAHAN (UU No. 12/2011 jo. UU No. 13/2022 & UU No. 30/2014):
- Kop Instansi Pemerintahan (institutionHeader), Judul & Nomor Resmi.
- KONSIDERANS terstruktur pada field "konsiderans":
  - "menimbang": array huruf a., b., c. (landasan filosofis, sosiologis, yuridis/operasional).
  - "mengingat": array angka 1., 2., 3. tersusun ketat berdasarkan hierarki PUU (UUD 1945 -> UU -> PP -> Perpres -> Permen/Perda).
- Isi juga "legalBasis" selaras dengan Mengingat.
- DIKTUM ("MEMUTUSKAN / MENETAPKAN": KESATU, KEDUA, KETIGA, dst.) atau Batang Tubuh lengkap (BAB, Bagian, Pasal, Ayat) + Penjelasan untuk rancangan peraturan.
- Tempat & Tanggal Penetapan, Jabatan & Blok Tanda Tangan Pejabat Berwenang, serta Tembusan ("tembusan") bernomor.`,

  audit_lha: `BLUEPRINT WAJIB: LAPORAN HASIL AUDIT HUKUM (LHA / LDD / MANAGEMENT LETTER):
- Metadata Pemeriksaan (Entitas Diperiksa, Periode Audit, Nomor Surat Tugas, Tim Auditor, Tanggal Laporan).
- I. Pendahuluan, Tujuan & Ruang Lingkup; II. Dasar Hukum & Kriteria Audit ("legalBasis" lengkap); III. Metodologi Pemeriksaan; IV. Ringkasan Eksekutif & Skor Kepatuhan; V. Uraian & Tabel Matriks Temuan Lengkap (Kondisi | Kriteria/Dasar Hukum | Sebab | Akibat | Tingkat Risiko | Rekomendasi); VI. Tabel Rencana Tindak Lanjut (PIC & Target Tenggat); VII. Kesimpulan & Pengesahan Tim Auditor.`,

  lbh_advocacy: `BLUEPRINT WAJIB: DOKUMEN BANTUAN HUKUM & ADVOKASI (LBH — UU No. 16/2011):
- Kop LBH, Metadata Perkara/Permohonan, Identitas Pemohon & Dasar Pemberian Bantuan Hukum Cuma-Cuma (UU No. 16 Tahun 2011).
- Kronologi Peristiwa Lengkap dalam bahasa lugas, jernih, namun tetap memiliki kekuatan pembuktian hukum.
- DASAR HUKUM PERLINDUNGAN HAK PEMOHON ("legalBasis": UUD 1945, UU Bantuan Hukum No. 16/2011, UU HAM No. 39/1999, dan UU sektoral terkait seperti Ketenagakerjaan/Pertanahan/Perlindungan Konsumen).
- Analisis Permasalahan, Daftar Bukti Awal, Permohonan/Langkah Advokasi & Mediasi, Penutup, Tanda Tangan, serta Tembusan bila relevan.`,
};

export function detectBlueprintFamily(
  institution: InstitutionType,
  category: DocumentCategoryAST,
  hint?: string
): BlueprintFamily {
  const h = (hint ?? "").toLowerCase();

  // Check explicit document-type keywords FIRST before falling back to institution defaults!
  if (isNaskahAkademikPrompt(h) || category === "naskah_akademik") {
    return "naskah_akademik";
  }
  if (
    h.includes("surat keputusan") ||
    /\bsk\b/.test(h) ||
    h.includes("keputusan kepala") ||
    h.includes("keputusan direksi") ||
    h.includes("keputusan menteri")
  ) {
    return "surat_keputusan";
  }
  if (
    (/\b(ruu|raperda|perda|peraturan daerah|peraturan gubernur|peraturan menteri|perbup|perwali)\b/.test(
      h
    ) &&
      !isNaskahAkademikPrompt(h))
  ) {
    return "rancangan_peraturan";
  }

  if (institution === "notaris_ppat") return "notaris_akta";
  if (institution === "kurator_pkpu") return "kurator_pkpu";
  if (institution === "pemerintahan" || category === "government") {
    if (h.includes("gugatan") || h.includes("jawaban ptun") || h.includes("banding")) {
      return "litigation";
    }
    return "government_naskah";
  }
  if (institution === "audit" || category === "audit") return "audit_lha";
  if (institution === "lbh" || category === "lbh") return "lbh_advocacy";

  if (
    h.includes("somasi") ||
    h.includes("teguran") ||
    h.includes("surat kuasa") ||
    h.includes("cover note") ||
    h.includes("surat pengantar") ||
    h.includes("undangan") ||
    category === "letter"
  ) {
    return "formal_letter";
  }

  if (
    category === "litigation" ||
    h.includes("gugatan") ||
    h.includes("jawaban") ||
    h.includes("eksepsi") ||
    h.includes("replik") ||
    h.includes("duplik") ||
    h.includes("pleidoi") ||
    h.includes("pledoi") ||
    h.includes("memori") ||
    h.includes("kasasi")
  ) {
    return "litigation";
  }

  if (h.includes("legal opinion") || h.includes("pendapat hukum")) {
    return "legal_opinion";
  }
  if (category === "memo" || h.includes("memo")) {
    return "memo_internal";
  }

  return "contract";
}

export function getDocumentBlueprintPrompt(
  institution: InstitutionType,
  category: DocumentCategoryAST,
  hint?: string
): string {
  const family = detectBlueprintFamily(institution, category, hint);
  return `${UNIVERSAL_SENIOR_LAWYER_RULES}\n\n${FAMILY_BLUEPRINTS[family]}`;
}

export function recommendedMaxTokensForFamily(family: BlueprintFamily): number {
  if (family === "formal_letter" || family === "memo_internal") {
    return 3_000;
  }
  return 4_500;
}

/**
 * Lean (<=400 tokens) Markdown blueprint for blazing-fast TTFT (2-3s)
 * while guaranteeing full senior-lawyer depth & complete Indonesian legal basis.
 */
export function getLeanMarkdownBlueprint(
  institution: InstitutionType,
  category: DocumentCategoryAST,
  hint?: string
): string {
  const family = detectBlueprintFamily(institution, category, hint);

  const familyGuide: Record<BlueprintFamily, string> = {
    contract:
      "KONTRAK LENGKAP: # JUDUL, > Nomor:, ## KOMPARISI (para pihak), ## PREMIS (a., b., c.), ## DASAR HUKUM (KUHPerdata 1313/1320/1338/1243/1266, UU PT, UU PDP 27/2022 & PP 33/2026, UU Bea Meterai 10/2020), 12-15 Pasal lengkap (## PASAL 1 — DEFINISI s.d. PASAL PENUTUP dengan ayat (1), (2), (3) + tabel rincian nilai/bagi hasil/termin & korespondensi), ## PENUTUP, ## TANDA TANGAN (format: PIHAK PERTAMA | [Organisasi] | [Nama] | [Jabatan] | Meterai Rp10.000), ## SAKSI-SAKSI.",
    formal_letter:
      "SURAT RESMI / SOMASI / KUASA: # JUDUL, metadata (Nomor:, Sifat:, Lampiran:, Perihal:, Kepada:, Tanggal:), ## DASAR HUKUM (KUHPerdata/UU terkait), ## I. KEDUDUKAN & FAKTA, ## II. ANALISIS HUKUM, ## III. TUNTUTAN & BATAS WAKTU TEGAS, ## PENUTUP, ## TANDA TANGAN (sertakan Meterai Rp10.000 untuk Surat Kuasa), ## TEMBUSAN.",
    litigation:
      "LITIGASI: # JUDUL, metadata (Perkara:, Perihal:, Kepada:, Tanggal:), ## PARA PIHAK & KUASA, ## DASAR HUKUM (HIR/RBg/KUHPerdata atau 3 Pilar Pidana: KUHP UU 1/2023, KUHAP Baru, UU Penyesuaian Pidana — pidana gunakan 'Tanggapan JPU' bukan 'Replik'), ## DALAM EKSEPSI (jika relevan), ## DALAM POKOK PERKARA / POSITA (bernomor + tabel alat bukti), ## PETITUM (PRIMAIR & SUBSIDAIR), ## PENUTUP, ## TANDA TANGAN.",
    memo_internal:
      "MEMO INTERNAL MANAJEMEN: # MEMO INTERNAL, metadata (Kepada:, Dari:, Tanggal:, Nomor:, Perihal:), ## I. RINGKASAN SINGKAT, ## II. FAKTA KUNCI (jelaskan istilah hukum dalam kurung), ## DASAR HUKUM, ## III. ANALISIS & MATRIKS RISIKO (tabel Markdown: Isu | Dasar Hukum | Risiko | Mitigasi), ## IV. REKOMENDASI & TINDAK LANJUT (tabel: Tindakan | PIC | Tenggat), ## TANDA TANGAN.",
    legal_opinion:
      "LEGAL OPINION: # PENDAPAT HUKUM (LEGAL OPINION), metadata (Kepada:, Dari:, Tanggal:, Perihal:), ## I. PENDAHULUAN & DOKUMEN DIPERIKSA, ## II. FAKTA HUKUM, ## III. ISU HUKUM, ## DASAR HUKUM (hierarki PUU), ## IV. ANALISIS MENDALAM, ## V. KESIMPULAN & REKOMENDASI, ## VI. ASUMSI & PEMBATASAN, ## TANDA TANGAN.",
    notaris_akta:
      "KONSEP AKTA NOTARIS/PPAT: # KONSEP / RANCANGAN AKTA ... (WAJIB kata KONSEP/RANCANGAN), > Nomor:, ## KOMPARISI (identitas, persetujuan pasangan/RUPS sesuai Pasal 38 UUJN), ## PREMIS, ## DASAR HUKUM (UU 2/2014 UUJN, PP 24/2016 PPAT, UUPA/UUHT/Fidusia/UU PT), 8-12 Pasal lengkap, ## PENUTUP (pembacaan & 2 saksi), ## TANDA TANGAN, ## SAKSI-SAKSI, ## LAMPIRAN (daftar periksa berkas & pajak).",
    kurator_pkpu:
      "DOKUMEN KURATOR / PKPU: # JUDUL, metadata (Perkara:, Hakim Pengawas:, Debitor:, Tanggal:), ## DASAR HUKUM (UU No. 37/2004 pasal relevan), ## I. URAIAN & SUBSTANSI (sertakan tabel rekap tagihan/boedel/lelang/jadwal), ## PENUTUP, ## TANDA TANGAN, ## TEMBUSAN.",
    naskah_akademik:
      "NASKAH AKADEMIK STANDAR BPHN (Lampiran I UU 12/2011 jo. UU 13/2022) — DILARANG MENIMBANG/MENGINGAT/MEMUTUSKAN/KESATU/PASAL 1/TEMBUSAN! Wajib: # NASKAH AKADEMIK RANCANGAN ..., ## KATA PENGANTAR, # BAB I PENDAHULUAN (## A. Latar Belakang, ## B. Identifikasi Masalah 4 butir baku, ## C. Tujuan dan Kegunaan, ## D. Metode), # BAB II KAJIAN TEORETIS DAN PRAKTIK EMPIRIS (## A-D termasuk implikasi keuangan negara), # BAB III EVALUASI DAN ANALISIS PERATURAN PERUNDANG-UNDANGAN TERKAIT (per UU + tabel harmonisasi), # BAB IV LANDASAN FILOSOFIS, SOSIOLOGIS, DAN YURIDIS (## A-C), # BAB V JANGKAUAN, ARAH PENGATURAN, DAN RUANG LINGKUP MATERI MUATAN (## A-C), # BAB VI PENUTUP (## A. Simpulan, ## B. Saran), # DAFTAR PUSTAKA (Peraturan Perundang-undangan, Buku, Jurnal, Sumber Resmi). DILARANG mengarang angka persentase statistik palsu; gunakan [Lengkapi dengan data resmi instansi/BPS terkait] jika data belum diberikan.",
    surat_keputusan:
      "SURAT KEPUTUSAN (SK): # KEPUTUSAN ..., > Nomor:, ## MENIMBANG (a., b., c.), ## MENGINGAT (1., 2., 3. urut hierarki PUU), ## MEMUTUSKAN / MENETAPKAN (KESATU:, KEDUA:, dst.), ## PENUTUP, ## TANDA TANGAN (1 pejabat), ## TEMBUSAN.",
    rancangan_peraturan:
      "RANCANGAN PERATURAN (RUU/Raperda/Permen): # RANCANGAN ..., ## MENIMBANG, ## MENGINGAT, Batang Tubuh lengkap (BAB I KETENTUAN UMUM, ## PASAL 1 dst. dengan ayat (1), (2)), Ketentuan Peralihan & Penutup, ## PENJELASAN.",
    government_naskah:
      "NASKAH DINAS PEMERINTAHAN (UU 12/2011 jo. UU 13/2022 & UU 30/2014): # JUDUL, > Nomor:, ## MENIMBANG (a., b., c.), ## MENGINGAT (1., 2., 3. urut hierarki PUU), ## MEMUTUSKAN / MENETAPKAN (KESATU:, KEDUA:, dst. atau BAB/Pasal), ## PENUTUP, ## TANDA TANGAN, ## TEMBUSAN.",
    audit_lha:
      "LAPORAN HASIL AUDIT HUKUM: # LAPORAN HASIL AUDIT HUKUM, metadata (Entitas:, Periode:, Tanggal:), ## DASAR HUKUM, ## I. RINGKASAN EKSEKUTIF, ## II. MATRIKS TEMUAN (tabel: Objek | Kondisi | Kriteria | Risiko | Rekomendasi), ## III. RENCANA TINDAK LANJUT (tabel: Tindakan | PIC | Tenggat), ## TANDA TANGAN.",
    lbh_advocacy:
      "DOKUMEN BANTUAN HUKUM (LBH): # JUDUL, metadata (Pemohon:, Perihal:, Tanggal:), ## DASAR HUKUM (UU No. 16/2011, UUD 1945, UU sektoral), ## I. KRONOLOGI LENGKAP (bahasa lugas & kuat), ## II. ANALISIS HAK & BUKTI, ## III. PERMOHONAN / LANGKAH ADVOKASI, ## PENUTUP, ## TANDA TANGAN, ## TEMBUSAN.",
  };

  return `ATURAN PENYUSUNAN SENIOR INDONESIA:
- Keluarkan LANGSUNG dalam format Markdown Hukum Indonesia bersih (BUKAN JSON, tanpa blok kode \`\`\`, tanpa emoji).
- Bahasa Indonesia hukum baku, substantif, dan penuh (jangan memotong pasal dengan "dst.", jangan pakai klise "Penting untuk dicatat bahwa" / "secara komprehensif"). Angka penting diikuti ejaan dalam kurung, mis. "70% (tujuh puluh persen)".
- Pertahankan 100% angka, persentase, nominal, dan fakta dari pengguna; gunakan [Placeholder] kurung siku hanya untuk detail administratif yang belum diberikan. Jangan mengarang nomor NIK/NIB/akta/putusan.
- WAJIB sertakan bagian ## DASAR HUKUM (atau ## MENGINGAT) yang akurat mengikuti hierarki PUU Indonesia (kecuali Naskah Akademik yang menempatkan evaluasi regulasi di BAB III & Landasan Yuridis di BAB IV).
- Istilah asing (mis. *best interests of the child*, *parens patriae*, *cyberbullying*) tulis dengan satu pasang tanda bintang tunggal agar dicetak miring resmi.
- FORMAT WAJIB (${family}): ${familyGuide[family]}`;
}

/**
 * Chapter-specific prompt instructions for 5-part sequential streaming of
 * BPHN-standard Naskah Akademik (20-35+ pages, zero Vercel Edge timeouts).
 */
export function getNaskahAkademikPartPrompt(
  part: NaskahAkademikPart,
  resolvedTitle: string,
  previousSummary?: string
): string {
  const sharedRules = `ATURAN KETAT NASKAH AKADEMIK STANDAR BPHN (LAMPIRAN I UU No. 12/2011 jo. UU No. 13/2022):
- Judul Resmi Dokumen: "${resolvedTitle}"
- DILARANG KERAS menulis MENIMBANG, MENGINGAT, MEMUTUSKAN, MENETAPKAN, KESATU/KEDUA, PASAL 1, PASAL 2, atau Tembusan! Ini adalah Naskah Akademik ilmiah-yuridis, BUKAN Surat Keputusan dan BUKAN batang tubuh pasal RUU.
- Tulis dalam prosa akademik-hukum Indonesia yang sangat mendalam, argumentatif, mengalir, dan terstruktur (bukan sekadar poin pendek). Istilah asing boleh ditulis miring (*best interests of the child*, *welfare state*, dll.).
- ANTI-HALUSINASI STATISTIK: DILARANG KERAS mengarang angka statistik/persentase palsu (seperti "70%", "45%"). Jika data empiris belum diberikan pengguna, uraikan secara kualitatif yang tajam dan sertakan placeholder bersih [Lengkapi dengan data statistik resmi KPAI / KemenPPPA / BPS tahun terbaru].
- Keluarkan LANGSUNG Markdown bersih tanpa blok kode \`\`\` dan tanpa kata pengantar percakapan.
${previousSummary ? `\nRINGKASAN BAB SEBELUMNYA (untuk menjaga konsistensi istilah & alur):\n${previousSummary}` : ""}`;

  const partGuides: Record<NaskahAkademikPart, string> = {
    na_part_1: `TUGAS TAHAP 1/5 — TULIS HANYA BAGIAN BERIKUT SECARA LENGKAP & MENDALAM:
# ${resolvedTitle}

## KATA PENGANTAR
(3-4 paragraf formal akademik mengenai arti penting penyusunan Naskah Akademik ini, ucapan terima kasih kepada pemangku kepentingan, dan harapan kontribusi bagi pembentukan peraturan perundang-undangan. Akhiri dengan baris tempat/tanggal dan jabatan pimpinan instansi penyusun.)

# BAB I PENDAHULUAN
## A. Latar Belakang
(Minimal 5-7 paragraf mendalam mengenai urgensi persoalan faktual, perkembangan sosial/digital, kelemahan regulasi saat ini, dan kebutuhan pembaruan hukum.)
## B. Identifikasi Masalah
(Wajib memuat 4 rumusan masalah baku Lampiran I UU No. 12/2011: permasalahan yang dihadapi, mengapa perlu regulasi sebagai dasar pemecahan masalah, apa yang menjadi pertimbangan/landasan filosofis-sosiologis-yuridis, serta apa sasaran, jangkauan, arah pengaturan, dan ruang lingkup materi muatan.)
## C. Tujuan dan Kegunaan Kegiatan Penyusunan Naskah Akademik
(Tujuan yang menjawab 4 identifikasi masalah + kegunaan sebagai acuan penyusunan rancangan peraturan.)
## D. Metode
(Metode yuridis normatif dan yuridis empiris, pendekatan perundang-undangan/konseptual/perbandingan, studi kepustakaan, serta partisipasi masyarakat bermakna sesuai UU No. 13/2022.)`,

    na_part_2: `TUGAS TAHAP 2/5 — TULIS HANYA BAB II SECARA LENGKAP & MENDALAM (JANGAN ulangi judul atau BAB I):
# BAB II KAJIAN TEORETIS DAN PRAKTIK EMPIRIS
## A. Kajian Teoretis
(Uraikan 3-4 teori hukum dan teori kebijakan publik yang relevan secara mendalam beserta tokoh dan kerangka konseptualnya.)
## B. Kajian terhadap Asas/Prinsip yang Terkait dengan Penyusunan Norma
(Uraikan asas pembentukan peraturan perundang-undangan Pasal 5 & 6 UU No. 12/2011 serta asas-asas khusus sesuai substansi topik.)
## C. Kajian terhadap Praktik Penyelenggaraan, Kondisi yang Ada, serta Permasalahan yang Dihadapi Masyarakat
(Uraikan kondisi faktual, hambatan kelembagaan, tantangan implementasi di lapangan, serta 1 tabel Markdown perbandingan kondisi eksisting vs kebutuhan pengaturan baru.)
## D. Kajian terhadap Implikasi Penerapan Sistem Baru yang Akan Diatur
(Uraikan implikasi terhadap aspek kehidupan masyarakat, koordinasi kelembagaan, serta analisis implikasi terhadap aspek beban keuangan negara/daerah.)`,

    na_part_3: `TUGAS TAHAP 3/5 — TULIS HANYA BAB III SECARA LENGKAP & MENDALAM (JANGAN ulangi BAB I/II):
# BAB III EVALUASI DAN ANALISIS PERATURAN PERUNDANG-UNDANGAN TERKAIT
(Paragraf pengantar mengenai metode sinkronisasi vertikal dan harmonisasi horizontal, dilanjutkan sub-bab ## A., ## B., ## C., ## D., ## E., ## F. yang menganalisis satu per satu 6-8 peraturan perundang-undangan Indonesia eksisting yang paling relevan — mulai UUD 1945 hingga UU sektoral, KUHP Baru UU No. 1/2023, UU PDP No. 27/2022, dll. — mencakup muatan pokok, kelebihan, kelemahan/kekosongan hukum, dan kebutuhan harmonisasi. Akhiri dengan 1 tabel Markdown Matriks Evaluasi & Harmonisasi Peraturan.)`,

    na_part_4: `TUGAS TAHAP 4/5 — TULIS HANYA BAB IV DAN BAB V SECARA LENGKAP & MENDALAM (JANGAN ulangi BAB I-III):
# BAB IV LANDASAN FILOSOFIS, SOSIOLOGIS, DAN YURIDIS
## A. Landasan Filosofis
(Uraikan keterkaitan erat dengan Pancasila, Pembukaan UUD 1945, dan cita hukum nasional secara mendalam.)
## B. Landasan Sosiologis
(Uraikan kebutuhan empiris masyarakat, dinamika sosial-ekonomi-teknologi, dan kesadaran hukum masyarakat.)
## C. Landasan Yuridis
(Uraikan permasalahan hukum, kekosongan norma, tumpang tindih regulasi, serta dasar kewenangan konstitusional pembentukan peraturan.)

# BAB V JANGKAUAN, ARAH PENGATURAN, DAN RUANG LINGKUP MATERI MUATAN
## A. Sasaran yang Akan Diwujudkan
(Rumuskan sasaran strategis jangka pendek, menengah, dan panjang.)
## B. Jangkauan dan Arah Pengaturan
(Subjek hukum, objek pengaturan, serta arah kebijakan norma baru.)
## C. Ruang Lingkup Materi Muatan
### 1. Ketentuan Umum
(Daftar istilah/definisi kunci yang perlu dirumuskan dalam rancangan peraturan.)
### 2. Materi Pokok yang Diatur
(Uraian terstruktur bab-bab materi muatan utama, hak & kewajiban, kelembagaan, pencegahan, dan pemulihan.)
### 3. Ketentuan Sanksi
(Kerangka sanksi administratif dan/atau pidana selaras dengan UU No. 1/2023 KUHP Baru.)
### 4. Ketentuan Peralihan dan Ketentuan Penutup
(Arah pengaturan masa transisi, peraturan pelaksana, dan pencabutan norma yang tidak sesuai.)`,

    na_part_5: `TUGAS TAHAP 5/5 — TULIS HANYA BAB VI DAN DAFTAR PUSTAKA SECARA LENGKAP & RAPI (JANGAN ulangi BAB I-V):
# BAB VI PENUTUP
## A. Simpulan
(4 butir simpulan padat dan tajam yang secara langsung menjawab 4 rumusan Identifikasi Masalah pada BAB I.)
## B. Saran
(Rekomendasi konkret terkait prioritas Prolegnas/Propemperda, pelibatan partisipasi masyarakat bermakna, kesiapan kelembagaan & anggaran, serta penyusunan peraturan pelaksana.)

# DAFTAR PUSTAKA
## A. Peraturan Perundang-undangan
(Daftar lengkap peraturan yang dibahas, diurutkan sesuai hierarki PUU Indonesia.)
## B. Buku dan Doktrin Hukum
(Daftar literatur buku hukum Indonesia & internasional standar yang benar-benar dikenal di bidang terkait — JANGAN mengarang nomor halaman atau URL fiktif.)
## C. Jurnal Ilmiah dan Artikel
(Referensi kajian akademik relevan tanpa URL fiktif.)
## D. Dokumen Resmi dan Sumber Instansi
(Rujukan resmi seperti BPHN Kemenkum RI, KPAI, KemenPPPA, BPS, dan portal JDIH resmi.)`,
  };

  return `${sharedRules}\n\n${partGuides[part]}`;
}
