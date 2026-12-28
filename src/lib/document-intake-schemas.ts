export type IntakeSchemaId =
  | "pleidoi"
  | "eksepsi_pidana"
  | "gugatan_perdata_tun_phi"
  | "jawaban_replik_duplik"
  | "memori_banding_kasasi"
  | "contract_agreement"
  | "notarial_deed"
  | "formal_letter_somasi"
  | "surat_kuasa"
  | "government_decree_sk"
  | "government_regulation"
  | "naskah_akademik"
  | "legal_opinion"
  | "audit_lha"
  | "minutes_pkpu";

export interface IntakeFieldDef {
  key: string;
  label: string;
  placeholder: string;
  required: boolean;
  multiline?: boolean;
  options?: string[];
  detectPatterns?: RegExp[];
}

export interface DocumentIntakeSchema {
  id: IntakeSchemaId;
  title: string;
  familyLabel: string;
  sourceDocHint: string;
  structureInstruction?: string;
  fields: IntakeFieldDef[];
}

export const DOCUMENT_INTAKE_SCHEMAS: Record<
  IntakeSchemaId,
  DocumentIntakeSchema
> = {
  pleidoi: {
    id: "pleidoi",
    title: "Pleidoi (Nota Pembelaan Pidana)",
    familyLabel: "Litigasi Pidana · Standar Pengadilan & Kantor Hukum",
    sourceDocHint:
      "Unggah Surat Dakwaan / Surat Tuntutan JPU (Requisitoir) dalam PDF, Word, atau foto agar data terisi otomatis.",
    structureInstruction:
      "STRUKTUR WAJIB PLEIDOI: (1) Halaman Sampul / Judul & Nomor Register Perkara, (2) I. PENDAHULUAN, (3) II. IDENTITAS TERDAKWA & POSISI KASUS, (4) III. TANGGAPAN ATAS DAKWAAN & TUNTUTAN PENUNTUT UMUM, (5) IV. ANALISIS FAKTA PERSIDANGAN & ALAT BUKTI (sertakan tabel Keterangan Saksi/Ahli/Surat), (6) V. ANALISIS YURIDIS UNSUR PASAL, (7) VI. HAL-HAL YANG MERINGANKAN, (8) VII. KESIMPULAN & PERMOHONAN (PETITUM: PRIMAIR & SUBSIDAIR / Ex Aequo et Bono), (9) PENUTUP & TANDA TANGAN TIM PENASIHAT HUKUM.",
    fields: [
      {
        key: "pengadilan_tujuan",
        label: "Pengadilan Negeri Tujuan",
        placeholder: "Contoh: Pengadilan Negeri Surabaya",
        required: true,
        detectPatterns: [/pengadilan\s+negeri\s+[\w\s]{2,35}/i, /\bpn\s+[a-z]{3,}/i],
      },
      {
        key: "nomor_perkara",
        label: "Nomor Register Perkara",
        placeholder: "Contoh: 124/Pid.B/2026/PN Sby",
        required: true,
        detectPatterns: [/\d+\s*\/\s*pid\.[a-z]+\s*\/\s*\d{4}/i, /nomor\s+perkara/i],
      },
      {
        key: "identitas_terdakwa",
        label: "Identitas Lengkap Terdakwa",
        placeholder:
          "Nama lengkap, TTL/umur, pekerjaan, alamat, dan status penahanan...",
        required: true,
        multiline: true,
        detectPatterns: [/terdakwa\s+[A-Z][\w\s.]{2,}/, /umur\s+\d+/i, /ditahan/i],
      },
      {
        key: "pasal_dakwaan",
        label: "Pasal Dakwaan JPU (Primair / Subsidair)",
        placeholder:
          "Contoh: Primair Pasal 372 KUHP / UU No. 1 Tahun 2023; Subsidair Pasal 378...",
        required: true,
        detectPatterns: [/pasal\s+\d+/i, /dakwaan/i],
      },
      {
        key: "ringkasan_tuntutan",
        label: "Ringkasan Tuntutan JPU (Requisitoir)",
        placeholder:
          "Lama pidana penjara, denda, uang pengganti, dan status barang bukti yang dituntut JPU...",
        required: true,
        multiline: true,
        detectPatterns: [/tuntutan/i, /requisitoir/i, /\d+\s*tahun\s*penjara/i],
      },
      {
        key: "fakta_bukti_meringankan",
        label: "Fakta Persidangan & Alat Bukti / Saksi Meringankan",
        placeholder:
          "Uraikan keterangan saksi a de charge, ahli, bukti surat, atau ketidaksesuaian fakta dakwaan...",
        required: true,
        multiline: true,
        detectPatterns: [/saksi/i, /alat\s+bukti/i, /fakta\s+persidangan/i],
      },
      {
        key: "sikap_pembelaan",
        label: "Sikap / Arah Pembelaan",
        placeholder: "Pilih sikap pembelaan utama",
        required: true,
        options: [
          "Bebas (Vrijspraak) — Unsur tidak terbukti",
          "Lepas dari Segala Tuntutan Hukum (Onslag van Rechtsvervolging)",
          "Keringanan Hukuman (Clemency / Putusan Seringan-ringannya)",
        ],
        detectPatterns: [/vrijspraak/i, /onslag/i, /bebas/i, /keringanan/i],
      },
      {
        key: "tim_penasihat_hukum",
        label: "Nama Kantor Hukum & Tim Penasihat Hukum",
        placeholder:
          "Contoh: Kantor Hukum Pratama & Rekan — Hendra Wijaya, S.H., M.H.",
        required: false,
      },
    ],
  },

  eksepsi_pidana: {
    id: "eksepsi_pidana",
    title: "Eksepsi (Nota Keberatan Pidana)",
    familyLabel: "Litigasi Pidana · Keberatan atas Dakwaan",
    sourceDocHint:
      "Unggah Surat Dakwaan JPU (PDF/Word/foto) untuk mengekstrak identitas terdakwa dan cacat formil dakwaan.",
    fields: [
      {
        key: "pengadilan_tujuan",
        label: "Pengadilan Negeri Tujuan",
        placeholder: "Contoh: Pengadilan Negeri Jakarta Selatan",
        required: true,
        detectPatterns: [/pengadilan\s+negeri/i],
      },
      {
        key: "nomor_perkara",
        label: "Nomor Register Perkara",
        placeholder: "Contoh: 45/Pid.B/2026/PN Jkt.Sel",
        required: true,
        detectPatterns: [/\d+\s*\/\s*pid/i],
      },
      {
        key: "identitas_terdakwa",
        label: "Identitas Lengkap Terdakwa",
        placeholder: "Nama lengkap, TTL/umur, pekerjaan, alamat...",
        required: true,
        multiline: true,
        detectPatterns: [/terdakwa\s+[A-Z]/],
      },
      {
        key: "alasan_keberatan",
        label: "Pokok Alasan Keberatan (Cacat Formil / Obscuur Libel / Kompetensi)",
        placeholder:
          "Misal: Dakwaan kabur (obscuur libel), ne bis in idem, perkara perdata, atau pengadilan tidak berwenang...",
        required: true,
        multiline: true,
        detectPatterns: [/obscuur/i, /ne bis in idem/i, /kompetensi/i, /kabur/i],
      },
      {
        key: "tim_penasihat_hukum",
        label: "Nama Kantor Hukum & Penasihat Hukum",
        placeholder: "Contoh: Tim Penasihat Hukum Kantor Advokat Nusantara",
        required: false,
      },
    ],
  },

  gugatan_perdata_tun_phi: {
    id: "gugatan_perdata_tun_phi",
    title: "Surat Gugatan (Perdata / PTUN / PHI)",
    familyLabel: "Litigasi Pengadilan · Standar Posita & Petitum",
    sourceDocHint:
      "Unggah perjanjian, somasi, SK pejabat, atau kronologi sengketa untuk pengisian otomatis.",
    fields: [
      {
        key: "pengadilan_tujuan",
        label: "Pengadilan Tujuan (PN / PTUN / PHI / PA)",
        placeholder: "Contoh: Pengadilan Negeri Jakarta Pusat",
        required: true,
        detectPatterns: [/pengadilan\s+(negeri|tata\s+usaha|hubungan|agama)/i, /\bpn\b|\bptun\b|\bphi\b/i],
      },
      {
        key: "identitas_penggugat",
        label: "Identitas Penggugat & Kuasa Hukum (No./Tgl Surat Kuasa)",
        placeholder:
          "Nama/PT Penggugat, alamat, serta nama kuasa hukum & nomor/tanggal surat kuasa khusus...",
        required: true,
        multiline: true,
        detectPatterns: [/penggugat/i, /surat\s+kuasa/i],
      },
      {
        key: "identitas_tergugat",
        label: "Identitas Tergugat & Turut Tergugat",
        placeholder: "Nama/PT/Pejabat Tergugat dan alamat lengkapnya...",
        required: true,
        multiline: true,
        detectPatterns: [/tergugat/i],
      },
      {
        key: "objek_sengketa_kerugian",
        label: "Objek Sengketa & Nilai Kerugian (Materiil / Immateriil)",
        placeholder:
          "Uraikan objek (tanah/kontrak/SK) dan rincian kerugian materiil maupun immateriil...",
        required: true,
        multiline: true,
        detectPatterns: [/rp\s*[\d.,]+/i, /kerugian/i, /sertifikat|shm|objek/i],
      },
      {
        key: "kronologi_bukti",
        label: "Kronologi Singkat (Posita) & Daftar Bukti Awal",
        placeholder:
          "Tanggal peristiwa kunci, pelanggaran/wanprestasi, somasi yang telah dikirim, dan bukti surat...",
        required: true,
        multiline: true,
        detectPatterns: [/kronologi/i, /wanprestasi|melawan\s+hukum/i, /bukti/i],
      },
      {
        key: "pokok_petitum",
        label: "Pokok Petitum / Tuntutan Utama",
        placeholder:
          "Misal: Menyatakan Tergugat wanprestasi, menghukum pembayaran ganti rugi, sita jaminan, dwangsom...",
        required: false,
        multiline: true,
      },
    ],
  },

  jawaban_replik_duplik: {
    id: "jawaban_replik_duplik",
    title: "Jawaban / Eksepsi / Replik / Duplik",
    familyLabel: "Litigasi Pengadilan · Jawab-Jinawab",
    sourceDocHint:
      "Unggah Surat Gugatan atau Jawaban lawan agar nomor perkara dan dalil bantahan terisi otomatis.",
    fields: [
      {
        key: "pengadilan_nomor",
        label: "Pengadilan & Nomor Perkara",
        placeholder: "Contoh: PN Bandung — Perkara No. 88/Pdt.G/2026/PN Bdg",
        required: true,
        detectPatterns: [/pdt\.g|ptun|phi/i, /pengadilan/i],
      },
      {
        key: "para_pihak",
        label: "Identitas Pihak (Penggugat vs Tergugat)",
        placeholder: "Nama Penggugat dan Tergugat serta posisi klien Anda...",
        required: true,
        detectPatterns: [/penggugat/i, /tergugat/i],
      },
      {
        key: "eksepsi_bantahan",
        label: "Pokok Eksepsi & Bantahan Pokok Perkara",
        placeholder:
          "Uraikan poin eksepsi (error in persona, kurang pihak, obscuur libel) dan bantahan dalil lawan...",
        required: true,
        multiline: true,
        detectPatterns: [/eksepsi|bantahan|menolak/i],
      },
      {
        key: "rekonvensi_petitum",
        label: "Gugatan Balik (Rekonvensi) / Petitum (Opsional)",
        placeholder: "Isi jika ada tuntutan rekonvensi atau petitum khusus...",
        required: false,
        multiline: true,
      },
    ],
  },

  memori_banding_kasasi: {
    id: "memori_banding_kasasi",
    title: "Memori / Kontra Memori Banding, Kasasi, atau PK",
    familyLabel: "Upaya Hukum · Pengadilan Tinggi / Mahkamah Agung",
    sourceDocHint:
      "Unggah Salinan Putusan tingkat sebelumnya atau Akta Pernyataan Banding/Kasasi.",
    fields: [
      {
        key: "pengadilan_tingkat_atas",
        label: "Pengadilan Tujuan (PT / Mahkamah Agung RI) & Melalui PN",
        placeholder: "Contoh: Mahkamah Agung RI melalui PN Jakarta Pusat",
        required: true,
        detectPatterns: [/mahkamah\s+agung|pengadilan\s+tinggi/i],
      },
      {
        key: "nomor_putusan_sebelumnya",
        label: "Nomor & Tanggal Putusan yang Dimohonkan Upaya Hukum",
        placeholder:
          "Contoh: Putusan PN Surabaya No. 112/Pdt.G/2025/PN Sby tanggal 14 Januari 2026",
        required: true,
        detectPatterns: [/putusan\s+(pn|pt|ma)/i, /no\.\s*\d+/i],
      },
      {
        key: "identitas_pemohon_termohon",
        label: "Identitas Pemohon & Termohon Upaya Hukum",
        placeholder: "Nama Pemohon Banding/Kasasi dan Termohon...",
        required: true,
        detectPatterns: [/pemohon|termohon/i],
      },
      {
        key: "keberatan_judex_facti",
        label: "Alasan Keberatan (Salah Menerapkan Hukum / Lalai Syarat UU / Novum)",
        placeholder:
          "Uraikan kekeliruan pertimbangan Judex Facti, pasal yang dilanggar, atau novum untuk PK...",
        required: true,
        multiline: true,
        detectPatterns: [/judex\s+facti|novum|salah\s+menerapkan/i],
      },
      {
        key: "petitum_upaya_hukum",
        label: "Petitum (Membatalkan Putusan & Mengadili Sendiri)",
        placeholder: "Contoh: Membatalkan Putusan PN dan mengabulkan gugatan...",
        required: false,
        multiline: true,
      },
    ],
  },

  contract_agreement: {
    id: "contract_agreement",
    title: "Perjanjian / Kontrak Bisnis",
    familyLabel: "Kontrak Komersial · Standar Law Firm",
    sourceDocHint:
      "Unggah MoU, Term Sheet, penawaran harga, atau draf lama agar identitas pihak & nilai transaksi terisi otomatis.",
    fields: [
      {
        key: "pihak_pertama",
        label: "Pihak Pertama (Nama / PT, Jabatan, Alamat)",
        placeholder:
          "Contoh: PT Nusantara Teknologi, diwakili Budi Santoso (Direktur Utama), Jakarta",
        required: true,
        detectPatterns: [/pihak\s+(pertama|1|i)\b/i, /\bpt\s+[a-z]/i],
      },
      {
        key: "pihak_kedua",
        label: "Pihak Kedua (Nama / PT, Jabatan, Alamat)",
        placeholder:
          "Contoh: PT Mitra Solusi Digital, diwakili Andi Pratama (Direktur), Surabaya",
        required: true,
        detectPatterns: [/pihak\s+(kedua|2|ii)\b/i],
      },
      {
        key: "objek_ruang_lingkup",
        label: "Objek & Ruang Lingkup Kerja Sama / Transaksi",
        placeholder:
          "Uraikan jasa, barang, proyek, atau objek sewa/jual beli yang diperjanjikan...",
        required: true,
        multiline: true,
        detectPatterns: [/ruang\s+lingkup|objek|bagi\s+hasil|sewa|pengadaan|vendor/i],
      },
      {
        key: "nilai_pembayaran",
        label: "Nilai Transaksi & Skema Pembayaran / Bagi Hasil",
        placeholder:
          "Contoh: Rp 500.000.000,- termin 30/40/30 atau bagi hasil 70% : 30%",
        required: true,
        detectPatterns: [/rp\s*[\d.,]+|\d+\s*%/i, /pembayaran|termin|bagi\s+hasil/i],
      },
      {
        key: "jangka_waktu",
        label: "Jangka Waktu & Tenggat Pelaksanaan",
        placeholder: "Contoh: 2 (dua) tahun sejak tanggal penandatanganan",
        required: true,
        detectPatterns: [/\d+\s*(tahun|bulan|hari)/i, /jangka\s+waktu/i],
      },
      {
        key: "sanksi_sengketa",
        label: "Sanksi / Denda & Forum Penyelesaian Sengketa",
        placeholder:
          "Contoh: Denda 1‰ per hari keterlambatan; penyelesaian sengketa di PN Surabaya / BANI",
        required: false,
      },
    ],
  },

  notarial_deed: {
    id: "notarial_deed",
    title: "Konsep / Rancangan Akta Notaris & PPAT",
    familyLabel: "Standar UUJN & PPAT · Margin Minuta 4 cm",
    sourceDocHint:
      "Unggah KTP, KK, Buku Nikah, Sertipikat SHM/SHGB, SPPT PBB, atau Akta PT agar komparisi & objek terisi otomatis.",
    fields: [
      {
        key: "jenis_akta",
        label: "Jenis Akta",
        placeholder: "Pilih atau ketik jenis akta",
        required: true,
        options: [
          "Akta Perjanjian Pengikatan Jual Beli (PPJB)",
          "Akta Jual Beli (AJB — PPAT)",
          "Akta Pendirian Perseroan Terbatas (PT)",
          "Akta Berita Acara RUPS / Pernyataan Keputusan Rapat",
          "Akta Hibah / Pembagian Hak Bersama",
          "Akta Pemberian Hak Tanggungan (APHT) / Fidusia",
        ],
        detectPatterns: [/ppjb|ajb|pendirian\s+pt|hibah|apht|fidusia|rups/i],
      },
      {
        key: "notaris_ppat",
        label: "Nama Notaris / PPAT & Wilayah Kerja",
        placeholder: "Contoh: Ratna Wijaya, S.H., M.Kn. — Kota Surabaya",
        required: true,
        detectPatterns: [/notaris|ppat|m\.kn/i],
      },
      {
        key: "penghadap_satu",
        label: "Data Penghadap Pihak I (+ Status Kawin / Persetujuan Pasangan / RUPS)",
        placeholder:
          "Nama, TTL, WNI, pekerjaan, NIK, alamat, serta status perkawinan atau dasar kewenangan PT...",
        required: true,
        multiline: true,
        detectPatterns: [/penghadap|nik\s*:?\s*\d{8,}|penjual|pendiri/i],
      },
      {
        key: "penghadap_dua",
        label: "Data Penghadap Pihak II",
        placeholder: "Nama, TTL, WNI, pekerjaan, NIK, dan alamat lengkap...",
        required: true,
        multiline: true,
        detectPatterns: [/pembeli|pihak\s+kedua|penerima/i],
      },
      {
        key: "data_objek_modal",
        label: "Data Objek / Sertipikat (SHM/SHGB, Luas, Lokasi, NOP) atau Modal PT",
        placeholder:
          "Contoh: SHM No. 1234/Kel. Gubeng, luas 250 m2, NIB..., NOP... atau Modal Dasar Rp 1 Miliar...",
        required: true,
        multiline: true,
        detectPatterns: [/shm|shgb|sertipikat|luas\s+\d+|modal\s+dasar|saham/i],
      },
      {
        key: "harga_pembayaran",
        label: "Harga Transaksi / Nilai & Mekanisme Pembayaran",
        placeholder:
          "Contoh: Rp 1.500.000.000,- dibayar lunas / bertahap melalui transfer bank",
        required: false,
      },
    ],
  },

  formal_letter_somasi: {
    id: "formal_letter_somasi",
    title: "Surat Somasi / Teguran Hukum / Surat Resmi",
    familyLabel: "Korespondensi Resmi · Standar Kop & Tembusan",
    sourceDocHint:
      "Unggah invoice, kontrak, atau bukti transfer yang menunggak agar data tagihan terisi otomatis.",
    fields: [
      {
        key: "identitas_pengirim",
        label: "Identitas Pengirim (Kop Perusahaan / Kantor Hukum)",
        placeholder: "Contoh: PT Nusantara Jaya / Kantor Hukum Pratama & Rekan",
        required: true,
        detectPatterns: [/klien\s+kami|pengirim|atas\s+nama/i],
      },
      {
        key: "identitas_penerima",
        label: "Identitas Penerima Surat (Kepada Yth.)",
        placeholder: "Contoh: Direktur PT Mitra Abadi, Jl. Sudirman No. 10, Jakarta",
        required: true,
        detectPatterns: [/kepada|penerima|ditujukan/i],
      },
      {
        key: "dasar_pelanggaran",
        label: "Dasar Hubungan Hukum & Pelanggaran / Kewajiban",
        placeholder:
          "Contoh: Perjanjian Pengadaan No. 012/PKS/2025; keterlambatan pembayaran 3 invoice...",
        required: true,
        multiline: true,
        detectPatterns: [/invoice|tunggakan|keterlambatan|wanprestasi|perjanjian/i],
      },
      {
        key: "nilai_tuntutan",
        label: "Nilai Tunggakan / Tuntutan Konkret",
        placeholder: "Contoh: Rp 250.000.000,- beserta denda keterlambatan",
        required: true,
        detectPatterns: [/rp\s*[\d.,]+/i],
      },
      {
        key: "tenggat_waktu",
        label: "Tenggat Waktu Tanggapan / Pelunasan",
        placeholder: "Contoh: 7 (tujuh) hari kalender sejak surat diterima",
        required: true,
        detectPatterns: [/\d+\s*(\(\w+\))?\s*hari/i],
      },
    ],
  },

  surat_kuasa: {
    id: "surat_kuasa",
    title: "Surat Kuasa Khusus",
    familyLabel: "Kuasa Hukum · Standar SEMA & Pengadilan",
    sourceDocHint:
      "Unggah KTP Pemberi Kuasa atau dokumen perkara agar identitas dan lingkup kuasa terisi otomatis.",
    fields: [
      {
        key: "pemberi_kuasa",
        label: "Identitas Pemberi Kuasa (Nama, NIK/Jabatan, Alamat)",
        placeholder: "Nama lengkap, NIK/jabatan, dan domisili Pemberi Kuasa...",
        required: true,
        multiline: true,
        detectPatterns: [/pemberi\s+kuasa/i],
      },
      {
        key: "penerima_kuasa",
        label: "Identitas Penerima Kuasa (Advokat / Kantor Hukum)",
        placeholder: "Nama Advokat, NIA/Organisasi, dan alamat Kantor Hukum...",
        required: true,
        multiline: true,
        detectPatterns: [/penerima\s+kuasa|advokat/i],
      },
      {
        key: "lingkup_khusus",
        label: "Lingkup Khusus Perkara & Pengadilan / Instansi Tujuan",
        placeholder:
          "Contoh: Mengajukan gugatan wanprestasi terhadap PT X di Pengadilan Negeri Surabaya...",
        required: true,
        multiline: true,
        detectPatterns: [/khusus|gugatan|pidana|pengadilan|mewakili/i],
      },
      {
        key: "hak_substitusi",
        label: "Hak Substitusi & Retensi",
        placeholder: "Dengan hak substitusi (sebagian atau seluruhnya)",
        required: false,
        options: [
          "Dengan Hak Substitusi & Hak Retensi",
          "Dengan Hak Substitusi saja",
          "Tanpa Hak Substitusi",
        ],
      },
    ],
  },

  government_decree_sk: {
    id: "government_decree_sk",
    title: "Surat Keputusan (SK) / Penetapan Pejabat",
    familyLabel: "Naskah Dinas Kementerian / Pemda · Bookman Old Style 12pt",
    sourceDocHint:
      "Unggah Nota Dinas, telaahan staf, atau SK sebelumnya untuk mengekstrak dasar hukum dan diktum.",
    fields: [
      {
        key: "nama_instansi",
        label: "Nama Kementerian / Lembaga / Pemerintah Daerah",
        placeholder: "Contoh: Pemerintah Kota Surabaya / Kementerian Hukum RI",
        required: true,
        detectPatterns: [/kementerian|pemerintah\s+(kota|kabupaten|provinsi)|dinas\s+/i],
      },
      {
        key: "pejabat_penetap",
        label: "Jabatan & Nama Pejabat Penetap (+ NIP jika PNS)",
        placeholder: "Contoh: Kepala Dinas Pendidikan — Drs. Ahmad Fauzi, M.Si. (NIP ...)",
        required: true,
        detectPatterns: [/menteri|gubernur|walikota|bupati|kepala\s+dinas|direktur/i],
      },
      {
        key: "tentang_judul",
        label: "Judul / Tentang Keputusan",
        placeholder:
          "Contoh: Pembentukan Tim Pengawasan Kepatuhan Pelindungan Data Tahun 2026",
        required: true,
        detectPatterns: [/tentang\s+[\w\s]{4,}/i],
      },
      {
        key: "latar_belakang_diktum",
        label: "Urgensi (Menimbang) & Pokok Diktum (KESATU–KETIGA)",
        placeholder:
          "Uraikan alasan penerbitan SK, daftar nama/tugas tim, masa berlaku, dan sumber anggaran...",
        required: true,
        multiline: true,
        detectPatterns: [/menimbang|diktum|kesatu|tugas/i],
      },
      {
        key: "kota_tahun",
        label: "Kota & Tahun Penetapan",
        placeholder: "Contoh: Jakarta, 2026",
        required: false,
      },
    ],
  },

  government_regulation: {
    id: "government_regulation",
    title: "Rancangan Peraturan (RUU / Perda / Permen / Perkada)",
    familyLabel: "Peraturan Perundang-undangan · Lampiran II UU 12/2011",
    sourceDocHint:
      "Unggah Naskah Akademik atau Daftar Inventarisasi Masalah (DIM) untuk pengisian otomatis.",
    fields: [
      {
        key: "jenis_instansi",
        label: "Jenis Peraturan & Instansi Pembentuk",
        placeholder: "Contoh: Rancangan Peraturan Daerah Provinsi Jawa Timur",
        required: true,
        detectPatterns: [/ruu|raperda|perda|permen|perkada|peraturan\s+/i],
      },
      {
        key: "judul_tentang",
        label: "Judul / Tentang Peraturan",
        placeholder: "Contoh: Penyelenggaraan Perlindungan Anak di Ruang Digital",
        required: true,
        detectPatterns: [/tentang\s+[\w\s]{4,}/i],
      },
      {
        key: "urgensi_materi",
        label: "Urgensi & Pokok Materi Muatan (BAB / Pasal Kunci)",
        placeholder:
          "Uraikan tujuan, ruang lingkup, kewajiban, pengawasan, dan sanksi administratif/pidana...",
        required: true,
        multiline: true,
        detectPatterns: [/materi|ruang\s+lingkup|sanksi|bab/i],
      },
      {
        key: "dasar_hukum_khusus",
        label: "Peraturan Terkait Utama (Opsional)",
        placeholder: "Contoh: UU No. 23 Tahun 2014 tentang Pemerintahan Daerah",
        required: false,
      },
    ],
  },

  naskah_akademik: {
    id: "naskah_akademik",
    title: "Naskah Akademik (Standar BPHN · Lampiran I UU 12/2011)",
    familyLabel: "Kajian Akademik 6 BAB · Cover + Daftar Isi + Daftar Pustaka",
    sourceDocHint:
      "Unggah TOR, kajian awal, atau risalah FGD agar urgensi dan inventarisasi regulasi terisi otomatis.",
    fields: [
      {
        key: "instansi_penyusun",
        label: "Instansi / Lembaga Penyusun",
        placeholder:
          "Contoh: Badan Pembinaan Hukum Nasional / Sekretariat DPRD Kota Malang",
        required: true,
        detectPatterns: [/kementerian|bphn|dprd|pemerintah|universitas/i],
      },
      {
        key: "judul_rancangan",
        label: "Judul RUU / Raperda yang Dikaji",
        placeholder:
          "Contoh: Rancangan Undang-Undang tentang Perlindungan Anak di Era Digital",
        required: true,
        detectPatterns: [/ruu|raperda|tentang\s+[\w\s]{4,}/i],
      },
      {
        key: "permasalahan_eksisting",
        label: "Permasalahan Utama & Kondisi Eksisting di Lapangan",
        placeholder:
          "Uraikan celah hukum, kendala implementasi saat ini, dan kebutuhan masyarakat...",
        required: true,
        multiline: true,
        detectPatterns: [/masalah|kondisi|celah|urgensi/i],
      },
      {
        key: "arah_pengaturan",
        label: "Arah Pengaturan & Materi Pokok yang Diusulkan",
        placeholder:
          "Uraikan norma baru, kelembagaan, peran serta masyarakat, dan sanksi yang diusulkan...",
        required: true,
        multiline: true,
        detectPatterns: [/materi|pengaturan|norma|tujuan/i],
      },
      {
        key: "regulasi_terkait",
        label: "Peraturan Terkait Utama yang Dievaluasi (Opsional)",
        placeholder: "Contoh: UU No. 35 Tahun 2014, UU No. 27 Tahun 2022 (UU PDP)",
        required: false,
      },
    ],
  },

  legal_opinion: {
    id: "legal_opinion",
    title: "Pendapat Hukum (Legal Opinion — IRAC)",
    familyLabel: "Tier-1 Law Firm · Cover + Analisis Yuridis + Rekomendasi",
    sourceDocHint:
      "Unggah kronologi kasus, kontrak, atau surat dari instansi agar fakta dan isu hukum terisi otomatis.",
    fields: [
      {
        key: "nama_klien",
        label: "Nama Klien / Penerima Pendapat Hukum",
        placeholder: "Contoh: Direksi PT Nusantara Energi Tbk",
        required: true,
        detectPatterns: [/klien|direksi|pt\s+[a-z]/i],
      },
      {
        key: "objek_dokumen",
        label: "Objek / Transaksi / Dokumen yang Diperiksa",
        placeholder:
          "Contoh: Rencana akuisisi 60% saham PT X dan perjanjian kredit sindikasi...",
        required: true,
        multiline: true,
        detectPatterns: [/akuisisi|transaksi|perjanjian|dokumen|sengketa/i],
      },
      {
        key: "rumusan_masalah",
        label: "Rumusan Masalah Hukum yang Harus Dijawab",
        placeholder:
          "1. Apakah transaksi memerlukan persetujuan RUPS? 2. Bagaimana mitigasi risiko...",
        required: true,
        multiline: true,
        detectPatterns: [/apakah|bagaimana|isu\s+hukum|rumusan/i],
      },
      {
        key: "fakta_asumsi",
        label: "Fakta Kunci & Batasan / Asumsi",
        placeholder: "Uraikan fakta utama yang telah diverifikasi...",
        required: true,
        multiline: true,
        detectPatterns: [/fakta|kronologi|asumsi/i],
      },
    ],
  },

  audit_lha: {
    id: "audit_lha",
    title: "Laporan Hasil Audit / Legal Due Diligence (LHA / LDD)",
    familyLabel: "Audit & Kepatuhan · Cover + Matriks Temuan & RTL",
    sourceDocHint:
      "Unggah kertas kerja audit, daftar temuan, atau dokumen legalitas perusahaan target.",
    fields: [
      {
        key: "nama_auditee",
        label: "Nama Auditee / Perusahaan Target",
        placeholder: "Contoh: PT Sumber Makmur Logistik",
        required: true,
        detectPatterns: [/auditee|pt\s+[a-z]|target/i],
      },
      {
        key: "ruang_lingkup_periode",
        label: "Ruang Lingkup & Periode Pemeriksaan",
        placeholder:
          "Contoh: Audit Kepatuhan Legalitas, Ketenagakerjaan & Kontrak (Januari–Desember 2025)",
        required: true,
        detectPatterns: [/periode|ruang\s+lingkup|20\d{2}/i],
      },
      {
        key: "temuan_utama",
        label: "Temuan Fakta Utama & Risiko yang Ditemukan",
        placeholder:
          "Uraikan temuan (misal: izin OSS kadaluarsa, PKWT tidak dicatatkan, sengketa pajak)...",
        required: true,
        multiline: true,
        detectPatterns: [/temuan|risiko|ketidaksesuaian|pelanggaran/i],
      },
      {
        key: "tim_auditor",
        label: "Nama Tim Auditor / Kantor Konsultan",
        placeholder: "Contoh: Tim Audit Hukum Internal / Kantor Hukum LexaNusa",
        required: false,
      },
    ],
  },

  minutes_pkpu: {
    id: "minutes_pkpu",
    title: "Berita Acara Rapat / Risalah / Dokumen Kurator & PKPU",
    familyLabel: "UU 37/2004 & Korporasi · Standar Tabel & Pengesahan",
    sourceDocHint:
      "Unggah daftar hadir, rekap tagihan kreditur, atau petikan putusan Pengadilan Niaga.",
    fields: [
      {
        key: "nomor_perkara_entitas",
        label: "Nomor Perkara Niaga / Nama Perseroan / Debitor",
        placeholder:
          "Contoh: Perkara PKPU No. 21/Pdt.Sus-PKPU/2026/PN Niaga Sby — PT X (Dalam PKPU)",
        required: true,
        detectPatterns: [/pkpu|pailit|niaga|pt\s+[a-z]/i],
      },
      {
        key: "waktu_tempat",
        label: "Hari, Tanggal, Waktu & Tempat Rapat",
        placeholder:
          "Contoh: Selasa, 14 April 2026 pukul 10.00 WIB di Ruang Sidang Pengadilan Niaga Surabaya",
        required: true,
        detectPatterns: [/pukul|\d{1,2}[:.]\d{2}|ruang|tanggal/i],
      },
      {
        key: "pimpinan_kuorum",
        label: "Hakim Pengawas / Kurator / Pimpinan Rapat & Data Kuorum",
        placeholder:
          "Nama Hakim Pengawas, Tim Pengurus/Kurator, serta jumlah kreditur/saham yang hadir...",
        required: true,
        multiline: true,
        detectPatterns: [/hakim\s+pengawas|kurator|pengurus|kuorum|kreditur/i],
      },
      {
        key: "rekap_agenda",
        label: "Agenda, Rekap Tagihan / Aset & Keputusan Rapat",
        placeholder:
          "Uraikan pokok pembahasan, daftar tagihan diakui/dibantah, atau skema perdamaian...",
        required: true,
        multiline: true,
        detectPatterns: [/tagihan|piutang|perdamaian|keputusan|agenda/i],
      },
    ],
  },
};

/**
 * Deterministic sub-schema classifier (< 2ms).
 * Maps any Indonesian prompt + optional document-type hint to the exact intake schema.
 */
export function detectIntakeSchema(
  prompt: string,
  docTypeHint?: string
): DocumentIntakeSchema {
  const combined = `${docTypeHint || ""} ${prompt || ""}`.toLowerCase();

  if (/\b(pleidoi|pledoi|nota\s+pembelaan|pembelaan\s+terdakwa)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.pleidoi;
  }
  if (/\b(eksepsi\s+pidana|nota\s+keberatan|keberatan\s+dakwaan)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.eksepsi_pidana;
  }
  if (/\b(memori\s+banding|memori\s+kasasi|kontra\s+memori|peninjauan\s+kembali|\bpk\b)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.memori_banding_kasasi;
  }
  if (/\b(jawaban\s+gugatan|replik|duplik)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.jawaban_replik_duplik;
  }
  if (/\b(gugatan|wanprestasi\s+di\s+pn|gugatan\s+ptun|gugatan\s+phi)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.gugatan_perdata_tun_phi;
  }
  if (/\b(naskah\s+akademik|kajian\s+akademik|na\s+ruu|na\s+raperda)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.naskah_akademik;
  }
  if (/\b(konsep\s+akta|rancangan\s+akta|akta\s+notaris|akta\s+ppat|ppjb|ajb|apht|fidusia|akta\s+pendirian|akta\s+hibah)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.notarial_deed;
  }
  if (/\b(surat\s+keputusan|\bsk\b|penetapan\s+pejabat|keputusan\s+(menteri|kepala|gubernur|walikota|bupati|direktur))\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.government_decree_sk;
  }
  if (/\b(rancangan\s+peraturan|rancangan\s+undang|raperda|perda|permen|perkada|\bruu\b)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.government_regulation;
  }
  if (/\b(surat\s+kuasa)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.surat_kuasa;
  }
  if (/\b(somasi|teguran\s+hukum|surat\s+peringatan|surat\s+tagihan)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.formal_letter_somasi;
  }
  if (/\b(audit|lha|laporan\s+hasil\s+audit|legal\s+due\s+diligence|\bldd\b)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.audit_lha;
  }
  if (/\b(legal\s+opinion|pendapat\s+hukum|\blo\b)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.legal_opinion;
  }
  if (/\b(pkpu|kurator|pengurus\s+pkpu|berita\s+acara|risalah\s+rapat|daftar\s+piutang|lelang)\b/.test(combined)) {
    return DOCUMENT_INTAKE_SCHEMAS.minutes_pkpu;
  }

  return DOCUMENT_INTAKE_SCHEMAS.contract_agreement;
}

export interface IntakeAnalysisResult {
  schema: DocumentIntakeSchema;
  initialValues: Record<string, string>;
  filledMandatoryCount: number;
  totalMandatoryCount: number;
  completionRatio: number;
  needsPreFlight: boolean;
}

/**
 * Checks whether the user's prompt already supplies >= 70% of mandatory fields.
 * If >= 70% are already present, Studio Berkas streams immediately (zero friction!).
 */
export function analyzePromptIntake(
  prompt: string,
  docTypeHint?: string
): IntakeAnalysisResult {
  const schema = detectIntakeSchema(prompt, docTypeHint);
  const mandatoryFields = schema.fields.filter((f) => f.required);
  const initialValues: Record<string, string> = {};

  let filledMandatoryCount = 0;

  for (const field of schema.fields) {
    let matched = false;
    if (field.detectPatterns && field.detectPatterns.length > 0) {
      for (const rx of field.detectPatterns) {
        const m = prompt.match(rx);
        if (m && m[0]) {
          matched = true;
          if (!initialValues[field.key]) {
            initialValues[field.key] = m[0].trim();
          }
          break;
        }
      }
    }
    if (matched && field.required) {
      filledMandatoryCount += 1;
    }
  }

  const totalMandatoryCount = Math.max(1, mandatoryFields.length);
  const completionRatio = filledMandatoryCount / totalMandatoryCount;

  // Also treat very detailed prompts (>= 650 chars with structured line breaks) as already complete
  const isAlreadyDetailedPrompt =
    prompt.trim().length >= 650 && prompt.split(/\n/).length >= 5;

  return {
    schema,
    initialValues,
    filledMandatoryCount,
    totalMandatoryCount,
    completionRatio,
    needsPreFlight: !isAlreadyDetailedPrompt && completionRatio < 0.7,
  };
}

/**
 * Merges the original prompt with verified Pre-Flight Intake facts into an
 * unambiguous factual block so the AI NEVER fabricates case numbers, names, or charges.
 */
export function buildStructuredIntakePrompt(
  originalPrompt: string,
  schema: DocumentIntakeSchema,
  values: Record<string, string>
): string {
  const filledLines = schema.fields
    .map((f) => {
      const val = (values[f.key] || "").trim();
      if (!val) return null;
      return `- ${f.label}: ${val}`;
    })
    .filter((x): x is string => x !== null);

  if (filledLines.length === 0) {
    return originalPrompt;
  }

  const sections = [
    originalPrompt.trim(),
    "",
    `[DATA FAKTUAL TERVERIFIKASI — ${schema.title.toUpperCase()}]`,
    "Gunakan seluruh data faktual berikut APA ADANYA. DILARANG mengarang nomor perkara, nama, tanggal, atau angka di luar data ini; jika ada detail kecil yang belum disebut, gunakan placeholder [kurung siku] yang rapi.",
    ...filledLines,
  ];

  if (schema.structureInstruction) {
    sections.push("", schema.structureInstruction);
  }

  return sections.join("\n");
}
