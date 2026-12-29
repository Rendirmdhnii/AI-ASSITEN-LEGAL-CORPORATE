import type { IntakeSchemaId } from "@/lib/document-intake-schemas";

export type SimpleDocPresetId =
  | "somasi"
  | "kontrak"
  | "surat_kuasa"
  | "pleidoi"
  | "gugatan"
  | "akta_notaris"
  | "sk_peraturan_na"
  | "lainnya";

export type GovSubTypeId = "sk" | "peraturan" | "naskah_akademik";

export interface SimplePresetField {
  key: string;
  label: string;
  placeholder: string;
}

export interface SimplePresetQuickExample {
  label: string;
  storyText: string;
  fields: Record<string, string>;
  govSubType?: GovSubTypeId;
}

export interface SimpleDocPreset {
  id: SimpleDocPresetId;
  cardLabel: string;
  cardDesc: string;
  step2Title: string;
  step2Subtitle: string;
  schemaId: IntakeSchemaId;
  docTypeHint: string;
  textareaPlaceholder: string;
  formatBadge: string;
  blueprintSummary: string;
  supportsBilingual?: boolean;
  supportsGovSubTypes?: boolean;
  subTypePlaceholders?: Record<GovSubTypeId, string>;
  subTypeDocHints?: Record<GovSubTypeId, string>;
  subTypeSchemas?: Record<GovSubTypeId, IntakeSchemaId>;
  fields: SimplePresetField[];
  quickExamples: [SimplePresetQuickExample, SimplePresetQuickExample];
}

export const SIMPLE_DOC_PRESETS: SimpleDocPreset[] = [
  {
    id: "somasi",
    cardLabel: "Surat Somasi / Teguran Hukum",
    cardDesc:
      "Teguran resmi untuk keterlambatan pembayaran, wanprestasi, atau pengosongan sewa.",
    step2Title: "Rincian Surat Somasi / Teguran",
    step2Subtitle:
      "Isi kronologi wanprestasi, nilai tunggakan, dan batas waktu pelunasan yang diminta.",
    schemaId: "formal_letter_somasi",
    docTypeHint: "Surat Somasi / Teguran Hukum",
    textareaPlaceholder:
      "Contoh: Buatkan Somasi Pertama kepada PT Mitra Abadi karena wanprestasi pembayaran invoice Rp 250.000.000 yang jatuh tempo sejak 10 Oktober 2026, berikan tenggat pelunasan 7 hari kalender sebelum upaya hukum perdata/pidana...",
    formatBadge:
      "Standar Kantor Hukum · Times New Roman 12pt · Kop Garis Ganda",
    blueprintSummary:
      "Kop Surat Garis Ganda · Blok Nomor/Lampiran/Perihal Lurus · Kronologi & Dasar Hukum KUHPerdata · Tembusan & Tanda Tangan Anti-Terpotong.",
    fields: [
      {
        key: "pengirim_kop",
        label: "Nama / Instansi Pengirim (Kop)",
        placeholder: "Contoh: Kantor Hukum Pratama, Wijaya & Rekan / PT Nusantara",
      },
      {
        key: "penerima_somasi",
        label: "Nama & Alamat Penerima Somasi",
        placeholder: "Contoh: Direktur Utama PT Mitra Abadi, Jl. Sudirman No. 12 Jakarta",
      },
      {
        key: "dasar_nilai_tunggakan",
        label: "Dasar Perjanjian & Nilai Tunggakan",
        placeholder: "Contoh: PKS No. 08/2025 & Invoice Rp 250.000.000 jatuh tempo 10 Okt 2026",
      },
      {
        key: "tenggat_hari",
        label: "Tenggat Waktu Tanggapan (Hari)",
        placeholder: "Contoh: 7 (tujuh) hari kalender sejak surat diterima",
      },
    ],
    quickExamples: [
      {
        label: "Somasi Wanprestasi Pembayaran Invoice",
        storyText:
          "Buatkan Somasi Pertama dari PT Nusantara Distribusi Utama melalui kuasa hukumnya kepada Direktur PT Mitra Abadi atas keterlambatan pelunasan 2 invoice pengadaan barang sebesar Rp 250.000.000 yang telah jatuh tempo lebih dari 45 hari sejak 10 Oktober 2026. Berikan tenggat pelunasan 7 hari kalender disertai peringatan upaya hukum gugatan perdata wanprestasi (Pasal 1243 KUHPerdata).",
        fields: {
          pengirim_kop: "Kantor Hukum Pratama, Wijaya & Rekan (Kuasa PT Nusantara Distribusi Utama)",
          penerima_somasi: "Direktur Utama PT Mitra Abadi, Jl. Jend. Sudirman Kav. 45, Jakarta Selatan",
          dasar_nilai_tunggakan: "PKS Pengadaan No. 08/PKS/2025 & Invoice Rp 250.000.000",
          tenggat_hari: "7 (tujuh) hari kalender",
        },
      },
      {
        label: "Somasi Pengosongan Ruko / Sewa Menunggak",
        storyText:
          "Buatkan Somasi Pertama kepada penyewa ruko atas nama Sdr. Gunawan Hartono yang menunggak pembayaran sewa ruko 2 lantai di Jl. Soekarno-Hatta No. 40 Malang selama 4 bulan sebesar Rp 60.000.000. Minta pelunasan tunggakan sekaligus penyerahan kunci dan pengosongan secara sukarela dalam waktu 7 hari kalender.",
        fields: {
          pengirim_kop: "Pemilik Properti — H. Ahmad Fauzi (d/a Jl. Ijen No. 18 Malang)",
          penerima_somasi: "Sdr. Gunawan Hartono, Penyewa Ruko Jl. Soekarno-Hatta No. 40 Malang",
          dasar_nilai_tunggakan: "Perjanjian Sewa Ruko 12 Jan 2025 — Tunggakan 4 bulan Rp 60.000.000",
          tenggat_hari: "7 (tujuh) hari kalender",
        },
      },
    ],
  },
  {
    id: "kontrak",
    cardLabel: "Kontrak / Perjanjian Kerja Sama",
    cardDesc:
      "Perjanjian bisnis, bagi hasil, NDA, PKWT/PKWTT, sewa menyewa, atau vendor.",
    step2Title: "Rincian Kontrak / Perjanjian Bisnis",
    step2Subtitle:
      "Tentukan para pihak, nilai transaksi, jangka waktu, serta klausul perlindungan utama.",
    schemaId: "contract_agreement",
    docTypeHint: "Perjanjian Kerja Sama / Bagi Hasil",
    supportsBilingual: true,
    textareaPlaceholder:
      "Contoh: Buatkan Perjanjian Kerja Sama Distribusi & Bagi Hasil antara PT Sinar Pangan Nusantara dan CV Maju Makmur senilai Rp 1.850.000.000 untuk jangka waktu 24 bulan, termin 30 hari kalender, denda keterlambatan 0,1%/hari, dan penyelesaian sengketa melalui BANI...",
    formatBadge:
      "Standar Korporasi · Times New Roman 12pt · Paraf Tiap Halaman & Meterai",
    blueprintSummary:
      "Komparisi Resmi · Pasal-Pasal Terkunci Anti-Pecah · Footer Paraf Pihak I & II Tiap Halaman · Kotak Meterai Rp10.000 (Opsional 2 Bahasa EN|ID).",
    fields: [
      {
        key: "pihak_pertama",
        label: "Pihak Pertama (Nama / PT & Jabatan)",
        placeholder: "Contoh: PT Sinar Pangan Nusantara, diwakili Direktur Utama Raka Pratama",
      },
      {
        key: "pihak_kedua",
        label: "Pihak Kedua (Nama / PT & Jabatan)",
        placeholder: "Contoh: CV Maju Makmur, diwakili Direktur Hendri Kusuma",
      },
      {
        key: "nilai_pembayaran",
        label: "Nilai Transaksi & Skema Pembayaran",
        placeholder: "Contoh: Rp 1.850.000.000 — Termin 30 hari, denda 0,1%/hari",
      },
      {
        key: "jangka_domisili",
        label: "Jangka Waktu & Domisili Sengketa",
        placeholder: "Contoh: 24 bulan · Arbitrase BANI / Pengadilan Negeri Surabaya",
      },
    ],
    quickExamples: [
      {
        label: "PKS Distribusi & Bagi Hasil Korporasi",
        storyText:
          "Buatkan Perjanjian Kerja Sama Distribusi & Bagi Hasil antara PT Sinar Pangan Nusantara (Pihak Pertama) dan CV Maju Makmur (Pihak Kedua) senilai Rp 1.850.000.000 untuk jangka waktu 24 bulan. Pembagian margin 70% Pihak Pertama dan 30% Pihak Kedua, termin pembayaran 30 hari kalender, denda keterlambatan 0,1% per hari maksimal 5%, kerahasiaan data pelanggan sesuai UU PDP No. 27/2022, dan penyelesaian sengketa melalui BANI.",
        fields: {
          pihak_pertama: "PT Sinar Pangan Nusantara (Dirut: Raka Pratama)",
          pihak_kedua: "CV Maju Makmur (Direktur: Hendri Kusuma)",
          nilai_pembayaran: "Rp 1.850.000.000 · Bagi hasil 70%:30% · Termin 30 hari",
          jangka_domisili: "24 bulan · Penyelesaian sengketa melalui BANI",
        },
      },
      {
        label: "Perjanjian Kerahasiaan (NDA) / PKWT Karyawan",
        storyText:
          "Buatkan Perjanjian Kerahasiaan Timbal Balik (Mutual NDA) antara PT Teknologi Data Nusantara dan PT Solusi Infrastruktur Digital untuk rencana integrasi sistem pembayaran selama 3 tahun, dengan masa kerahasiaan 5 tahun setelah berakhirnya perjanjian, larangan pengungkapan data pribadi sesuai UU No. 27/2022, serta pilihan hukum Republik Indonesia dan domisili PN Jakarta Pusat.",
        fields: {
          pihak_pertama: "PT Teknologi Data Nusantara (Direktur Operasional)",
          pihak_kedua: "PT Solusi Infrastruktur Digital (Direktur Utama)",
          nilai_pembayaran: "Kerahasiaan proyek integrasi sistem (tanpa biaya lisensi awal)",
          jangka_domisili: "3 tahun + kewajiban rahasia 5 tahun · PN Jakarta Pusat",
        },
      },
    ],
  },
  {
    id: "surat_kuasa",
    cardLabel: "Surat Kuasa Khusus",
    cardDesc:
      "Pemberian kuasa resmi kepada Advokat untuk mewakili perkara di pengadilan atau instansi.",
    step2Title: "Rincian Surat Kuasa Khusus",
    step2Subtitle:
      "Lengkapi identitas Pemberi Kuasa, Advokat Penerima Kuasa (NIA), pengadilan tujuan, dan objek perkara.",
    schemaId: "surat_kuasa",
    docTypeHint: "Surat Kuasa Khusus",
    textareaPlaceholder:
      "Contoh: Buatkan Surat Kuasa Khusus dari Direktur PT Nusantara Logistik kepada Advokat Hendra Wijaya, S.H., M.H. untuk mewakili dan membela kepentingan Pemberi Kuasa sebagai Penggugat dalam perkara gugatan wanprestasi di Pengadilan Negeri Malang dengan hak substitusi...",
    formatBadge:
      "Standar Peradilan (SEMA & HIR/RBg) · Times New Roman 12pt · Kotak Meterai",
    blueprintSummary:
      "Identitas Pemberi & Penerima Kuasa Lurus 3 Kolom · Klausul KHUSUS Sesuai SEMA · Hak Substitusi & Retensi · Blok Tanda Tangan + Meterai Rp10.000.",
    fields: [
      {
        key: "pemberi_kuasa",
        label: "Nama & Jabatan Pemberi Kuasa",
        placeholder: "Contoh: Ir. Bambang Setiawan (Direktur Utama PT Nusantara Logistik)",
      },
      {
        key: "penerima_kuasa",
        label: "Nama & NIA Penerima Kuasa (Advokat)",
        placeholder: "Contoh: Hendra Wijaya, S.H., M.H. (Advokat PERADI, NIA 14.02819)",
      },
      {
        key: "pengadilan_instansi",
        label: "Pengadilan / Instansi Tujuan",
        placeholder: "Contoh: Pengadilan Negeri Malang Kelas IA",
      },
      {
        key: "objek_hak_kuasa",
        label: "Objek Perkara & Hak Substitusi/Retensi",
        placeholder: "Contoh: Gugatan wanprestasi melawan PT Karya Mandiri · Dengan hak substitusi & retensi",
      },
    ],
    quickExamples: [
      {
        label: "Kuasa Khusus Litigasi Perdata (PN)",
        storyText:
          "Buatkan Surat Kuasa Khusus dari Ir. Bambang Setiawan selaku Direktur Utama PT Nusantara Logistik kepada Advokat Hendra Wijaya, S.H., M.H. (PERADI) dan rekan pada Kantor Hukum Pratama & Rekan untuk mewakili Pemberi Kuasa sebagai Penggugat mengajukan gugatan wanprestasi terhadap PT Karya Mandiri di Pengadilan Negeri Malang, termasuk menghadiri mediasi, mengajukan bukti, replik, kesimpulan, serta diberikan hak substitusi dan hak retensi.",
        fields: {
          pemberi_kuasa: "Ir. Bambang Setiawan — Direktur Utama PT Nusantara Logistik",
          penerima_kuasa: "Hendra Wijaya, S.H., M.H. (Advokat PERADI, NIA 14.02819)",
          pengadilan_instansi: "Pengadilan Negeri Malang Kelas IA",
          objek_hak_kuasa: "Gugatan wanprestasi melawan PT Karya Mandiri · Hak substitusi & retensi",
        },
      },
      {
        label: "Kuasa Khusus Pendampingan Pidana / Kepolisian",
        storyText:
          "Buatkan Surat Kuasa Khusus dari Sdr. Arifin Nugroho kepada Advokat Ratna Kusuma, S.H., M.H. untuk bertindak selaku Penasihat Hukum mendampingi Pemberi Kuasa sebagai Pelapor/Korban dugaan tindak pidana penipuan dan penggelapan di tingkat Penyelidikan dan Penyidikan pada Polrestabes Surabaya hingga pelimpahan berkas ke Kejaksaan Negeri Surabaya, lengkap dengan hak substitusi.",
        fields: {
          pemberi_kuasa: "Arifin Nugroho (Pelapor / Korban — Wiraswasta, Surabaya)",
          penerima_kuasa: "Ratna Kusuma, S.H., M.H. (Advokat PERADI, NIA 16.04112)",
          pengadilan_instansi: "Polrestabes Surabaya & Kejaksaan Negeri Surabaya",
          objek_hak_kuasa: "Pendampingan laporan dugaan penipuan & penggelapan · Hak substitusi",
        },
      },
    ],
  },
  {
    id: "sk_peraturan_na",
    cardLabel: "SK Pejabat / Peraturan / Naskah Akademik",
    cardDesc:
      "Naskah dinas Kementerian/Pemda, Permen/Perda/Pergub, atau Naskah Akademik standar UU No. 12/2011.",
    step2Title: "Rincian SK Pejabat, Peraturan, atau Naskah Akademik",
    step2Subtitle:
      "Pilih sub-jenis naskah dinas di bawah ini agar sistematika, konsiderans, dan format cetaknya mengikuti Lampiran I/II UU No. 12/2011.",
    schemaId: "government_decree_sk",
    docTypeHint: "Surat Keputusan (SK) / Naskah Dinas",
    supportsGovSubTypes: true,
    textareaPlaceholder:
      "Contoh: Buatkan Keputusan Kepala Dinas Komunikasi dan Informatika Kota Malang tentang Pembentukan Tim Pelindungan Data Pribadi dan Keamanan Informasi Tahun Anggaran 2026, lengkap dengan Menimbang, Mengingat UU No. 27/2022, dan Diktum KESATU sampai KEEMPAT...",
    subTypePlaceholders: {
      sk: "Contoh: Buatkan Keputusan Kepala Dinas Komunikasi dan Informatika Kota Malang tentang Pembentukan Tim Pelindungan Data Pribadi dan Keamanan Informasi Tahun Anggaran 2026, lengkap dengan Menimbang, Mengingat UU No. 27/2022, dan Diktum KESATU sampai KEEMPAT...",
      peraturan:
        "Contoh: Buatkan Rancangan Peraturan Bupati tentang Tata Kelola Penyelenggaraan Sistem Pemerintahan Berbasis Elektronik (SPBE) Daerah sesuai Lampiran II UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022...",
      naskah_akademik:
        "Contoh: Susun Naskah Akademik Rancangan Peraturan Daerah tentang Pelindungan dan Pemberdayaan UMKM Digital Daerah, lengkap Bab I sampai Bab VI beserta Daftar Pustaka dan Draf Pasal...",
    },
    subTypeDocHints: {
      sk: "Surat Keputusan (SK) Pejabat / Naskah Dinas",
      peraturan: "Rancangan Peraturan (Permen / Perda / Pergub / Perbup)",
      naskah_akademik: "Naskah Akademik Rancangan Peraturan (Lampiran I UU 12/2011)",
    },
    subTypeSchemas: {
      sk: "government_decree_sk",
      peraturan: "government_regulation",
      naskah_akademik: "naskah_akademik",
    },
    formatBadge:
      "Standar Lampiran II UU 12/2011 · Bookman Old Style 12pt · Kop Instansi Garis Ganda",
    blueprintSummary:
      "Kop Instansi Garis Ganda · Font Bookman Old Style 12pt · Menimbang/Mengingat Lurus 3 Kolom · Diktum KESATU–KEEMPAT & Blok Penetapan Anti-Terpotong.",
    fields: [
      {
        key: "instansi_pemda",
        label: "Nama Kementerian / Instansi / Pemda",
        placeholder: "Contoh: Pemerintah Kota Malang — Dinas Komunikasi dan Informatika",
      },
      {
        key: "pejabat_penetap",
        label: "Jabatan & Nama Pejabat Penetap (+ NIP)",
        placeholder: "Contoh: Kepala Dinas — Dr. Agus Santoso, M.Si. (NIP 19720514 199803 1 004)",
      },
      {
        key: "judul_tentang",
        label: "Judul / Tentang",
        placeholder: "Contoh: Pembentukan Tim Pelindungan Data Pribadi & Keamanan Informasi",
      },
      {
        key: "nomor_tahun",
        label: "Nomor & Tahun Anggaran",
        placeholder: "Contoh: Nomor 188.45/042/35.73.311/2026 · TA 2026",
      },
    ],
    quickExamples: [
      {
        label: "SK Pembentukan Tim Pelindungan Data (Pemda)",
        govSubType: "sk",
        storyText:
          "Buatkan Keputusan Kepala Dinas Komunikasi dan Informatika Kota Malang tentang Pembentukan Tim Pelindungan Data Pribadi dan Keamanan Informasi Tahun Anggaran 2026, lengkap dengan Kop Pemerintah Kota Malang, konsiderans Menimbang (a, b, c), Mengingat UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi dan UU No. 23 Tahun 2014 tentang Pemerintahan Daerah, Diktum KESATU sampai KEEMPAT (susunan tim, tugas, pembiayaan APBD, mulai berlaku), serta blok penetapan dan NIP.",
        fields: {
          instansi_pemda: "Pemerintah Kota Malang — Dinas Komunikasi dan Informatika",
          pejabat_penetap: "Kepala Dinas — Dr. Agus Santoso, M.Si. (NIP 19720514 199803 1 004)",
          judul_tentang: "Pembentukan Tim Pelindungan Data Pribadi dan Keamanan Informasi",
          nomor_tahun: "Nomor 188.45/042/35.73.311/2026 · Tahun Anggaran 2026",
        },
      },
      {
        label: "Naskah Akademik Raperda Transformasi Digital",
        govSubType: "naskah_akademik",
        storyText:
          "Susun Naskah Akademik Rancangan Peraturan Daerah Kabupaten Malang tentang Transformasi Digital Pelayanan Publik dan Pelindungan UMKM Digital Daerah, lengkap sesuai Lampiran I UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022 meliputi Halaman Sampul, Kata Pengantar, Daftar Isi, Bab I Pendahuluan, Bab II Kajian Teoretis dan Praktik Empiris, Bab III Evaluasi dan Analisis Peraturan Terkait, Bab IV Landasan Filosofis-Sosiologis-Yuridis, Bab V Jangkauan Arah Pengaturan & Ruang Lingkup Materi Muatan, Bab VI Penutup, serta Daftar Pustaka.",
        fields: {
          instansi_pemda: "Pemerintah Kabupaten Malang — Bagian Hukum Sekretariat Daerah",
          pejabat_penetap: "Tim Penyusun Naskah Akademik Daerah",
          judul_tentang: "Raperda Transformasi Digital Pelayanan Publik & UMKM Digital",
          nomor_tahun: "Program Pembentukan Perda (Propemperda) Tahun 2026",
        },
      },
    ],
  },
  {
    id: "pleidoi",
    cardLabel: "Pleidoi / Nota Pembelaan Pidana",
    cardDesc:
      "Nota pembelaan terdakwa di Pengadilan Negeri lengkap dengan analisis fakta, alat bukti, dan Petitum.",
    step2Title: "Rincian Nota Pembelaan (Pleidoi)",
    step2Subtitle:
      "Masukkan nomor perkara, identitas terdakwa, pasal dakwaan/tuntutan JPU, dan arah pembelaan utama.",
    schemaId: "pleidoi",
    docTypeHint: "Pleidoi / Nota Pembelaan Pidana",
    textareaPlaceholder:
      "Contoh: Buatkan Nota Pembelaan (Pleidoi) atas nama Terdakwa Budi Santoso dalam Perkara Pidana Nomor 412/Pid.B/2026/PN Sby di Pengadilan Negeri Surabaya terhadap dakwaan penggelapan dalam jabatan dan tuntutan JPU 3 tahun penjara, memohon putusan bebas (vrijspraak) atau keringanan hukuman...",
    formatBadge:
      "Standar Tier-1 Litigasi · Halaman Sampul + Daftar Isi + Tabel Bukti",
    blueprintSummary:
      "Halaman Sampul Resmi Perkara · Daftar Isi Otomatis · Identitas Terdakwa 3 Kolom · Tabel Fakta Persidangan & Alat Bukti · Petitum Primair & Subsidair.",
    fields: [
      {
        key: "pengadilan_nomor",
        label: "Pengadilan Negeri & Nomor Perkara",
        placeholder: "Contoh: Pengadilan Negeri Surabaya · No. 412/Pid.B/2026/PN Sby",
      },
      {
        key: "identitas_terdakwa",
        label: "Identitas Terdakwa",
        placeholder: "Contoh: Budi Santoso, 38 tahun, Kepala Gudang, Surabaya",
      },
      {
        key: "dakwaan_tuntutan",
        label: "Pasal Dakwaan & Tuntutan JPU (Requisitoir)",
        placeholder: "Contoh: Dakwaan penggelapan dalam jabatan · Tuntutan JPU 3 tahun penjara",
      },
      {
        key: "sikap_pembelaan_tim",
        label: "Sikap Pembelaan & Tim Penasihat Hukum",
        placeholder: "Contoh: Primair Bebas (Vrijspraak) / Subsidair Keringanan · Tim PH Pratama & Rekan",
      },
    ],
    quickExamples: [
      {
        label: "Pleidoi Pidana Penggelapan (PN Surabaya)",
        storyText:
          "Buatkan Nota Pembelaan (Pleidoi) atas nama Terdakwa Budi Santoso dalam Perkara Pidana Nomor 412/Pid.B/2026/PN Sby di Pengadilan Negeri Surabaya terhadap dakwaan penggelapan dalam jabatan dan tuntutan JPU 3 tahun penjara. Tekankan bahwa selisih stok disebabkan kesalahan pencatatan sistem ERP tanpa niat jahat (mens rea), tidak ada aliran dana ke rekening pribadi terdakwa, dan mohon putusan bebas (vrijspraak) atau lepas dari segala tuntutan hukum (onslag).",
        fields: {
          pengadilan_nomor: "Pengadilan Negeri Surabaya · No. 412/Pid.B/2026/PN Sby",
          identitas_terdakwa: "Budi Santoso, 38 tahun, Mantan Kepala Gudang, Surabaya",
          dakwaan_tuntutan: "Dakwaan penggelapan dalam jabatan · Tuntutan JPU 3 tahun penjara",
          sikap_pembelaan_tim: "Primair Vrijspraak / Subsidair Onslag · Tim PH Pratama & Rekan",
        },
      },
      {
        label: "Pleidoi Permohonan Keringanan / Onslag",
        storyText:
          "Buatkan Nota Pembelaan (Pleidoi) dalam Perkara Pidana Nomor 218/Pid.B/2026/PN Mlg di Pengadilan Negeri Malang atas nama Terdakwa Dimas Pratama yang didakwa melakukan penipuan proyek pengadaan, namun faktanya merupakan hubungan perdata wanprestasi murni yang telah dicicil 65% oleh Terdakwa. Mohon majelis menyatakan perbuatan bukan tindak pidana (onslag van alle rechtsvervolging) atau memberikan hukuman seringan-ringannya.",
        fields: {
          pengadilan_nomor: "Pengadilan Negeri Malang · No. 218/Pid.B/2026/PN Mlg",
          identitas_terdakwa: "Dimas Pratama, 41 tahun, Direktur CV Mandiri Karya, Malang",
          dakwaan_tuntutan: "Dakwaan penipuan · Tuntutan JPU 2 tahun 6 bulan penjara",
          sikap_pembelaan_tim: "Primair Onslag (ranah perdata) / Subsidair Keringanan · Tim PH Nusantara",
        },
      },
    ],
  },
  {
    id: "gugatan",
    cardLabel: "Gugatan / Jawaban Pengadilan",
    cardDesc:
      "Gugatan perdata, PTUN, PHI, atau jawaban, eksepsi, replik, dan duplik perkara.",
    step2Title: "Rincian Gugatan / Jawaban Pengadilan",
    step2Subtitle:
      "Sebutkan pengadilan tujuan, para pihak, rincian kerugian atau objek sengketa, serta pokok petitum.",
    schemaId: "gugatan_perdata_tun_phi",
    docTypeHint: "Gugatan / Jawaban / Memori Pengadilan",
    textareaPlaceholder:
      "Contoh: Buatkan Surat Gugatan Wanprestasi di Pengadilan Negeri Jakarta Selatan oleh PT Karya Mandiri melawan PT Prima Konstruksi atas keterlambatan proyek pembangunan gudang dengan kerugian materiil Rp 1,2 miliar dan permohonan sita jaminan...",
    formatBadge:
      "Standar Litigasi Peradilan · Times New Roman 12pt · Posita & Petitum Resmi",
    blueprintSummary:
      "Perihal & Tujuan Ketua PN · Komparisi Penggugat & Tergugat · Posita Kronologis Bernomor · Permohonan Sita Jaminan · Petitum Primair & Subsidair.",
    fields: [
      {
        key: "pengadilan_tujuan",
        label: "Pengadilan Tujuan",
        placeholder: "Contoh: Pengadilan Negeri Jakarta Selatan",
      },
      {
        key: "penggugat_kuasa",
        label: "Identitas Penggugat & Kuasa Hukum",
        placeholder: "Contoh: PT Karya Mandiri melalui Kuasa Hukum Wijaya & Rekan",
      },
      {
        key: "identitas_tergugat",
        label: "Identitas Tergugat",
        placeholder: "Contoh: PT Prima Konstruksi, Jl. TB Simatupang Kav. 18 Jakarta Selatan",
      },
      {
        key: "kerugian_petitum",
        label: "Nilai Kerugian / Objek Sengketa & Pokok Petitum",
        placeholder: "Contoh: Kerugian materiil Rp 1,2 miliar + denda keterlambatan + sita jaminan",
      },
    ],
    quickExamples: [
      {
        label: "Gugatan Wanprestasi Perdata (PN)",
        storyText:
          "Buatkan Surat Gugatan Wanprestasi di Pengadilan Negeri Jakarta Selatan oleh PT Karya Mandiri (Penggugat) melawan PT Prima Konstruksi (Tergugat) atas keterlambatan penyelesaian pembangunan gudang logistik lebih dari 120 hari dari jadwal kontrak. Tuntut ganti rugi materiil Rp 1.200.000.000, denda keterlambatan kontrak, pembatalan sisa kontrak, dan permohonan sita jaminan (conservatoir beslag) atas aset tanah kantor Tergugat.",
        fields: {
          pengadilan_tujuan: "Pengadilan Negeri Jakarta Selatan",
          penggugat_kuasa: "PT Karya Mandiri (Kuasa Hukum: Kantor Hukum Wijaya & Rekan)",
          identitas_tergugat: "PT Prima Konstruksi, Jl. TB Simatupang Kav. 18, Jakarta Selatan",
          kerugian_petitum: "Kerugian materiil Rp 1,2 miliar + denda + sita jaminan (conservatoir beslag)",
        },
      },
      {
        label: "Jawaban Tergugat + Eksepsi Kompetensi",
        storyText:
          "Buatkan Jawaban Tergugat dalam Perkara Perdata Nomor 185/Pdt.G/2026/PN Sby di Pengadilan Negeri Surabaya mewakili PT Global Logistik Nusantara (Tergugat) terhadap gugatan wanprestasi PT Sumber Makmur. Ajukan Eksepsi Kompetensi Absolut karena kontrak memuat klausul arbitrase BANI yang mengikat sesuai UU No. 30/1999, serta bantahan pokok perkara bahwa keterlambatan disebabkan keadaan memaksa (force majeure) penutupan pelabuhan.",
        fields: {
          pengadilan_tujuan: "Pengadilan Negeri Surabaya (Perkara No. 185/Pdt.G/2026/PN Sby)",
          penggugat_kuasa: "PT Global Logistik Nusantara (Tergugat — Kuasa Hukum Pratama & Rekan)",
          identitas_tergugat: "Lawan: PT Sumber Makmur (Penggugat)",
          kerugian_petitum: "Eksepsi Kompetensi Absolut (Klausul BANI) & Tolak Gugatan Seluruhnya",
        },
      },
    ],
  },
  {
    id: "akta_notaris",
    cardLabel: "Konsep Akta Notaris / PPAT",
    cardDesc:
      "Rancangan akta PPJB, AJB, Pendirian PT, atau Perubahan RUPS standar Minuta UUJN (margin 4 cm).",
    step2Title: "Rincian Konsep Akta Notaris / PPAT (Standar UUJN)",
    step2Subtitle:
      "Isi data penghadap, persetujuan pasangan/RUPS, dan rincian objek/modal beserta nilai nominal & terbilang.",
    schemaId: "notarial_deed",
    docTypeHint: "Konsep Akta Notaris / PPAT (PPJB / AJB / PT)",
    textareaPlaceholder:
      "Contoh: Buatkan Konsep Akta Perjanjian Pengikatan Jual Beli (PPJB) tanah dan bangunan SHM Nomor 04821/Lowokwaru seluas 240 m2 di Kota Malang dengan harga Rp 2.150.000.000 lunas bertahap 3 termin, lengkap dengan Komparisi para penghadap dan persetujuan pasangan...",
    formatBadge:
      "Standar Minuta UUJN · Margin Jilid Kiri 4 cm · Tanpa Kop Surat",
    blueprintSummary:
      "Tanpa Kop Surat · Margin Jilid Kiri 40 mm (Standar Minuta UUJN) · Kepala Akta & Komparisi Penghadap · Angka + Terbilang & Penutup Akta Resmi.",
    fields: [
      {
        key: "jenis_notaris",
        label: "Jenis Akta & Nama Notaris/PPAT + Wilayah",
        placeholder: "Contoh: Konsep Akta PPJB — Notaris/PPAT Rina Kartika, S.H., M.Kn. (Kota Malang)",
      },
      {
        key: "penghadap_1",
        label: "Data Penghadap Pihak I (+ Persetujuan Pasangan/RUPS)",
        placeholder: "Contoh: Drs. Suryo Wibowo (Penjual) + persetujuan istri Ny. Ratna Dewi",
      },
      {
        key: "penghadap_2",
        label: "Data Penghadap Pihak II",
        placeholder: "Contoh: PT Graha Sentosa Properti, diwakili Direktur Utama Anton Wijaya",
      },
      {
        key: "objek_harga",
        label: "Data Objek / SHM / Modal & Harga (dengan Terbilang)",
        placeholder: "Contoh: SHM No. 04821/Lowokwaru 240 m2 · Rp 2.150.000.000 (3 termin)",
      },
    ],
    quickExamples: [
      {
        label: "Konsep Akta PPJB Tanah & Bangunan (SHM)",
        storyText:
          "Buatkan Konsep Akta Perjanjian Pengikatan Jual Beli (PPJB) tanah dan bangunan bersertipikat SHM Nomor 04821/Lowokwaru seluas 240 m2 di Kecamatan Lowokwaru, Kota Malang antara Drs. Suryo Wibowo (dengan persetujuan istrinya Ny. Ratna Dewi) sebagai Pihak Pertama dan PT Graha Sentosa Properti sebagai Pihak Kedua. Harga disepakati Rp 2.150.000.000 (dua miliar seratus lima puluh juta rupiah) dibayar dalam 3 termin, disertai kuasa menjual setelah pelunasan dan ketentuan penandatanganan AJB di hadapan PPAT.",
        fields: {
          jenis_notaris: "Konsep Akta PPJB — Notaris/PPAT Rina Kartika, S.H., M.Kn. (Kota Malang)",
          penghadap_1: "Drs. Suryo Wibowo (Penjual) + persetujuan istri Ny. Ratna Dewi",
          penghadap_2: "PT Graha Sentosa Properti (Dirut: Anton Wijaya)",
          objek_harga: "SHM No. 04821/Lowokwaru, 240 m2 · Rp 2.150.000.000 (3 termin)",
        },
      },
      {
        label: "Konsep Akta Pendirian PT / Perubahan RUPS",
        storyText:
          "Buatkan Konsep Akta Pendirian Perseroan Terbatas PT Nusantara Energi Bersih berkedudukan di Surabaya dengan bidang usaha KBLI perdagangan besar perangkat energi surya, modal dasar Rp 2.000.000.000, modal ditempatkan dan disetor Rp 500.000.000 terbagi atas 500 saham bernilai nominal Rp 1.000.000 per saham, pemegang saham 2 pendiri (60% dan 40%), susunan Direksi dan Dewan Komisaris sesuai UU No. 40/2007 jo. UU No. 6/2023.",
        fields: {
          jenis_notaris: "Konsep Akta Pendirian PT — Notaris Dwi Prasetyo, S.H., M.Kn. (Surabaya)",
          penghadap_1: "Pendiri I: Ir. Adi Nugroho (60% / 300 saham — Direktur Utama)",
          penghadap_2: "Pendiri II: Sdr. Reza Mahendra (40% / 200 saham — Komisaris)",
          objek_harga: "Modal Dasar Rp 2.000.000.000 · Modal Disetor Rp 500.000.000",
        },
      },
    ],
  },
  {
    id: "lainnya",
    cardLabel: "Dokumen Hukum Lainnya (LO / Audit LHA / PKPU)",
    cardDesc:
      "Legal Opinion, Laporan Hasil Audit Kepatuhan (LHA), Proposal Perdamaian PKPU, atau surat hukum kustom.",
    step2Title: "Rincian Dokumen Hukum Kustom",
    step2Subtitle:
      "Jelaskan jenis dokumen hukum, audiens tujuan, serta isu hukum utama yang perlu dianalisis atau disusun.",
    schemaId: "legal_opinion",
    docTypeHint: "Pendapat Hukum (Legal Opinion) / Laporan Audit LHA / PKPU",
    textareaPlaceholder:
      "Contoh: Susun Pendapat Hukum (Legal Opinion) mengenai kepatuhan akuisisi saham mayoritas dan kewajiban notifikasi KPPU berdasarkan UU No. 5/1999 jo. UU No. 6/2023, atau Laporan Hasil Audit Kepatuhan (LHA)...",
    formatBadge:
      "Standar Eksekutif · Halaman Sampul + Analisis Terstruktur",
    blueprintSummary:
      "Halaman Sampul Eksekutif · Daftar Isi Otomatis · Analisis Isu Hukum & Tabel Risiko/Temuan · Rekomendasi Mitigasi & Tanda Tangan Konsultan.",
    fields: [
      {
        key: "klien_instansi",
        label: "Nama Klien / Instansi Tujuan",
        placeholder: "Contoh: Direksi PT Nusantara Capital Holding",
      },
      {
        key: "jenis_judul",
        label: "Judul / Jenis Dokumen",
        placeholder: "Contoh: Pendapat Hukum (Legal Opinion) Akuisisi Saham 75%",
      },
      {
        key: "pihak_terkait",
        label: "Pihak Terkait Utama",
        placeholder: "Contoh: PT Nusantara Capital Holding & PT Target Logistik Tbk",
      },
      {
        key: "fokus_masalah",
        label: "Fokus Masalah / Permintaan Khusus",
        placeholder: "Contoh: Ambang batas notifikasi KPPU, persetujuan RUPS & pelindungan kreditur",
      },
    ],
    quickExamples: [
      {
        label: "Legal Opinion Korporasi & M&A",
        storyText:
          "Susun Pendapat Hukum (Legal Opinion) untuk Direksi PT Nusantara Capital Holding mengenai rencana pengambilalihan 75% saham PT Karya Logistik Mandiri senilai Rp 85 miliar. Analisis kewajiban persetujuan RUPS dan pengumuman koran sesuai UU No. 40/2007 tentang PT, kewajiban notifikasi pasca-akuisisi ke KPPU (UU No. 5/1999 jo. UU No. 6/2023), serta klausul perlindungan hak pekerja dan kreditur.",
        fields: {
          klien_instansi: "Direksi PT Nusantara Capital Holding",
          jenis_judul: "Legal Opinion — Rencana Pengambilalihan 75% Saham",
          pihak_terkait: "PT Nusantara Capital Holding & PT Karya Logistik Mandiri",
          fokus_masalah: "Kepatuhan UU PT, ambang batas notifikasi KPPU & mitigasi risiko",
        },
      },
      {
        label: "Laporan Hasil Audit Kepatuhan (LHA)",
        storyText:
          "Susun Laporan Hasil Audit Kepatuhan Hukum (LHA) untuk PT Sinar Digital Medika mencakup evaluasi kepatuhan perizinan OSS-RBA, ketenagakerjaan (PKWT dan kepesertaan BPJS), serta pelindungan data pribadi pasien/pelanggan sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi. Sertakan matriks temuan risiko (Tinggi/Sedang/Rendah), dasar hukum, dan rencana tindak perbaikan 90 hari.",
        fields: {
          klien_instansi: "Komite Audit & Direksi PT Sinar Digital Medika",
          jenis_judul: "Laporan Hasil Audit Kepatuhan Hukum (LHA) Tahun 2026",
          pihak_terkait: "Divisi Operasional, HRD, dan Teknologi Informasi",
          fokus_masalah: "Perizinan OSS-RBA, Ketenagakerjaan & Kepatuhan UU PDP No. 27/2022",
        },
      },
    ],
  },
];

export const SIMPLE_DOC_PRESET_MAP: Record<SimpleDocPresetId, SimpleDocPreset> =
  SIMPLE_DOC_PRESETS.reduce(
    (acc, preset) => {
      acc[preset.id] = preset;
      return acc;
    },
    {} as Record<SimpleDocPresetId, SimpleDocPreset>
  );
