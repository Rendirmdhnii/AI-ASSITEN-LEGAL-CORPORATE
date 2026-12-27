import type {
  InstitutionType,
  LegalMemoInput,
  PlaybookRule,
} from "@/types/legal";

export interface SampleMemoCase {
  id: string;
  label: string;
  subtitle: string;
  input: LegalMemoInput;
}

export const SAMPLE_MEMO_CASES: SampleMemoCase[] = [
  {
    id: "memo-sample-pdp-litigasi",
    label: "Kasus Sengketa Vendor IT & Kebocoran Data Pelanggan (Litigasi + UU PDP)",
    subtitle:
      "Vendor gagal mengamankan basis data 42.000 pelanggan, menolak tanggung jawab di atas Rp 25 juta, dan mengancam memutus akses sistem.",
    input: {
      divisi: "Legal Litigasi",
      litigationSubMode: "Perdata",
      perihal:
        "Strategi Penanganan Insiden Kebocoran Data Pelanggan, Somasi Wanprestasi Vendor IT, dan Mitigasi Sanksi UU PDP",
      posisiKlien: "PT Nusantara Digital Teknologi (Pengendali Data / Klien)",
      kronologiFakta: `Pada 18 Maret 2026, tim keamanan informasi internal mendeteksi kebocoran basis data yang berisi 42.000 data pribadi pelanggan (nama, NIK, alamat, email, dan riwayat transaksi) pada server CRM yang dikelola oleh PT Solusi Awan Mandiri selaku vendor IT berdasarkan Perjanjian Jasa Pengembangan Sistem senilai Rp 1,85 miliar.

Hasil investigasi awal menunjukkan vendor memindahkan salinan basis data ke server pihak ketiga tanpa enkripsi dan tanpa persetujuan tertulis kami. Hingga 36 jam sejak insiden terdeteksi, vendor belum menyampaikan laporan forensik lengkap. Vendor justru berdalih bahwa tanggung jawabnya dibatasi maksimal Rp 25 juta sesuai Pasal 6 kontrak dan mengancam memutus akses sistem operasional apabila kami menahan termin pembayaran terakhir sebesar Rp 370 juta.

Perjanjian tersebut memuat klausul pilihan forum Pengadilan Negeri Jakarta Pusat, namun tidak mencantumkan prosedur notifikasi insiden UU PDP. Direksi meminta opini hukum segera mengenai kewajiban pelaporan 3x24 jam berdasarkan UU PDP No. 27/2022, legalitas penahanan pembayaran (exceptio non adimpleti contractus), peluang membatalkan batas ganti rugi Rp 25 juta atas dasar kelalaian berat, serta langkah somasi dan pencegahan eksposur pidana korporasi terhadap Direksi.`,
    },
  },
  {
    id: "memo-sample-ma-corporate",
    label: "Rencana Akuisisi 60% Saham Perusahaan Mitra dengan Utang Tersembunyi (Legal Corporate / M&A)",
    subtitle:
      "Temuan uji tuntas mengungkap jaminan aset >50% tanpa persetujuan RUPS dan potensi sengketa pajak serta klaim kreditur yang belum diungkapkan.",
    input: {
      divisi: "Legal Corporate",
      perihal:
        "Opini Hukum & Mitigasi Risiko Transaksi Pengambilalihan (Akuisisi) 60% Saham PT Logistik Maritim Sejahtera",
      posisiKlien:
        "PT Cakrawala Energi Nusantara (Calon Pembeli / Pengendali Baru)",
      kronologiFakta: `PT Cakrawala Energi Nusantara berencana mengakuisisi 60% saham PT Logistik Maritim Sejahtera (Target) senilai Rp 48 miliar melalui transaksi pembelian saham dari pemegang saham pengendali saat ini.

Dalam proses Legal Due Diligence (LDD) tahap akhir, ditemukan 3 risiko krusial:
1. Direksi Target sebelumnya telah menjaminkan armada kapal dan gudang yang nilainya mencapai 62% dari kekayaan bersih Target sebagai agunan kredit bank tanpa persetujuan RUPS sebagaimana disyaratkan Pasal 102 UU PT No. 40/2007.
2. Terdapat utang dagang dan klaim wanprestasi pihak ketiga sebesar Rp 9,4 miliar yang tidak dicatat dalam laporan keuangan auditan (off-balance-sheet liabilities), disertai somasi dari dua kreditur.
3. Penjual menolak mencantumkan mekanisme escrow maupun indemnity cap di atas 10% nilai transaksi dalam Conditional Share Purchase Agreement (CSPA), serta mendesak penutupan transaksi (closing) dalam 21 hari tanpa menunggu pengumuman surat kabar 30 hari sebagaimana diatur Pasal 127 UU PT.

Direksi meminta Memorandum Hukum mengenai keabsahan penjaminan aset tanpa RUPS, risiko beralihnya liabilitas tersembunyi pasca-akuisisi, syarat pendahuluan (Conditions Precedent) yang wajib dimasukkan ke CSPA, serta struktur proteksi escrow dan tanggung jawab pribadi Direksi/Penjual.`,
    },
  },
];

export interface SampleContract {
  id: string;
  institution: InstitutionType;
  label: string;
  title: string;
  subtitle: string;
  fileName: string;
  category: string;
  content: string;
}

export const DEFAULT_PLAYBOOK_RULES: PlaybookRule[] = [
  {
    id: "pb-liability-cap",
    title: "Batas Ganti Rugi (Liability Cap) Maksimal 100% Nilai Kontrak",
    category: "Kewajiban & Ganti Rugi",
    description:
      "Batas maksimum tanggung jawab perusahaan tidak boleh melebihi 100% total nilai kontrak atau biaya layanan 12 bulan terakhir, serta mengecualikan kerugian tidak langsung maupun kehilangan keuntungan.",
    severity: "Critical",
    enabled: true,
    isDefault: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "pb-uu-pdp",
    title: "Wajib Klausul Pelindungan Data Pribadi Sesuai UU PDP No. 27/2022",
    category: "Kerahasiaan & Data",
    description:
      "Setiap perjanjian yang melibatkan akses atau pemrosesan data pribadi wajib mencantumkan ketentuan pelindungan data sesuai UU No. 27 Tahun 2022, notifikasi insiden kebocoran maksimal 3x24 jam, dan larangan transfer lintas batas tanpa persetujuan tertulis.",
    severity: "Critical",
    enabled: true,
    isDefault: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "pb-termination-notice",
    title: "Pemutusan Sepihak Wajib Pemberitahuan Tertulis Minimal 30 Hari Kalender",
    category: "Pemutusan Sepihak",
    description:
      "Pengakhiran perjanjian secara sepihak wajib disampaikan melalui pemberitahuan tertulis sekurang-kurangnya 30 (tiga puluh) hari kalender sebelumnya dengan masa perbaikan (cure period) minimal 14 hari kerja.",
    severity: "High",
    enabled: true,
    isDefault: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "pb-ip-ownership",
    title: "Hak Kekayaan Intelektual Hasil Pekerjaan Menjadi Milik Perusahaan",
    category: "HKI",
    description:
      "Seluruh hasil pekerjaan (deliverables), kode sumber kustom, dan dokumentasi yang dibiayai penuh oleh perusahaan wajib beralih menjadi milik eksklusif perusahaan setelah pelunasan pembayaran.",
    severity: "High",
    enabled: true,
    isDefault: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "pb-dispute-resolution",
    title: "Penyelesaian Sengketa Prioritas Musyawarah lalu BANI / PN Jakarta Selatan",
    category: "Lainnya",
    description:
      "Sengketa wajib diupayakan penyelesaiannya secara musyawarah untuk mufakat selama minimal 30 hari kalender; apabila tidak tercapai kesepakatan, diselesaikan melalui BANI atau Pengadilan Negeri Jakarta Selatan berdasarkan hukum Republik Indonesia.",
    severity: "Moderate",
    enabled: true,
    isDefault: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export const SAMPLE_CONTRACTS: SampleContract[] = [
  {
    id: "sample-vendor-it",
    institution: "perusahaan",
    label: "Coba Contoh: Perjanjian Vendor IT",
    title: "Perjanjian Jasa Pengembangan Sistem IT (Vendor Agreement)",
    subtitle:
      "Tanggung jawab tak terbatas, kepemilikan HKI tetap di vendor, pemutusan sepihak 7 hari tanpa pengembalian dana, tanpa klausul UU PDP, dan force majeure kabur.",
    fileName: "Perjanjian_Jasa_Pengembangan_Sistem_IT_2026.txt",
    category: "Perjanjian Vendor / MSA",
    content: `PERJANJIAN JASA PENGEMBANGAN DAN PEMELIHARAAN SISTEM INFORMASI
Nomor: 048/PKS-IT/NDT/III/2026

Pada hari ini, Senin tanggal 16 Maret 2026, bertempat di Jakarta, telah dibuat dan ditandatangani Perjanjian Jasa Pengembangan dan Pemeliharaan Sistem Informasi ("Perjanjian") oleh dan antara:

1. PT NUSANTARA DIGITAL TEKNOLOGI, suatu perseroan terbatas yang didirikan berdasarkan hukum Negara Republik Indonesia, berkedudukan di Jakarta Selatan, dalam hal ini diwakili secara sah oleh Budi Santoso selaku Direktur Utama, selanjutnya disebut sebagai "PIHAK PERTAMA" (Klien); dan
2. PT SOLUSI AWAN MANDIRI, suatu perseroan terbatas yang didirikan berdasarkan hukum Negara Republik Indonesia, berkedudukan di Jakarta Pusat, dalam hal ini diwakili secara sah oleh Hendra Wijaya selaku Direktur, selanjutnya disebut sebagai "PIHAK KEDUA" (Vendor).

PIHAK PERTAMA dan PIHAK KEDUA secara bersama-sama selanjutnya disebut sebagai "Para Pihak". Para Pihak menerangkan bahwa PIHAK PERTAMA membutuhkan jasa perancangan, pengembangan, dan pemeliharaan Sistem Manajemen Pelanggan serta Portal Internal Karyawan yang terhubung dengan basis data pelanggan dan kepegawaian PIHAK PERTAMA. Berdasarkan hal tersebut, Para Pihak sepakat untuk mengikatkan diri dalam syarat dan ketentuan sebagai berikut:

PASAL 1 - RUANG LINGKUP PEKERJAAN
1. PIHAK KEDUA melaksanakan pekerjaan perancangan, pengembangan, integrasi, dan pemeliharaan sistem informasi operasional PIHAK PERTAMA, termasuk pengelolaan basis data pelanggan dan data pribadi karyawan pada server yang ditunjuk oleh PIHAK KEDUA.
2. Segala permintaan penyesuaian minor yang timbul selama fase pengembangan dianggap sebagai pekerjaan tambahan yang biayanya ditentukan secara sepihak oleh PIHAK KEDUA.

PASAL 2 - NILAI KONTRAK DAN KETENTUAN PEMBAYARAN
1. Total biaya jasa pekerjaan dalam Perjanjian ini adalah sebesar Rp 1.850.000.000,- (Satu Miliar Delapan Ratus Lima Puluh Juta Rupiah), belum termasuk Pajak Pertambahan Nilai (PPN) 11%.
2. Pembayaran dilakukan dengan skema: 50% (lima puluh persen) pada saat penandatanganan Perjanjian, 30% (tiga puluh persen) setelah uji internal oleh PIHAK KEDUA, dan 20% (dua puluh persen) pada saat penyerahan akses sistem.
3. Keterlambatan pembayaran oleh PIHAK PERTAMA dikenakan denda sebesar 1% (satu persen) per hari kalender dari total nilai kontrak tanpa batas maksimum, dan PIHAK KEDUA berhak menangguhkan akses sistem operasional PIHAK PERTAMA secara seketika.

PASAL 3 - JANGKA WAKTU PERJANJIAN
Perjanjian ini berlaku selama 24 (dua puluh empat) bulan terhitung sejak tanggal 16 Maret 2026 sampai dengan 15 Maret 2028, dan diperpanjang secara otomatis untuk jangka waktu 24 (dua puluh empat) bulan berikutnya dengan penyesuaian biaya layanan sebesar 20% kecuali PIHAK PERTAMA menyampaikan pemberitahuan tertulis pembatalan sekurang-kurangnya 180 (seratus delapan puluh) hari kalender sebelumnya.

PASAL 4 - HAK KEKAYAAN INTELEKTUAL
Seluruh kode sumber (source code), modul kustom, konfigurasi basis data, antarmuka, dan dokumentasi teknis yang dibuat oleh PIHAK KEDUA meskipun dibiayai penuh oleh PIHAK PERTAMA tetap menjadi milik eksklusif PIHAK KEDUA sepenuhnya. PIHAK PERTAMA hanya memperoleh lisensi penggunaan non-eksklusif yang dapat dicabut sewaktu-waktu oleh PIHAK KEDUA apabila terjadi perbedaan penafsiran komersial.

PASAL 5 - PENGELOLAAN DATA DAN KERAHASIAAN
1. PIHAK PERTAMA memberikan wewenang penuh kepada PIHAK KEDUA untuk mengakses, menyalin, dan memindahkan data operasional serta data pelanggan ke server pihak ketiga guna keperluan analitik bisnis dan pengembangan produk internal PIHAK KEDUA tanpa memerlukan persetujuan tertulis tambahan.
2. Perjanjian ini tidak mengatur kewajiban pelaporan insiden kebocoran data ataupun standar pemusnahan data pribadi setelah berakhirnya layanan.

PASAL 6 - TANGGUNG JAWAB DAN GANTI RUGI
1. PIHAK PERTAMA wajib menanggung dan mengganti seluruh kerugian PIHAK KEDUA secara penuh dan tidak terbatas (unlimited liability), termasuk kerugian langsung, kerugian tidak langsung, kehilangan keuntungan, serta seluruh biaya hukum yang timbul dari penggunaan sistem oleh PIHAK PERTAMA.
2. Sebaliknya, total tanggung jawab PIHAK KEDUA atas segala bentuk klaim, cacat sistem, atau kelalaian berat dibatasi maksimal sebesar Rp 25.000.000,- (Dua Puluh Lima Juta Rupiah).

PASAL 7 - PENGAKHIRAN PERJANJIAN
1. PIHAK KEDUA berhak memutuskan Perjanjian ini secara sepihak untuk alasan apa pun dengan pemberitahuan tertulis 7 (tujuh) hari kalender sebelumnya, dan seluruh pembayaran yang telah diterima oleh PIHAK KEDUA menjadi hak penuh PIHAK KEDUA serta tidak dapat dikembalikan dalam kondisi apa pun.
2. PIHAK PERTAMA tidak dapat mengakhiri Perjanjian ini sebelum berakhirnya jangka waktu kecuali dengan melunasi 100% sisa nilai kontrak ditambah biaya pembatalan sebesar Rp 250.000.000,-.
3. Pengesampingan Pasal 1266 Kitab Undang-Undang Hukum Perdata berlaku khusus untuk kepentingan pengakhiran oleh PIHAK KEDUA.

PASAL 8 - KEADAAN MEMAKSA (FORCE MAJEURE) DAN PENYELESAIAN SENGKETA
1. Segala hambatan operasional internal, keterbatasan tenaga ahli PIHAK KEDUA, perubahan harga pasar, atau gangguan koneksi jaringan rutin dikategorikan sebagai Keadaan Memaksa yang membebaskan PIHAK KEDUA dari seluruh kewajiban pemenuhan layanan tanpa batas waktu penyelesaian.
2. Setiap sengketa yang timbul dari Perjanjian ini diselesaikan menurut hukum Negara Republik Indonesia melalui Pengadilan Negeri Jakarta Pusat tanpa kewajiban musyawarah terlebih dahulu.

Demikian Perjanjian ini dibuat dalam rangkap 2 (dua) bermeterai cukup dan ditandatangani oleh Para Pihak pada tanggal sebagaimana disebutkan di awal Perjanjian.`,
  },
  {
    id: "sample-nda-kerjasama",
    institution: "perusahaan",
    label: "Coba Contoh: NDA Kerja Sama",
    title: "Perjanjian Kerahasiaan (NDA) Kerja Sama Strategis",
    subtitle:
      "Kewajiban kerahasiaan sepihak, berlaku selamanya tanpa pengecualian, denda tetap Rp 5 Miliar tanpa pembuktian kerugian, serta arbitrase luar negeri yang merugikan.",
    fileName: "NDA_Kerja_Sama_Strategis_2026.txt",
    category: "NDA / Perjanjian Kerahasiaan",
    content: `PERJANJIAN KERAHASIAAN (NON-DISCLOSURE AGREEMENT)
KERJA SAMA STRATEGIS DAN UJI TUNTAS KORPORASI
Nomor: 112/LGL-NDA/CVI/IV/2026

Perjanjian Kerahasiaan ini ("Perjanjian") dibuat dan ditandatangani pada hari Kamis tanggal 2 April 2026 di Jakarta oleh dan antara:

1. PT CAKRAWALA VENTURA INDONESIA, suatu perseroan terbatas yang didirikan berdasarkan hukum Negara Republik Indonesia, berkedudukan di Jakarta Selatan, diwakili secara sah oleh Ratna Dewi selaku Direktur Investasi, selanjutnya disebut sebagai "PIHAK PENGUNGKAP"; dan
2. PT PRIMA KARYA LOGISTIK, suatu perseroan terbatas yang didirikan berdasarkan hukum Negara Republik Indonesia, berkedudukan di Surabaya, diwakili secara sah oleh Agus Pratama selaku Direktur Utama, selanjutnya disebut sebagai "PIHAK PENERIMA".

Bahwa Para Pihak bermaksud menjajaki rencana kerja sama strategis dan investasi pada sektor logistik terpadu ("Tujuan Kerja Sama"), di mana PIHAK PENGUNGKAP akan membuka sejumlah informasi komersial, keuangan, teknis, dan data pemangku kepentingan kepada PIHAK PENERIMA. Oleh karena itu, Para Pihak menyepakati ketentuan sebagai berikut:

PASAL 1 - DEFINISI INFORMASI RAHASIA
1. "Informasi Rahasia" mencakup seluruh data, dokumen, strategi bisnis, daftar klien, laporan keuangan, informasi lisan, maupun berkas elektronik yang disampaikan oleh PIHAK PENGUNGKAP kepada PIHAK PENERIMA, termasuk informasi yang telah tersedia bagi publik maupun informasi yang dikembangkan secara mandiri oleh PIHAK PENERIMA, tanpa pengecualian apa pun.
2. Kewajiban kerahasiaan dalam Perjanjian ini hanya berlaku satu arah bagi PIHAK PENERIMA, sedangkan informasi komersial atau data operasional yang diserahkan oleh PIHAK PENERIMA kepada PIHAK PENGUNGKAP tidak tunduk pada kewajiban kerahasiaan berdasarkan Perjanjian ini.

PASAL 2 - JANGKA WAKTU KERAHASIAAN
Kewajiban menjaga kerahasiaan bagi PIHAK PENERIMA berlaku untuk jangka waktu tidak terbatas (selamanya) terhitung sejak tanggal Perjanjian ini, tetap mengikat tanpa batas waktu meskipun penjajakan Tujuan Kerja Sama tidak dilanjutkan menjadi perjanjian definitif.

PASAL 3 - PEMBATASAN PENGUNGKAPAN DAN KEGIATAN USAHA
1. PIHAK PENERIMA dilarang mengungkapkan Informasi Rahasia kepada pihak mana pun, termasuk apabila pengungkapan tersebut diminta oleh perintah pengadilan, aparat penegak hukum, atau regulator pemerintah yang berwenang.
2. Selama 5 (lima) tahun sejak penandatanganan Perjanjian ini, PIHAK PENERIMA beserta seluruh afiliasinya dilarang menjalin kerja sama komersial dengan investor atau mitra usaha lain di bidang logistik dan distribusi di seluruh wilayah Indonesia.

PASAL 4 - PENANGANAN DATA DAN KEAMANAN INFORMASI
Dalam proses uji tuntas, PIHAK PENGUNGKAP dapat menyerahkan data pribadi pengurus dan mitra bisnis. PIHAK PENERIMA menanggung sepenuhnya seluruh tanggung jawab hukum, sanksi administratif, serta denda apabila terjadi kebocoran informasi di sistem mana pun tanpa mekanisme pembuktian kesalahan dan tanpa pembagian peran pengendali dan prosesor data.

PASAL 5 - PENGEMBALIAN DAN PEMUSNAHAN DOKUMEN
Atas permintaan lisan maupun tertulis dari PIHAK PENGUNGKAP sewaktu-waktu, PIHAK PENERIMA wajib mengembalikan dan memusnahkan seluruh salinan Informasi Rahasia termasuk catatan internal, laporan analisis, serta arsip cadangan otomatis (system backup) dalam waktu 24 (dua puluh empat) jam kalender.

PASAL 6 - SANKSI DAN GANTI RUGI TETAP (LIQUIDATED DAMAGES)
Setiap dugaan pelanggaran atas Perjanjian ini berdasarkan penilaian sepihak PIHAK PENGUNGKAP mewajibkan PIHAK PENERIMA membayar denda ganti rugi tetap secara tunai sebesar Rp 5.000.000.000,- (Lima Miliar Rupiah) dalam jangka waktu 3 (tiga) hari kalender sejak surat teguran diterbitkan, tanpa kewajiban pembuktian kerugian nyata oleh PIHAK PENGUNGKAP, dan tanpa mengurangi hak PIHAK PENGUNGKAP menuntut ganti rugi tambahan yang tidak terbatas.

PASAL 7 - PENGAKHIRAN
PIHAK PENGUNGKAP dapat mengakhiri penjajakan dan Perjanjian ini secara sepihak sewaktu-waktu tanpa pemberitahuan sebelumnya, sementara seluruh kewajiban dan pembatasan terhadap PIHAK PENERIMA tetap berlaku penuh.

PASAL 8 - HUKUM YANG BERLAKU DAN ARBITRASE
Perjanjian ini ditafsirkan berdasarkan hukum Negara Republik Singapura. Segala perselisihan yang timbul wajib diselesaikan secara final melalui Singapore International Arbitration Centre (SIAC) di Singapura dalam bahasa Inggris dengan seluruh biaya pendaftaran, arbiter, dan kuasa hukum kedua belah pihak ditanggung sepenuhnya oleh PIHAK PENERIMA.

Demikian Perjanjian ini dibuat dalam rangkap 2 (dua) bermeterai cukup dan ditandatangani oleh perwakilan sah Para Pihak pada tanggal tersebut di atas.`,
  },
  {
    id: "sample-lawfirm-gugatan",
    institution: "lawfirm",
    label: "Coba Contoh: Draf Gugatan Wanprestasi Perdata",
    title: "Draf Surat Gugatan Wanprestasi Perdata (Mengandung Cacat Formil)",
    subtitle:
      "Posita kabur tanpa rincian nilai kerugian nyata, mencampuradukkan wanprestasi dan PMH, serta tidak melampirkan dasar legal standing direksi.",
    fileName: "Draf_Gugatan_Wanprestasi_PN_Jakarta_Selatan.txt",
    category: "Litigasi Perdata",
    content: `Jakarta, 14 April 2026

Kepada Yth.
Ketua Pengadilan Negeri Jakarta Selatan
Di Jakarta

Perihal: Gugatan Wanprestasi dan Perbuatan Melawan Hukum

Dengan hormat,
Yang bertanda tangan di bawah ini, Andi Saputra, bertindak atas nama PT Karya Mandiri Sentosa (tanpa menyebutkan jabatan maupun dasar anggaran dasar dan tanpa melampirkan Surat Kuasa Khusus), selanjutnya disebut PENGGUGAT, mengajukan gugatan terhadap:
Bapak Hendra (alamat tidak diketahui secara pasti di wilayah Jakarta), selanjutnya disebut TERGUGAT.

DUDUK PERKARA (POSITA):
1. Bahwa pada sekitar tahun 2024, PENGGUGAT dan TERGUGAT pernah bersepakat secara lisan maupun tertulis untuk melakukan kerja sama distribusi logistik dengan nilai kurang lebih Rp 2.500.000.000,-.
2. Bahwa TERGUGAT tidak melaksanakan kewajibannya sebagaimana mestinya sehingga tindakan TERGUGAT merupakan wanprestasi sekaligus perbuatan melawan hukum (PMH) yang sangat merugikan PENGGUGAT.
3. Bahwa PENGGUGAT belum pernah mengirimkan surat teguran (somasi) kepada TERGUGAT karena menilai TERGUGAT sudah pasti tidak beritikad baik.
4. Bahwa dalam perjanjian kerja sama sebelumnya terdapat klausul penyelesaian sengketa melalui Badan Arbitrase Nasional Indonesia (BANI), namun PENGGUGAT memilih mengajukan gugatan ke Pengadilan Negeri Jakarta Selatan agar proses lebih cepat.
5. Bahwa akibat perbuatan TERGUGAT, PENGGUGAT menderita kerugian materiil sebesar Rp 4.000.000.000,- dan kerugian immateriil sebesar Rp 10.000.000.000,- tanpa rincian perhitungan terperinci.

PETITUM:
1. Mengabulkan gugatan PENGGUGAT untuk seluruhnya;
2. Menyatakan TERGUGAT telah melakukan wanprestasi dan perbuatan melawan hukum;
3. Menghukum TERGUGAT membayar ganti rugi total sebesar Rp 14.000.000.000,- secara tunai dan seketika;
4. Menyatakan putusan ini dapat dilaksanakan terlebih dahulu meskipun ada banding atau kasasi (uitvoerbaar bij voorraad).

Hormat kami,
PENGGUGAT`,
  },
  {
    id: "sample-lbh-kronologi",
    institution: "lbh",
    label: "Coba Contoh: Permohonan Bantuan Hukum PHK & Sengketa Lahan",
    title: "Draf Kronologi & Permohonan Bantuan Hukum (LBH)",
    subtitle:
      "Pemohon korban PHK sepihak tanpa pesangon sekaligus ancaman penggusuran lahan garapan; belum melampirkan SKTM dan bukti tertulis hubungan kerja.",
    fileName: "Permohonan_Bantuan_Hukum_LBH_2026.txt",
    category: "Penerimaan Perkara",
    content: `PERMOHONAN BANTUAN HUKUM & KRONOLOGI PERKARA
Kepada Yth. Lembaga Bantuan Hukum (LBH) Jakarta

I. IDENTITAS PEMOHON
Nama: Slamet Riyadi (mewakili 18 pekerja harian dan warga RT 04)
Pekerjaan: Buruh Gudang Harian (tidak memiliki slip gaji tertulis)
Status Dokumen Kemiskinan: Belum melampirkan Surat Keterangan Tidak Mampu (SKTM) dari Kelurahan maupun bukti DTKS/PBI BPJS.

II. KRONOLOGI PERKARA
1. Pemohon telah bekerja selama 4 (empat) tahun berturut-turut sejak Januari 2022 di gudang milik PT Logistik Maju Bersama dengan perjanjian PKWT yang diperpanjang setiap 6 bulan secara lisan tanpa pernah dicatatkan ke Dinas Ketenagakerjaan.
2. Pada 3 April 2026, manajemen secara lisan memberhentikan Pemohon dan 17 rekannya hari itu juga tanpa surat pemberitahuan 14 hari kerja, tanpa uang kompensasi PKWT, dan tanpa uang pesangon, dengan alasan efisiensi.
3. Pada saat yang bersamaan, pihak pengembang kawasan mengirimkan surat pengosongan dalam waktu 3x24 jam atas lahan tempat tinggal warga tanpa menunjukkan putusan pengadilan yang berkekuatan hukum tetap maupun bukti musyawarah ganti rugi.
4. Pemohon tidak menyimpan salinan perjanjian kerja awal dan hanya memiliki bukti tangkapan layar percakapan WhatsApp jadwal kerja serta bukti transfer upah bulanan dari rekening pribadi mandor.

III. HARAPAN PEMOHON
Pemohon meminta LBH segera mengajukan gugatan ke Pengadilan Hubungan Industrial dan memohon perlindungan hukum atas ancaman pengosongan paksa.`,
  },
  {
    id: "sample-audit-ldd",
    institution: "audit",
    label: "Coba Contoh: Ringkasan Dokumen LDD Perusahaan",
    title: "Draf Ringkasan Dokumen untuk Legal Due Diligence (Audit Hukum)",
    subtitle:
      "Mengandung temuan red flags: penjaminan aset 65% tanpa RUPS, KBLI OSS tidak sesuai kegiatan usaha, PKWT melebihi 5 tahun, dan perkara pajak aktif.",
    fileName: "Ringkasan_Dokumen_LDD_PT_Sentosa_2026.txt",
    category: "Objek Pemeriksaan",
    content: `RINGKASAN DOKUMEN LEGAL DUE DILIGENCE (LDD)
Entitas Diaudit: PT Sentosa Manufaktur Nusantara
Periode Cut-Off Audit: 31 Maret 2026

1. KORPORASI & ANGGARAN DASAR
- Akta Pendirian No. 12 tanggal 10 Mei 2018 telah disahkan Kemenkum.
- Akta Perubahan Susunan Pemegang Saham No. 45 tanggal 14 Januari 2025 belum dilaporkan dan belum memperoleh surat penerimaan pemberitahuan dari Kemenkum (SABH).
- Masa jabatan seluruh anggota Direksi dan Dewan Komisaris telah berakhir sejak 10 Mei 2023 dan belum pernah dilakukan pengangkatan kembali melalui RUPS.

2. PERIZINAN BERUSAHA (OSS RBA)
- Perusahaan memiliki NIB terbitan 2019 dengan KBLI Perdagangan Besar, namun sejak 2023 menjalankan pabrik manufaktur bahan kimia (Risiko Tinggi) tanpa Sertifikat Standar terverifikasi, tanpa Persetujuan Lingkungan (AMDAL/UKL-UPL), dan tanpa SLF gedung pabrik.

3. KONTRAK MATERIAL & PEMBIAYAAN
- Pada November 2025, Direktur Utama menandatangani Akta Pemberian Hak Tanggungan atas tanah dan pabrik senilai Rp 65 miliar (65% dari total kekayaan bersih perusahaan Rp 100 miliar) kepada Bank Swasta tanpa persetujuan RUPS.
- Kontrak distribusi utama (40% pendapatan) memuat klausul pemutusan otomatis apabila terjadi perubahan pemegang saham (change of control) tanpa persetujuan tertulis mitra.

4. KETENAGAKERJAAN & SENGKETA
- Sebanyak 35 pekerja produksi masih berstatus PKWT secara terus-menerus selama 6 tahun 4 bulan dan belum pernah menerima uang kompensasi PKWT.
- Perusahaan sedang menghadapi gugatan wanprestasi di PN Bekasi senilai Rp 8,2 miliar serta surat ketetapan kurang bayar pajak tahun buku 2023 senilai Rp 3,1 miliar.`,
  },
  {
    id: "sample-pemerintahan-raperda",
    institution: "pemerintahan",
    label: "Coba Contoh: Draf SK / Raperda Retribusi & Perizinan",
    title: "Draf Keputusan Kepala Dinas tentang Retribusi & Penutupan Usaha",
    subtitle:
      "Mengandung cacat kewenangan & hierarki UU 12/2011: menetapkan pungutan retribusi lewat SK (bukan Perda), konsiderans tidak lengkap, dan melanggar AUPB.",
    fileName: "Draf_SK_Kepala_Dinas_Retribusi_2026.txt",
    category: "Keputusan & Naskah Dinas",
    content: `PEMERINTAH KABUPATEN HARAPAN JAYA
KEPUTUSAN KEPALA DINAS PERDAGANGAN DAN PERINDUSTRIAN
NOMOR: 188/SK-DISDAG/IV/2026

TENTANG
PUNGUTAN RETRIBUSI OPERASIONAL GUDANG DAN SANKSI PENUTUPAN USAHA SEKETIKA

KEPALA DINAS PERDAGANGAN DAN PERINDUSTRIAN,

Menimbang: bahwa untuk meningkatkan pendapatan daerah secara cepat, perlu segera memungut biaya operasional terhadap seluruh pemilik gudang swasta;
Mengingat: Peraturan Daerah Tahun 2012 tentang Retribusi Daerah (yang telah dicabut oleh UU HKPD No. 1 Tahun 2022);

MEMUTUSKAN:
Menetapkan:
KESATU: Mewajibkan seluruh pelaku usaha pergudangan di wilayah Kabupaten Harapan Jaya membayar retribusi operasional sebesar Rp 15.000.000,- per bulan yang dipungut langsung berdasarkan Keputusan Kepala Dinas ini.
KEDUA: Pelaku usaha yang terlambat membayar lebih dari 3 (tiga) hari kalender langsung dikenakan sanksi pencabutan NIB dan penutupan paksa lokasi usaha tanpa surat peringatan dan tanpa hak klarifikasi.
KETIGA: Keputusan ini berlaku surut terhitung sejak tanggal 1 Januari 2025 dan tidak dapat diajukan keberatan ataupun gugatan ke Pengadilan Tata Usaha Negara (PTUN).

Ditetapkan di Harapan Jaya
pada tanggal 10 April 2026
KEPALA DINAS PERDAGANGAN DAN PERINDUSTRIAN`,
  },
];
