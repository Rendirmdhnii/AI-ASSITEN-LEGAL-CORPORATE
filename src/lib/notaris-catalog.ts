import type {
  CaseBundlePreset,
  CatalogDocumentItem,
  InstitutionModuleDef,
} from "@/types/legal";

export const NOTARIS_MODULES: InstitutionModuleDef[] = [
  {
    id: "not-badan-usaha",
    institution: "notaris_ppat",
    category: "Badan Usaha & Badan Hukum (AHU / SABH / SABU)",
    label: "Badan Usaha & AHU",
    description:
      "Konsep akta pendirian dan perubahan PT, CV, Firma, Yayasan, Perkumpulan, jual beli saham, serta kelengkapan berkas AHU/OSS.",
  },
  {
    id: "not-perjanjian",
    institution: "notaris_ppat",
    category: "Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris",
    label: "Akta Perjanjian & Waris",
    description:
      "Konsep akta PPJB, PKS notariil, sewa menyewa, kuasa, perjanjian kawin, wasiat, SKHW, serta legalisasi dan waarmerking.",
  },
  {
    id: "not-ppat",
    institution: "notaris_ppat",
    category: "Akta PPAT & Pertanahan (BPN / ATR)",
    label: "Akta PPAT & Pertanahan",
    description:
      "Konsep akta AJB, Hibah, APHB, Tukar Menukar, Inbreng, APHT, SKMHT, dan verifikasi sertifikat, PPh, serta BPHTB.",
  },
  {
    id: "not-jaminan",
    institution: "notaris_ppat",
    category: "Jaminan Fidusia, Kredit & Kemitraan Bank",
    label: "Jaminan & Perbankan",
    description:
      "Konsep akta perjanjian kredit, jaminan fidusia, borgtocht, cessie, dan penerbitan Cover Note Notaris/PPAT untuk perbankan.",
  },
  {
    id: "not-pmpj",
    institution: "notaris_ppat",
    category: "Verifikasi Penghadap, PMPJ & Pelaporan Wajib",
    label: "PMPJ & Pelaporan Wajib",
    description:
      "Formulir PMPJ/CDD/EDD, pernyataan Beneficial Owner, daftar periksa kewenangan penghadap, serta laporan bulanan MPD, BPN, dan AHU Wasiat.",
  },
  {
    id: "not-protokol",
    institution: "notaris_ppat",
    category: "Protokol, Register Wajib & Kalkulator",
    label: "Protokol, Register & Kalkulator",
    description:
      "Generator Komparisi Otomatis, Kalkulator Pajak Properti & Biaya Akta, 7 Buku Register Wajib Notaris/PPAT, serta Preset Tenggat Lapor.",
  },
];

export const NOTARIS_DOCUMENTS: CatalogDocumentItem[] = [
  // =========================================================================
  // 1. Badan Usaha & Badan Hukum (AHU / SABH / SABU)
  // =========================================================================
  {
    id: "not-akta-pendirian-pt",
    institution: "notaris_ppat",
    category: "Badan Usaha & Badan Hukum (AHU / SABH / SABU)",
    name: "Konsep / Rancangan Akta Pendirian PT",
    shortDesc:
      "Rancangan akta pendirian Perseroan Terbatas sesuai UU No. 40/2007 jo. UU Cipta Kerja untuk diperiksa dan dibacakan di hadapan Notaris.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PENDIRIAN PERSEROAN TERBATAS (bukan minuta final), Kepala Akta (Pukul/Hari/Tanggal/Identitas Notaris), Komparisi Para Pendiri, Pasal 1 Nama & Tempat Kedudukan, Pasal 2 Jangka Waktu, Pasal 3 Maksud & Tujuan (KBLI), Pasal 4 Modal Dasar/Ditempatkan/Disetor, Pasal 5-15 Saham, RUPS, Direksi & Dewan Komisaris, Ketentuan Penutup (Susunan Pengurus & Kuasa AHU), Penutup Akta.",
  },
  {
    id: "not-akta-pkrups",
    institution: "notaris_ppat",
    category: "Badan Usaha & Badan Hukum (AHU / SABH / SABU)",
    name: "Konsep / Rancangan Akta Pernyataan Keputusan RUPS (PKRUPS) / Perubahan AD",
    shortDesc:
      "Rancangan akta pernyataan keputusan RUPS atau keputusan sirkuler untuk perubahan Anggaran Dasar, Direksi/Komisaris, atau permodalan.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PERNYATAAN KEPUTUSAN RAPAT / PERUBAHAN ANGGARAN DASAR, Kepala Akta, Komparisi Penghadap berdasarkan Kuasa RUPS, Premis (Riwayat Akta & Keputusan RUPS/Sirkuler), Amar Perubahan Pasal AD/Susunan Pengurus, Kuasa Pengurusan AHU (batas 30 hari sesuai Pasal 21 ayat 7 UU PT), Penutup Akta.",
  },
  {
    id: "not-akta-cv-firma",
    institution: "notaris_ppat",
    category: "Badan Usaha & Badan Hukum (AHU / SABH / SABU)",
    name: "Konsep / Rancangan Akta Pendirian CV / Firma / Persekutuan Perdata",
    shortDesc:
      "Rancangan akta pendirian badan usaha tidak berbadan hukum beserta pembagian sekutu aktif/pasif dan pendaftaran SABU.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PENDIRIAN PERSEKUTUAN KOMANDITER (CV) / FIRMA, Kepala Akta, Komparisi Para Sekutu, Nama & Kedudukan, Maksud & Tujuan (KBLI), Modal & Pemasukan, Kedudukan Sekutu Pengurus & Sekutu Komanditer, Pembagian Laba/Rugi, Pengunduran Diri/Pembubaran, Kuasa SABU, Penutup Akta.",
  },
  {
    id: "not-akta-yayasan",
    institution: "notaris_ppat",
    category: "Badan Usaha & Badan Hukum (AHU / SABH / SABU)",
    name: "Konsep / Rancangan Akta Pendirian Yayasan / Perkumpulan",
    shortDesc:
      "Rancangan akta pendirian yayasan sosial/keagamaan/kemanusiaan atau perkumpulan berbadan hukum lengkap dengan organ Pembina, Pengurus, dan Pengawas.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PENDIRIAN YAYASAN / PERKUMPULAN, Kepala Akta, Komparisi Pendiri, Nama & Tempat Kedudukan, Maksud & Tujuan serta Kegiatan, Kekayaan Awal yang Dipisahkan, Organ Pembina/Pengurus/Pengawas, Tahun Buku & Laporan Tahunan, Perubahan AD & Pembubaran, Penutup Akta.",
  },
  {
    id: "not-akta-jb-saham",
    institution: "notaris_ppat",
    category: "Badan Usaha & Badan Hukum (AHU / SABH / SABU)",
    name: "Konsep / Rancangan Akta Jual Beli Saham & Akuisisi",
    shortDesc:
      "Rancangan akta pemindahan hak atas saham PT beserta pernyataan jaminan penjual dan syarat persetujuan RUPS.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA JUAL BELI SAHAM, Kepala Akta, Komparisi Penjual & Pembeli (serta persetujuan pasangan/RUPS), Premis Kepemilikan Saham & Persetujuan RUPS, Objek & Harga Jual Beli Saham, Pernyataan & Jaminan Penjual, Penyerahan & Pencatatan dalam Daftar Pemegang Saham (DPS), Pajak & Biaya, Penutup Akta.",
  },
  {
    id: "not-sk-kemenkum-ahu",
    institution: "notaris_ppat",
    category: "Badan Usaha & Badan Hukum (AHU / SABH / SABU)",
    name: "SK Pengesahan / Persetujuan / Penerimaan Pemberitahuan Kemenkum (AHU)",
    shortDesc:
      "Dokumen resmi terbitan Kementerian Hukum (Ditjen AHU). Unggah untuk pemeriksaan kesesuaian nomor akta, tanggal, dan status badan hukum.",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Pemeriksaan kecocokan nama perseroan, nomor SK AHU, kesesuaian nomor & tanggal akta Notaris, serta batas 30/60 hari pelaporan.",
  },
  {
    id: "not-nib-oss-klien",
    institution: "notaris_ppat",
    category: "Badan Usaha & Badan Hukum (AHU / SABH / SABU)",
    name: "NIB (OSS), Sertifikat Standar & NPWP Badan Usaha Klien",
    shortDesc:
      "Dokumen resmi terbitan OSS BKPM dan DJP. Unggah untuk pengecekan kesesuaian KBLI dengan Pasal 3 Anggaran Dasar.",
    mode: "manage_and_check_only",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Validasi kesesuaian KBLI 5 digit, alamat domisili usaha, dan keselarasan data NPWP dengan Akta Pendirian/Perubahan.",
  },

  // =========================================================================
  // 2. Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris
  // =========================================================================
  {
    id: "not-akta-ppjb",
    institution: "notaris_ppat",
    category: "Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris",
    name: "Konsep / Rancangan Akta Perjanjian Pengikatan Jual Beli (PPJB)",
    shortDesc:
      "Rancangan akta PPJB tanah/bangunan lunas maupun bertahap sebelum penandatanganan AJB di hadapan PPAT.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PERJANJIAN PENGIKATAN JUAL BELI (PPJB), Kepala Akta, Komparisi Penjual & Pembeli, Premis Objek Sertifikat, Kesepakatan Harga & Cara Pembayaran, Syarat Penandatanganan AJB, Serah Terima Fisik, Jaminan Bebas Sengketa/Sita, Wanprestasi & Pembatalan, Kuasa (jika lunas), Penutup Akta.",
  },
  {
    id: "not-akta-pks-notariil",
    institution: "notaris_ppat",
    category: "Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris",
    name: "Konsep / Rancangan Akta Perjanjian Kerja Sama (PKS) / Joint Venture Notariil",
    shortDesc:
      "Rancangan akta perjanjian kerja sama komersial, investasi, atau bagi hasil dalam bentuk akta otentik.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PERJANJIAN KERJA SAMA, Kepala Akta, Komparisi Para Pihak, Premis, Ruang Lingkup & Kontribusi, Skema Bagi Hasil/Keuntungan, Pengelolaan & Audit, Kerahasiaan, Keadaan Memaksa, Wanprestasi & Pengakhiran, Domisili Hukum, Penutup Akta.",
  },
  {
    id: "not-akta-sewa-notariil",
    institution: "notaris_ppat",
    category: "Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris",
    name: "Konsep / Rancangan Akta Sewa Menyewa Notariil",
    shortDesc:
      "Rancangan akta perjanjian sewa menyewa bangunan komersial, ruko, lahan, atau gedung jangka panjang.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PERJANJIAN SEWA MENYEWA, Kepala Akta, Komparisi, Objek Sewa & Kondisi, Jangka Waktu & Opsi Perpanjangan, Harga Sewa & Uang Jaminan, Pajak (PPh Pasal 4 ayat 2 & PBB), Pemeliharaan & Larangan Alih Sewa, Pengosongan & Wanprestasi, Penutup Akta.",
  },
  {
    id: "not-akta-kuasa",
    institution: "notaris_ppat",
    category: "Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris",
    name: "Konsep / Rancangan Akta Kuasa (Kuasa Menjual / Kuasa Khusus / Umum)",
    shortDesc:
      "Rancangan akta pemberian kuasa otentik lengkap dengan batas kewenangan dan hak substitusi.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA KUASA, Kepala Akta, Komparisi Pemberi Kuasa, Identitas Penerima Kuasa, Uraian Tindakan Hukum yang Dikuasakan secara spesifik, Hak Substitusi/Retensi, Batas Berakhirnya Kuasa (Pasal 1813 KUHPerdata), Penutup Akta.",
  },
  {
    id: "not-akta-perjanjian-kawin",
    institution: "notaris_ppat",
    category: "Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris",
    name: "Konsep / Rancangan Akta Perjanjian Kawin (Pisah Harta / Prenup / Postnup)",
    shortDesc:
      "Rancangan akta perjanjian perkawinan pisah harta sebelum atau selama perkawinan (Putusan MK No. 69/PUU-XIII/2015).",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PERJANJIAN KAWIN, Kepala Akta, Komparisi Para Pihak, Pemisahan Harta Bawaan & Harta Perolehan, Pemisahan Utang & Kewajiban, Pengelolaan Harta Masing-Masing, Biaya Rumah Tangga, Pencatatan pada Dukcapil/KUA, Penutup Akta.",
  },
  {
    id: "not-akta-wasiat-skhw",
    institution: "notaris_ppat",
    category: "Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris",
    name: "Konsep / Rancangan Akta Wasiat & Surat Keterangan Hak Waris (SKHW)",
    shortDesc:
      "Rancangan akta wasiat umum/tertutup atau konsep SKHW beserta pengecekan legitieme portie dan kewajiban lapor AHU Wasiat.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA WASIAT / SURAT KETERANGAN HAK WARIS, Kepala Akta, Komparisi Penghadap & 2 Saksi, Riwayat Pewaris & Ahli Waris, Isi Wasiat/Penetapan Bagian Waris (dengan catatan verifikasi Daftar Pusat Wasiat AHU), Penutup Akta.",
  },
  {
    id: "not-legalisasi-waarmerking",
    institution: "notaris_ppat",
    category: "Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris",
    name: "Konsep Redaksi Legalisasi & Waarmerking (Surat di Bawah Tangan)",
    shortDesc:
      "Redaksi pengesahan tanda tangan di hadapan Notaris (legalisasi) atau pembukuan surat di bawah tangan (waarmerking).",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Nomor Register Legalisasi/Waarmerking, Redaksi Pengesahan/Pembukuan sesuai Pasal 15 ayat (2) UUJN, Tanggal, Tempat, Tanda Tangan & Cap Jabatan Notaris.",
  },
  {
    id: "not-identitas-penghadap",
    institution: "notaris_ppat",
    category: "Akta Perjanjian, Kuasa, Waris & Kewenangan Notaris",
    name: "KTP, KK, NPWP, Buku Nikah / Akta Kematian & Bukti Daftar Wasiat AHU",
    shortDesc:
      "Dokumen kependudukan resmi penghadap. Unggah untuk pemeriksaan konsistensi identitas, status perkawinan, dan persetujuan pasangan.",
    mode: "manage_and_check_only",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Pengecekan kecocokan nama, NIK, alamat, status kawin (kebutuhan persetujuan suami/istri atau perjanjian pisah harta), serta kewenangan bertindak.",
  },

  // =========================================================================
  // 3. Akta PPAT & Pertanahan (BPN / ATR)
  // =========================================================================
  {
    id: "not-akta-ajb",
    institution: "notaris_ppat",
    category: "Akta PPAT & Pertanahan (BPN / ATR)",
    name: "Konsep / Rancangan Akta Jual Beli (AJB) Tanah & Bangunan",
    shortDesc:
      "Rancangan akta AJB mengikuti susunan baku formulir PPAT (Perkaban/Permen ATR/BPN) lengkap dengan klausul jaminan dan perpajakan.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA JUAL BELI (PPAT), Kepala Akta PPAT (Nomor, Hari, Tanggal, Daerah Kerja PPAT), Komparisi Pihak Pertama (Penjual + Persetujuan Pasangan) & Pihak Kedua (Pembeli), Uraian Objek Hak Atas Tanah (SHM/SHGB, NIB, Surat Ukur, Luas, Letak), Harga Jual Beli & Kuitansi Lunas, Pasal 1-6 (Pemindahan Hak, Jaminan Bebas Sengketa/Sita, Serah Terima, Risiko, Pajak & Biaya, Domisili), Penutup & 2 Saksi.",
  },
  {
    id: "not-akta-hibah-aphb",
    institution: "notaris_ppat",
    category: "Akta PPAT & Pertanahan (BPN / ATR)",
    name: "Konsep / Rancangan Akta Hibah & Akta Pembagian Hak Bersama (APHB)",
    shortDesc:
      "Rancangan akta hibah tanah/bangunan antar keluarga atau akta pembagian hak bersama (waris/kepemilikan bersama).",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA HIBAH / AKTA PEMBAGIAN HAK BERSAMA (APHB), Kepala Akta PPAT, Komparisi Para Pihak & Hubungan Keluarga/Ahli Waris, Uraian Objek Tanah, Pernyataan Penyerahan/Pembagian Hak, Jaminan Bebas Sengketa, Catatan PPh/BPHTB (termasuk pengecekan pengecualian keluarga sedarah lurus), Penutup & Saksi.",
  },
  {
    id: "not-akta-tukar-inbreng",
    institution: "notaris_ppat",
    category: "Akta PPAT & Pertanahan (BPN / ATR)",
    name: "Konsep / Rancangan Akta Tukar Menukar & Inbreng (Pemasukan ke Perusahaan)",
    shortDesc:
      "Rancangan akta tukar menukar bidang tanah atau pemasukan hak atas tanah sebagai setoran modal (inbreng) ke PT.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA TUKAR MENUKAR / INBRENG, Kepala Akta PPAT, Komparisi & Dasar Persetujuan RUPS/Penilai Independen (KJPP untuk Inbreng), Uraian Objek Tanah, Nilai Transaksi/Setoran Saham, Pemindahan Hak & Jaminan, Kewajiban Pajak & Pendaftaran BPN (7 hari kerja), Penutup.",
  },
  {
    id: "not-akta-apht-skmht",
    institution: "notaris_ppat",
    category: "Akta PPAT & Pertanahan (BPN / ATR)",
    name: "Konsep / Rancangan Akta Pemberian Hak Tanggungan (APHT) & SKMHT",
    shortDesc:
      "Rancangan akta APHT atau Surat Kuasa Membebankan Hak Tanggungan (UU No. 4/1996) dengan pengingat batas waktu 1/3 bulan dan 7 hari kerja.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN APHT / SKMHT, Kepala Akta PPAT, Komparisi Pemberi & Pemegang Hak Tanggungan (Kreditur), Dasar Perjanjian Kredit, Nilai Hak Tanggungan & Peringkat, Uraian Objek Tanah, Janji-Janji Pasal 11 ayat (2) UUHT, Catatan Batas Waktu Pendaftaran HT-el (7 hari kerja) / SKMHT (1 bulan terdaftar, 3 bulan belum terdaftar), Penutup.",
  },
  {
    id: "not-checklist-balik-nama",
    institution: "notaris_ppat",
    category: "Akta PPAT & Pertanahan (BPN / ATR)",
    name: "Surat Pernyataan Tidak Sengketa & Daftar Periksa Balik Nama BPN",
    shortDesc:
      "Surat pernyataan penjual bebas sengketa/blokir serta daftar periksa kelengkapan berkas pendaftaran peralihan hak di Kantor Pertanahan.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Judul, Identitas Pemilik/Penjual, Uraian Sertifikat, Pernyataan Tidak dalam Sengketa/Sita/Jaminan, Daftar Kelengkapan Berkas Balik Nama (Sertifikat Asli, Cek BPN, Validasi PPh/BPHTB, PBB, KTP/KK/NPWP), Tanda Tangan bermeterai.",
  },
  {
    id: "not-sertifikat-tanah",
    institution: "notaris_ppat",
    category: "Akta PPAT & Pertanahan (BPN / ATR)",
    name: "Sertifikat Hak Atas Tanah (SHM/SHGB/SHGU/SHMRS) & Hasil Pengecekan BPN",
    shortDesc:
      "Dokumen resmi terbitan Kementerian ATR/BPN. Unggah untuk memeriksa masa berlaku HGB, catatan blokir/sita/hak tanggungan, dan luas tanah.",
    mode: "manage_and_check_only",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Pemeriksaan jenis hak, tanggal berakhir HGB/HGU, nama pemegang hak, catatan pembebanan/roya, dan kecocokan hasil pengecekan sertifikat BPN.",
  },
  {
    id: "not-validasi-pajak-properti",
    institution: "notaris_ppat",
    category: "Akta PPAT & Pertanahan (BPN / ATR)",
    name: "SSP PPh Final, SSPD BPHTB & SPPT PBB (Bukti Validasi Pajak)",
    shortDesc:
      "Dokumen resmi pembayaran & validasi pajak (DJP & Bapenda). Unggah untuk verifikasi NTPN, NJOP, dan status bebas tunggakan PBB.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Validasi kesesuaian NOP, luas tanah/bangunan, nilai transaksi vs NJOP, kode billing/NTPN, dan surat keterangan validasi PPh/BPHTB.",
  },

  // =========================================================================
  // 4. Jaminan Fidusia, Kredit & Kemitraan Bank
  // =========================================================================
  {
    id: "not-akta-kredit",
    institution: "notaris_ppat",
    category: "Jaminan Fidusia, Kredit & Kemitraan Bank",
    name: "Konsep / Rancangan Akta Perjanjian Kredit & Pengakuan Utang Notariil",
    shortDesc:
      "Rancangan akta fasilitas kredit korporasi/komersial atau pengakuan utang dengan grosse akta untuk mitra perbankan.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PERJANJIAN KREDIT, Kepala Akta, Komparisi Bank (Kreditur) & Debitur (serta Persetujuan Pasangan/Komisaris/RUPS), Plafon, Suku Bunga & Jangka Waktu, Syarat Penarikan, Jaminan, Covenants, Cidera Janji (Event of Default), Eksekusi & Domisili, Penutup Akta.",
  },
  {
    id: "not-akta-fidusia",
    institution: "notaris_ppat",
    category: "Jaminan Fidusia, Kredit & Kemitraan Bank",
    name: "Konsep / Rancangan Akta Jaminan Fidusia (UU No. 42/1999)",
    shortDesc:
      "Rancangan akta pembebanan jaminan fidusia atas benda bergerak, kendaraan, mesin, persediaan, atau piutang.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA JAMINAN FIDUSIA, Kepala Akta, Komparisi Pemberi & Penerima Fidusia, Dasar Perjanjian Pokok, Uraian Objek Jaminan Fidusia & Nilai Penjaminan, Hak & Kewajiban Pemeliharaan Objek, Larangan Pengalihan Tanpa Izin, Eksekusi (Pasal 29 UU Fidusia & Putusan MK 18/2019), Pendaftaran Fidusia Online AHU, Penutup.",
  },
  {
    id: "not-akta-borgtocht-cessie",
    institution: "notaris_ppat",
    category: "Jaminan Fidusia, Kredit & Kemitraan Bank",
    name: "Konsep / Rancangan Akta Borgtocht (Penanggungan) & Cessie Piutang",
    shortDesc:
      "Rancangan akta jaminan perorangan/korporasi (borgtocht) dengan pelepasan hak istimewa KUHPerdata, atau akta pengalihan piutang (cessie).",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "JUDUL: KONSEP / RANCANGAN AKTA PENANGGUNGAN (BORGTOCHT) / CESSIE, Kepala Akta, Komparisi Penanggung/Cedent & Kreditur/Cessionaris, Perjanjian Pokok, Pernyataan Penanggungan & Pelepasan Pasal 1831/1833/1837 KUHPerdata (atau Pengalihan Piutang & Pemberitahuan Cessie), Penutup Akta.",
  },
  {
    id: "not-cover-note",
    institution: "notaris_ppat",
    category: "Jaminan Fidusia, Kredit & Kemitraan Bank",
    name: "Cover Note (Surat Keterangan Notaris / PPAT untuk Bank)",
    shortDesc:
      "Surat keterangan resmi proses pengikatan akta, pengecekan sertifikat, balik nama, dan pemasangan HT-el/Fidusia untuk pencairan kredit bank.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Kantor Notaris/PPAT, Nomor Cover Note, Tanggal, Tujuan Bank, Identitas Debitur & Fasilitas Kredit, Daftar Akta yang Telah Ditandatangani, Daftar Dokumen Asli yang Diterima, Status Proses BPN/AHU & Estimasi Waktu Penyelesaian (ingat catat ke Register Cover Note & Kalender Tenggat), Tanda Tangan & Cap.",
  },
  {
    id: "not-sertifikat-fidusia-htel",
    institution: "notaris_ppat",
    category: "Jaminan Fidusia, Kredit & Kemitraan Bank",
    name: "Sertifikat Jaminan Fidusia (AHU) / HT-el (BPN) & SPK Bank",
    shortDesc:
      "Dokumen resmi terbitan AHU/BPN dan Surat Penawaran Kredit Bank. Unggah untuk pemeriksaan kecocokan nilai penjaminan dan objek jaminan.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Verifikasi nomor sertifikat fidusia/HT-el, kesesuaian tanggal & nomor akta, nilai penjaminan, dan daftar objek jaminan sesuai SPK Bank.",
  },

  // =========================================================================
  // 5. Verifikasi Penghadap, PMPJ & Pelaporan Wajib
  // =========================================================================
  {
    id: "not-form-pmpj",
    institution: "notaris_ppat",
    category: "Verifikasi Penghadap, PMPJ & Pelaporan Wajib",
    name: "Formulir PMPJ / CDD & EDD Penghadap (Permenkumham No. 9/2017)",
    shortDesc:
      "Formulir Penerapan Prinsip Mengenali Pengguna Jasa (identifikasi, verifikasi, profil risiko, dan pemantauan transaksi penghadap).",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul Formulir PMPJ Notaris, Data Identitas Pengguna Jasa (Perorangan/Korporasi), Sumber Dana & Tujuan Transaksi, Klasifikasi Risiko (Rendah/Menengah/Tinggi/PEP), Keterangan EDD jika Risiko Tinggi, Pernyataan Kebenaran Data Penghadap, Verifikasi Notaris.",
  },
  {
    id: "not-pernyataan-bo",
    institution: "notaris_ppat",
    category: "Verifikasi Penghadap, PMPJ & Pelaporan Wajib",
    name: "Surat Pernyataan Pemilik Manfaat (Beneficial Owner / BO)",
    shortDesc:
      "Pernyataan penetapan pemilik manfaat korporasi sesuai Perpres No. 13/2018 untuk pelaporan pada sistem AHU BO.",
    mode: "draft_and_check",
    formSchemaType: "corporate_governance",
    structureGuide:
      "Judul Pernyataan Pemilik Manfaat, Identitas Korporasi & Pengurus, Identitas Pemilik Manfaat (Nama, NIK/Paspor, Alamat, Kriteria Kepemilikan >25% atau Pengendali), Pernyataan Kebenaran & Kesediaan Pembaruan, Tanda Tangan bermeterai.",
  },
  {
    id: "not-laporan-mpd-bpn",
    institution: "notaris_ppat",
    category: "Verifikasi Penghadap, PMPJ & Pelaporan Wajib",
    name: "Konsep Surat Pengantar Laporan Bulanan Notaris (MPD) & PPAT (BPN)",
    shortDesc:
      "Surat pengantar resmi pengiriman salinan daftar akta bulanan ke Majelis Pengawas Daerah (maks. tgl 15) dan Kantor Pertanahan (maks. tgl 10).",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Kantor Notaris/PPAT, Nomor, Lampiran, Perihal Laporan Bulanan Akta Bulan [Bulan/Tahun], Tujuan MPD / Kepala Kantor Pertanahan, Ringkasan Jumlah Akta / Nihil, Tanda Tangan & Cap Jabatan.",
  },
  {
    id: "not-laporan-wasiat-ahu",
    institution: "notaris_ppat",
    category: "Verifikasi Penghadap, PMPJ & Pelaporan Wajib",
    name: "Konsep Laporan Daftar Wasiat Bulanan (AHU — Maks. Tgl 5)",
    shortDesc:
      "Surat pengantar & rekap pelaporan daftar akta wasiat (atau laporan nihil) ke Daftar Pusat Wasiat Kemenkum paling lambat tanggal 5.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Kantor Notaris, Nomor, Perihal Laporan Daftar Wasiat Bulan [Bulan/Tahun], Rekap Akta Wasiat atau Pernyataan Nihil (Pasal 16 ayat 1 huruf j UUJN), Tanggal & Tanda Tangan.",
  },
  {
    id: "not-bukti-lapor-wajib",
    institution: "notaris_ppat",
    category: "Verifikasi Penghadap, PMPJ & Pelaporan Wajib",
    name: "Tanda Terima Laporan Bulanan MPD, BPN, AHU Wasiat & goAML PPATK",
    shortDesc:
      "Bukti resmi penyampaian laporan berkala. Unggah untuk arsip kepatuhan dan persiapan pemeriksaan rutin MPD.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Pengecekan ketepatan tanggal pelaporan (Wasiat tgl 5, PPAT tgl 10, MPD tgl 15) dan kelengkapan periode bulan berjalan.",
  },

  // =========================================================================
  // 6. Protokol, Register Wajib & Kalkulator
  // =========================================================================
  {
    id: "not-ba-protokol",
    institution: "notaris_ppat",
    category: "Protokol, Register Wajib & Kalkulator",
    name: "Berita Acara Penyerahan & Penyimpanan Protokol Notaris / PPAT",
    shortDesc:
      "Berita acara serah terima minuta akta, buku repertorium, dan register saat cuti, pindah wilayah, pensiun, atau pemegang protokol.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Judul, Dasar Penetapan MPD/Kemenkum, Identitas Pihak yang Menyerahkan & Menerima Protokol, Rincian Jumlah Bundel Minuta, Buku Repertorium, Buku Klaper, Daftar Wasiat, Kondisi Fisik, Tanda Tangan & Saksi MPD.",
  },
  {
    id: "not-proforma-biaya",
    institution: "notaris_ppat",
    category: "Protokol, Register Wajib & Kalkulator",
    name: "Surat Penawaran & Rincian Estimasi Biaya Akta / Pajak (Proforma)",
    shortDesc:
      "Rincian transparan estimasi PPh, BPHTB, PNBP BPN/AHU, dan honorarium jasa Notaris/PPAT untuk disampaikan kepada klien.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Kantor Notaris/PPAT, Tanggal, Kepada Klien, Objek Transaksi, Tabel Rincian Estimasi Pajak (Penjual/Pembeli), PNBP & Pengurusan, Honorarium Akta, Ketentuan Pembayaran, Catatan Estimasi Indikatif.",
  },
  {
    id: "not-arsip-protokol-sk",
    institution: "notaris_ppat",
    category: "Protokol, Register Wajib & Kalkulator",
    name: "SK Pengangkatan, Berita Acara Sumpah & Arsip Buku Repertorium Fisik",
    shortDesc:
      "Dokumen resmi pengangkatan jabatan dan arsip protokol fisik wajib yang disimpan secara terjaga di kantor Notaris/PPAT.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide:
      "Pengecekan masa jabatan, wilayah kerja Notaris/PPAT, izin cuti, dan kesiapan pemeriksaan berkala MPD/MPW.",
  },
];

export const NOTARIS_CASE_BUNDLES: CaseBundlePreset[] = [
  {
    id: "bundle-not-jual-beli-tanah",
    institution: "notaris_ppat",
    title: "Paket Transaksi Jual Beli Tanah & Balik Nama (AJB PPAT)",
    description:
      "Kelengkapan berkas wajib sebelum penandatanganan AJB dan pendaftaran balik nama ke Kantor Pertanahan (BPN).",
    requiredDocIds: [
      "not-sertifikat-tanah",
      "not-validasi-pajak-properti",
      "not-identitas-penghadap",
      "not-form-pmpj",
      "not-akta-ajb",
      "not-checklist-balik-nama",
    ],
  },
  {
    id: "bundle-not-pendirian-pt",
    institution: "notaris_ppat",
    title: "Paket Pendirian PT Baru & Pengesahan Kemenkum (AHU)",
    description:
      "Kelengkapan berkas pendirian Perseroan Terbatas, pelaporan Beneficial Owner, SK AHU, hingga NIB OSS.",
    requiredDocIds: [
      "not-identitas-penghadap",
      "not-form-pmpj",
      "not-pernyataan-bo",
      "not-akta-pendirian-pt",
      "not-sk-kemenkum-ahu",
      "not-nib-oss-klien",
    ],
  },
  {
    id: "bundle-not-pengikatan-kredit",
    institution: "notaris_ppat",
    title: "Paket Pengikatan Kredit Bank, APHT / Fidusia & Cover Note",
    description:
      "Kelengkapan berkas kerja sama perbankan mulai dari SPK Bank, akta kredit, APHT/Fidusia, hingga Cover Note.",
    requiredDocIds: [
      "not-sertifikat-fidusia-htel",
      "not-sertifikat-tanah",
      "not-akta-kredit",
      "not-akta-apht-skmht",
      "not-akta-fidusia",
      "not-cover-note",
    ],
  },
];
