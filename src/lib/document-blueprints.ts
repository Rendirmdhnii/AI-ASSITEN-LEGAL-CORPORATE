import type { DocumentCategoryAST } from "@/types/document-ast";
import type { InstitutionType } from "@/types/legal";

export type BlueprintFamily =
  | "contract"
  | "formal_letter"
  | "litigation"
  | "memo_internal"
  | "legal_opinion"
  | "notaris_akta"
  | "kurator_pkpu"
  | "government_naskah"
  | "audit_lha"
  | "lbh_advocacy";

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

  government_naskah: `BLUEPRINT WAJIB: NASKAH DINAS & PERATURAN PEMERINTAHAN (UU No. 12/2011 jo. UU No. 13/2022 & UU No. 30/2014):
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
    government_naskah:
      "NASKAH DINAS / PERATURAN (UU 12/2011 jo. UU 13/2022 & UU 30/2014): # JUDUL, > Nomor:, ## MENIMBANG (a., b., c.), ## MENGINGAT (1., 2., 3. urut hierarki PUU), ## MEMUTUSKAN / MENETAPKAN (KESATU:, KEDUA:, dst. atau BAB/Pasal), ## PENUTUP, ## TANDA TANGAN, ## TEMBUSAN.",
    audit_lha:
      "LAPORAN HASIL AUDIT HUKUM: # LAPORAN HASIL AUDIT HUKUM, metadata (Entitas:, Periode:, Tanggal:), ## DASAR HUKUM, ## I. RINGKASAN EKSEKUTIF, ## II. MATRIKS TEMUAN (tabel: Objek | Kondisi | Kriteria | Risiko | Rekomendasi), ## III. RENCANA TINDAK LANJUT (tabel: Tindakan | PIC | Tenggat), ## TANDA TANGAN.",
    lbh_advocacy:
      "DOKUMEN BANTUAN HUKUM (LBH): # JUDUL, metadata (Pemohon:, Perihal:, Tanggal:), ## DASAR HUKUM (UU No. 16/2011, UUD 1945, UU sektoral), ## I. KRONOLOGI LENGKAP (bahasa lugas & kuat), ## II. ANALISIS HAK & BUKTI, ## III. PERMOHONAN / LANGKAH ADVOKASI, ## PENUTUP, ## TANDA TANGAN, ## TEMBUSAN.",
  };

  return `ATURAN PENYUSUNAN SENIOR INDONESIA:
- Keluarkan LANGSUNG dalam format Markdown Hukum Indonesia bersih (BUKAN JSON, tanpa blok kode \`\`\`, tanpa emoji).
- Bahasa Indonesia hukum baku, substantif, dan penuh (jangan memotong pasal dengan "dst.", jangan pakai klise "Penting untuk dicatat bahwa" / "secara komprehensif"). Angka penting diikuti ejaan dalam kurung, mis. "70% (tujuh puluh persen)".
- Pertahankan 100% angka, persentase, nominal, dan fakta dari pengguna; gunakan [Placeholder] kurung siku hanya untuk detail administratif yang belum diberikan. Jangan mengarang nomor NIK/NIB/akta/putusan.
- WAJIB sertakan bagian ## DASAR HUKUM (atau ## MENGINGAT) yang akurat mengikuti hierarki PUU Indonesia.
- FORMAT WAJIB (${family}): ${familyGuide[family]}`;
}
