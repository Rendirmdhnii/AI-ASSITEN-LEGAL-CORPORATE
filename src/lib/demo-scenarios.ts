import type { InstitutionType } from "@/types/legal";

export interface EnterpriseDemoScenario {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  institution: InstitutionType;
  moduleId: string;
  documentTypeHint: string;
  depthMode: "senior" | "praktisi";
  bilingual?: boolean;
  prevailingLanguage?: "English" | "Bahasa Indonesia";
  prompt: string;
}

export const ENTERPRISE_DEMO_SCENARIOS: EnterpriseDemoScenario[] = [
  {
    id: "demo-pleidoi",
    badge: "Law Firm · Litigasi Pidana Senior",
    title: "Nota Pembelaan (Pleidoi) di PN Surabaya",
    subtitle:
      "Data faktual lengkap: Nomor Perkara, Identitas Terdakwa, Dakwaan/Tuntutan JPU, Saksi Meringankan & Petitum Primair/Subsidair.",
    institution: "lawfirm",
    moduleId: "lf-litigasi-pidana",
    documentTypeHint: "Gugatan / Jawaban / Memori Pengadilan",
    depthMode: "senior",
    prompt: `Susun Nota Pembelaan (Pleidoi) lengkap standar kantor hukum senior dan Pengadilan Negeri atas data faktual terverifikasi berikut:
- Pengadilan Negeri Tujuan: Pengadilan Negeri Surabaya
- Nomor Register Perkara: 148/Pid.B/2026/PN Sby
- Identitas Lengkap Terdakwa: Hendra Gunawan Santoso, lahir di Surabaya 14 Mei 1984 (41 tahun), WNI, Direktur Operasional CV Karya Mandiri, beralamat di Jl. Dharmawangsa Indah No. 28, Surabaya; status penahanan: Tahanan Kota sejak 10 Januari 2026.
- Pasal Dakwaan JPU: Primair Pasal 372 KUHP (jo. ketentuan penyesuaian UU No. 1 Tahun 2023 tentang KUHP); Subsidair Pasal 378 KUHP tentang Penipuan.
- Ringkasan Tuntutan JPU (Requisitoir): Menuntut pidana penjara selama 2 (dua) tahun 6 (enam) bulan dikurangi masa penahanan, serta menetapkan barang bukti 1 bundel perjanjian distribusi dan rekening koran dikembalikan kepada saksi pelapor.
- Fakta Persidangan & Alat Bukti / Saksi Meringankan: (1) Saksi A De Charge Dewi Anggraini (Manajer Keuangan) menerangkan keterlambatan pengiriman barang semata-mata akibat penahanan kontainer di pelabuhan (force majeure administratif), bukan niat jahat (mens rea); (2) Ahli Hukum Perdata Prof. Dr. Bambang Setiawan, S.H., M.H. menerangkan sengketa berakar dari Perjanjian Kerja Sama Distribusi tertanggal 4 Maret 2025 yang merupakan ranah wanprestasi perdata (Pasal 1243 KUHPerdata), bukan tindak pidana; (3) Bukti Surat P-1 s.d. P-4 menunjukkan Terdakwa telah mengembalikan 65% dana pembayaran secara beritikad baik sebelum laporan polisi dibuat.
- Sikap Pembelaan: Primair Lepas dari Segala Tuntutan Hukum (Onslag van Rechtsvervolging) karena perkara merupakan ranah perdata; Subsidair Bebas (Vrijspraak) atau putusan seringan-ringannya (Ex Aequo et Bono).
- Tim Penasihat Hukum: Kantor Hukum Pratama, Wijaya & Rekan (Hendra Wijaya Pratama, S.H., M.H. dan Rina Kusuma Dewi, S.H., M.Kn.), Surabaya.

STRUKTUR WAJIB: Halaman Sampul, I. Pendahuluan, II. Identitas Terdakwa & Posisi Kasus, III. Tanggapan atas Dakwaan & Tuntutan JPU, IV. Analisis Fakta Persidangan & Tabel Alat Bukti, V. Analisis Yuridis Unsur Pasal, VI. Hal-Hal yang Meringankan, VII. Kesimpulan & Petitum (Primair/Subsidair), Penutup & Tanda Tangan Tim Penasihat Hukum.`,
  },
  {
    id: "demo-pks",
    badge: "Perusahaan · Kontrak Korporasi",
    title: "PKS Distribusi & Bagi Hasil (Rp 1,85 Miliar)",
    subtitle:
      "Kontrak komersial lengkap dengan SLA, skema pembayaran termin, kerahasiaan, Force Majeure, dan penyelesaian sengketa BANI.",
    institution: "perusahaan",
    moduleId: "corp-kontrak",
    documentTypeHint: "Perjanjian Kerja Sama / Bagi Hasil",
    depthMode: "senior",
    prompt: `Susun Perjanjian Kerja Sama (PKS) Distribusi Produk & Bagi Hasil yang komprehensif dan seimbang berdasarkan data faktual berikut:
- Pihak Pertama: PT Nusantara Distribusi Utama, berkedudukan di Jakarta Selatan, Jl. Jenderal Sudirman Kav. 52, diwakili oleh Ir. Dimas Prakoso selaku Direktur Utama berdasarkan Akta No. 18 Tahun 2024.
- Pihak Kedua: PT Karya Logistik Mandiri, berkedudukan di Surabaya, Jl. Basuki Rahmat No. 105, diwakili oleh Ratna Sari Dewi, S.E. selaku Direktur.
- Objek & Ruang Lingkup: Distribusi eksklusif produk alat kesehatan non-invasif ke wilayah Jawa Timur, Bali, dan Nusa Tenggara Barat dengan target layanan SLA pengiriman maksimal 3 (tiga) hari kerja sejak PO diterbitkan.
- Nilai Transaksi & Skema Pembayaran / Bagi Hasil: Total komitmen nilai distribusi sebesar Rp 1.850.000.000,- (satu miliar delapan ratus lima puluh juta rupiah) belum termasuk PPN, dengan pembagian margin bersih Pihak Pertama 70% dan Pihak Kedua 30%, dibayarkan setiap tanggal 10 bulan berikutnya berdasarkan berita acara rekonsiliasi bulanan.
- Jangka Waktu: 24 (dua puluh empat) bulan terhitung sejak 1 Februari 2026 hingga 31 Januari 2028, dapat diperpanjang berdasarkan kesepakatan tertulis 60 hari sebelumnya.
- Ketentuan Wajib: Kerahasiaan dan kepatuhan pelindungan data pribadi (UU No. 27 Tahun 2022), denda keterlambatan 1 permil per hari maksimal 5% nilai invoice, Force Majeure, pemutusan perjanjian (mengesampingkan Pasal 1266 KUHPerdata), dan penyelesaian sengketa melalui Badan Arbitrase Nasional Indonesia (BANI) di Jakarta.`,
  },
  {
    id: "demo-pemerintahan",
    badge: "Pemerintahan · Standar UU 12/2011",
    title: "SK Kepala Dinas Tata Kelola Data Pribadi Daerah",
    subtitle:
      "Format naskah dinas Kementerian/Pemda (Bookman Old Style 12pt) dengan Menimbang, Mengingat, dan Diktum KESATU–KEEMPAT.",
    institution: "pemerintahan",
    moduleId: "gov-sk-naskah",
    documentTypeHint: "Surat Keputusan (SK) / Naskah Dinas",
    depthMode: "senior",
    prompt: `Susun Surat Keputusan (SK) resmi standar tata naskah dinas (Lampiran II UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022) berdasarkan data faktual berikut:
- Nama Instansi: Pemerintah Provinsi Jawa Timur — Dinas Komunikasi dan Informatika Provinsi Jawa Timur, Jl. Ahmad Yani No. 242–244, Surabaya.
- Pejabat Penetap: Kepala Dinas Komunikasi dan Informatika Provinsi Jawa Timur — Drs. H. Suryo Wibowo, M.Si., Pembina Utama Muda (IV/c), NIP 196904121994031005.
- Judul / Tentang: Pembentukan Tim Pengawasan dan Kepatuhan Pelindungan Data Pribadi pada Layanan Publik Digital Pemerintah Provinsi Jawa Timur Tahun 2026.
- Latar Belakang (Menimbang): Dalam rangka menjamin keamanan data kependudukan dan layanan publik digital sesuai amanat UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, diperlukan tim pengawas terpadu lintas bidang.
- Dasar Hukum (Mengingat): UU No. 23 Tahun 2014 tentang Pemerintahan Daerah, UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022, UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi,.
- Pokok Diktum: KESATU membentuk Tim Pengawasan Kepatuhan PDP; KEDUA menetapkan tugas tim (audit kepatuhan, respons insiden 3x24 jam, dan pelaporan berkala); KETIGA membebankan biaya pada DPA SKPD Dinas Kominfo Tahun Anggaran 2026; KEEMPAT berlaku sejak tanggal ditetapkan di Surabaya, 15 Januari 2026. Sertakan Tembusan ke Gubernur Jawa Timur dan Inspektorat Provinsi.`,
  },
  {
    id: "demo-notaris",
    badge: "Notaris & PPAT · Standar UUJN",
    title: "Konsep Akta PPJB Tanah & Bangunan (Malang)",
    subtitle:
      "Margin Minuta 4 cm tanpa Kop Surat perusahaan, Komparisi lengkap, objek SHM/NOP PBB, dan harga dengan terbilang.",
    institution: "notaris_ppat",
    moduleId: "not-ppat",
    documentTypeHint: "Konsep Akta Notaris / PPAT (PPJB / AJB / PT)",
    depthMode: "senior",
    prompt: `Susun Konsep / Rancangan Akta Perjanjian Pengikatan Jual Beli (PPJB) Tanah dan Bangunan sesuai standar UUJN No. 2 Tahun 2014 (TANPA Kop Surat perusahaan, gunakan format Komparisi & Premis Notaris):
- Nama Notaris & Wilayah Kerja: Ratna Kusuma Wijaya, S.H., M.Kn., Notaris di Kota Malang.
- Penghadap Pihak Pertama (Penjual): Tuan Ir. Budi Hartono, lahir di Malang 20 Agustus 1972, WNI, Wiraswasta, bertempat tinggal di Jl. Ijen No. 45, Kota Malang, pemegang KTP NIK 3573012008720001; telah memperoleh persetujuan tertulis dari istrinya Nyonya Sri Wahyuni, S.E. yang turut hadir menandatangani akta.
- Penghadap Pihak Kedua (Pembeli): Tuan Aditya Mahendra, S.Kom., lahir di Jakarta 11 November 1988, WNI, Karyawan Swasta, bertempat tinggal di Jl. Soekarno Hatta Kav. 12, Kota Malang, pemegang KTP NIK 3174051111880003.
- Data Objek Tanah & Bangunan: Sebidang tanah Hak Milik sebagaimana diuraikan dalam Sertipikat Hak Milik (SHM) Nomor 2841/Kelurahan Lowokwaru, Surat Ukur Nomor 00412/Lowokwaru/2018, seluas 320 m2 (tiga ratus dua puluh meter persegi), NOP PBB 35.73.030.008.014-0112.0, berikut bangunan rumah tinggal permanen dua lantai di atasnya.
- Harga & Mekanisme Pembayaran: Disepakati sebesar Rp 2.400.000.000,- (dua miliar empat ratus juta rupiah), dibayar Uang Muka Rp 600.000.000,- saat penandatanganan PPJB ini dan pelunasan Rp 1.800.000.000,- paling lambat 60 (enam puluh) hari kalender sekaligus penandatanganan AJB di hadapan PPAT. Sertakan kuasa menjual bersyarat setelah lunas, jaminan bebas sengketa/sita, dan pembagian pajak PPh Final & BPHTB.`,
  },
  {
    id: "demo-audit-pkpu",
    badge: "Audit Hukum · LHA & Kepatuhan",
    title: "Laporan Hasil Audit Kepatuhan (LHA) Korporasi",
    subtitle:
      "Cover formal + Matriks Temuan (OSS, PKWT, Pajak, PDP) + Klasifikasi Risiko Tinggi/Sedang/Rendah & Rencana Tindak Lanjut.",
    institution: "audit",
    moduleId: "aud-pelaporan",
    documentTypeHint: "Memo Internal / Legal Opinion / Audit LHA",
    depthMode: "senior",
    prompt: `Susun Laporan Hasil Audit Kepatuhan Hukum (LHA) komprehensif standar auditor hukum senior berdasarkan data faktual berikut:
- Nama Auditee: PT Sumber Energi Nusantara (Bergerak di bidang jasa penunjang kelistrikan & perdagangan industri), berkedudukan di Jakarta Selatan.
- Ruang Lingkup & Periode Pemeriksaan: Audit Kepatuhan Legalitas Perseroan, Perizinan Berusaha Berbasis Risiko (OSS-RBA), Ketenagakerjaan, Kontrak Komersial, dan Kepatuhan UU PDP untuk periode 1 Januari 2025 s.d. 31 Desember 2025.
- Temuan Fakta Utama:
  1. [Risiko Tinggi] 14 (empat belas) Perjanjian Kerja Waktu Tertentu (PKWT) staf teknisi belum dicatatkan secara daring ke instansi ketenagakerjaan dan tidak memuat ketentuan uang kompensasi PKWT sesuai UU No. 6 Tahun 2023 tentang Cipta Kerja jo. PP No. 35 Tahun 2021.
  2. [Risiko Tinggi] Perjanjian dengan 3 vendor penyedia perangkat lunak HRIS belum memuat Perjanjian Pemrosesan Data (Data Processing Agreement / DPA) dan mekanisme notifikasi insiden 3x24 jam sesuai Pasal 46 UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.
  3. [Risiko Sedang] Pelaporan LKPM Triwulan IV Tahun 2025 pada sistem OSS-RBA mengalami keterlambatan 18 hari kalender.
  4. [Risiko Rendah] Masa jabatan Dewan Komisaris dalam Akta Pernyataan Keputusan RUPS akan berakhir pada 30 Juni 2026 sehingga perlu agenda RUPS Tahunan lebih awal.
- Tim Auditor: Tim Audit Hukum & Kepatuhan LexaNusa Advisory.
Sertakan Ringkasan Eksekutif, Tabel Matriks Temuan & Risiko (Temuan | Dasar Hukum | Tingkat Risiko | Rekomendasi & Tenggat RTL), serta Kesimpulan & Penutup.`,
  },
  {
    id: "demo-bilingual-jv",
    badge: "Cross-Border M&A · Bilingual EN | ID (UU 24/2009)",
    title: "Joint Venture & Share Subscription Agreement (EN | ID)",
    subtitle:
      "Kontrak lintas negara 2 kolom sejajar Inggris–Indonesia lengkap Governing Language Clause (UU 24/2009 & Perpres 63/2019) & SIAC/BANI.",
    institution: "lawfirm",
    moduleId: "lf-non-litigasi",
    documentTypeHint: "Perjanjian Kerja Sama / Bagi Hasil",
    depthMode: "senior",
    bilingual: true,
    prevailingLanguage: "English",
    prompt: `Draft a side-by-side Bilingual (English and Bahasa Indonesia) Share Subscription & Joint Venture Agreement pursuant to Law No. 24 of 2009 and Presidential Regulation No. 63 of 2019 with the following verified facts:
- Foreign Investor (First Party): Asia Pacific CleanTech Holdings Pte. Ltd., a private company limited by shares incorporated in Singapore, represented by Jonathan Tan, Director.
- Indonesian Founder (Second Party): PT Nusantara Energi Hijau, a limited liability company established under the laws of the Republic of Indonesia, domiciled in South Jakarta, represented by Ir. Pratama Wijaya, President Director.
- Subscription & Equity Structure: Foreign Investor subscribes for 40% (forty percent) of newly issued Series A shares for USD 2,500,000 (two million five hundred thousand US Dollars), subject to BKPM/OSS-RBA PMA approval and fulfillment of Conditions Precedent within 60 days.
- Governance & Reserved Matters: Board of Directors (2 local, 1 investor), Reserved Matters requiring affirmative vote of Foreign Investor (debt > USD 250,000, capex, M&A, dividends), Anti-Dilution, Tag-Along / Drag-Along rights, Non-Compete (24 months), Data Protection (UU PDP No. 27/2022), Governing Law (Republic of Indonesia), Arbitration (SIAC Singapore), and Governing Language Clause (English prevails pursuant to Law No. 24/2009 & Perpres No. 63/2019).`,
  },
];
