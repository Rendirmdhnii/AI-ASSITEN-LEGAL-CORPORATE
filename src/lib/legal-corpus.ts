import type { StatuteCorpusEntry, StatuteValidityStatus } from "@/types/legal";

type RawStatuteEntry = Omit<
  StatuteCorpusEntry,
  "status_berlaku" | "keterangan_status"
> & {
  status_berlaku?: StatuteValidityStatus;
  keterangan_status?: string;
};

const RAW_STATUTE_CORPUS: RawStatuteEntry[] = [
  // KUHPerdata (Buku III Perikatan)
  {
    source_id: "SRC-KUHPER-1320",
    regulasi: "Kitab Undang-Undang Hukum Perdata (KUHPerdata)",
    pasal: "Pasal 1320",
    judul: "Syarat Sahnya Perjanjian",
    kategori: "Hukum Perjanjian",
    teks_substansi:
      "Supaya terjadi persetujuan yang sah, perlu dipenuhi empat syarat: (1) kesepakatan mereka yang mengikatkan dirinya; (2) kecakapan untuk membuat suatu perikatan; (3) suatu pokok persoalan tertentu; dan (4) suatu sebab yang tidak terlarang (halal). Tidak terpenuhinya syarat subjektif (1 & 2) mengakibatkan perjanjian dapat dibatalkan (voidable), sedangkan tidak terpenuhinya syarat objektif (3 & 4) mengakibatkan perjanjian batal demi hukum (null and void).",
    url_resmi: "https://peraturan.bpk.go.id/Details/215064/kuhperdata",
    kata_kunci: [
      "syarat sah",
      "perjanjian",
      "sepakat",
      "kecakapan",
      "sebab halal",
      "batal demi hukum",
      "kuhperdata",
    ],
  },
  {
    source_id: "SRC-KUHPER-1338",
    regulasi: "Kitab Undang-Undang Hukum Perdata (KUHPerdata)",
    pasal: "Pasal 1338",
    judul: "Asas Kebebasan Berkontrak, Pacta Sunt Servanda & Itikad Baik",
    kategori: "Hukum Perjanjian",
    teks_substansi:
      "Semua persetujuan yang dibuat sesuai dengan undang-undang berlaku sebagai undang-undang bagi mereka yang membuatnya (pacta sunt servanda). Persetujuan itu tidak dapat ditarik kembali selain dengan kesepakatan kedua belah pihak, atau karena alasan-alasan yang ditentukan oleh undang-undang. Persetujuan harus dilaksanakan dengan itikad baik (te goeder trouw).",
    url_resmi: "https://peraturan.bpk.go.id/Details/215064/kuhperdata",
    kata_kunci: [
      "pacta sunt servanda",
      "kebebasan berkontrak",
      "itikad baik",
      "sepihak",
      "penarikan kembali",
      "kuhperdata",
    ],
  },
  {
    source_id: "SRC-KUHPER-1243",
    regulasi: "Kitab Undang-Undang Hukum Perdata (KUHPerdata)",
    pasal: "Pasal 1243",
    judul: "Wanprestasi dan Penggantian Biaya, Rugi, dan Bunga",
    kategori: "Hukum Perjanjian",
    teks_substansi:
      "Penggantian biaya, kerugian, dan bunga karena tak dipenuhinya suatu perikatan mulai diwajibkan, bila debitur, walaupun telah dinyatakan lalai (somasi/ingebrekestelling), tetap lalai untuk memenuhi perikatan itu, atau jika sesuatu yang harus diberikan atau dilakukannya hanya dapat diberikan atau dilakukannya dalam waktu yang melampaui waktu yang telah ditentukan.",
    url_resmi: "https://peraturan.bpk.go.id/Details/215064/kuhperdata",
    kata_kunci: [
      "wanprestasi",
      "ganti rugi",
      "lalai",
      "somasi",
      "denda",
      "bunga",
      "liability",
      "kuhperdata",
    ],
  },
  {
    source_id: "SRC-KUHPER-1244-1245",
    regulasi: "Kitab Undang-Undang Hukum Perdata (KUHPerdata)",
    pasal: "Pasal 1244–1245",
    judul: "Keadaan Memaksa (Force Majeure / Overmacht)",
    kategori: "Hukum Perjanjian",
    teks_substansi:
      "Debitur harus dihukum untuk mengganti biaya, kerugian, dan bunga bila ia tak dapat membuktikan bahwa tidak dilaksanakannya perikatan itu atau tidak tepatnya waktu dalam melaksanakan perikatan itu disebabkan oleh sesuatu hal yang tak terduga, yang tak dapat dipertanggungkan kepadanya, walaupun tidak ada itikad buruk padanya (Pasal 1244). Tidak ada penggantian biaya, kerugian, dan bunga bila karena keadaan memaksa atau karena hal yang terjadi secara kebetulan, debitur terhalang untuk memberikan atau berbuat sesuatu yang diwajibkan (Pasal 1245).",
    url_resmi: "https://peraturan.bpk.go.id/Details/215064/kuhperdata",
    kata_kunci: [
      "force majeure",
      "keadaan memaksa",
      "overmacht",
      "tak terduga",
      "bencana",
      "kuhperdata",
    ],
  },
  {
    source_id: "SRC-KUHPER-1266-1267",
    regulasi: "Kitab Undang-Undang Hukum Perdata (KUHPerdata)",
    pasal: "Pasal 1266–1267",
    judul: "Pembatalan Perjanjian Timbal Balik & Pengesampingan Putusan Hakim",
    kategori: "Hukum Perjanjian",
    teks_substansi:
      "Syarat batal dianggap selalu dicantumkan dalam persetujuan yang timbal balik apabila salah satu pihak tidak memenuhi kewajibannya. Dalam hal demikian, persetujuan tidak batal demi hukum, melainkan pembatalannya harus dimintakan kepada pengadilan (Pasal 1266) kecuali Para Pihak secara seimbang menyepakati pengesampingannya. Pihak yang terhadapnya perikatan tidak dipenuhi dapat memilih memaksa pemenuhan persetujuan atau menuntut pembatalan disertai penggantian biaya, kerugian, dan bunga (Pasal 1267).",
    url_resmi: "https://peraturan.bpk.go.id/Details/215064/kuhperdata",
    kata_kunci: [
      "1266",
      "1267",
      "pemutusan",
      "pengakhiran",
      "pembatalan",
      "sepihak",
      "pengesampingan",
      "kuhperdata",
    ],
  },
  {
    source_id: "SRC-KUHPER-1365",
    regulasi: "Kitab Undang-Undang Hukum Perdata (KUHPerdata)",
    pasal: "Pasal 1365",
    judul: "Perbuatan Melawan Hukum (PMH / Onrechtmatige Daad)",
    kategori: "Hukum Perdata & Litigasi",
    teks_substansi:
      "Tiap perbuatan yang melanggar hukum dan membawa kerugian kepada orang lain, mewajibkan orang yang menimbulkan kerugian itu karena kesalahannya untuk menggantikan kerugian tersebut. Unsur kumulatif: adanya perbuatan melawan hukum, kesalahan, kerugian, dan hubungan kausalitas.",
    url_resmi: "https://peraturan.bpk.go.id/Details/215064/kuhperdata",
    kata_kunci: [
      "pmh",
      "perbuatan melawan hukum",
      "kerugian",
      "gugatan perdata",
      "kesalahan",
      "kausalitas",
    ],
  },

  // UU No. 40 Tahun 2007 tentang Perseroan Terbatas (UU PT) jo. UU Cipta Kerja
  {
    source_id: "SRC-UUPT-1",
    regulasi: "UU No. 40 Tahun 2007 tentang Perseroan Terbatas (jo. UU Cipta Kerja)",
    pasal: "Pasal 1",
    judul: "Definisi Perseroan Terbatas dan Organ Perseroan",
    kategori: "Hukum Perusahaan (Corporate)",
    teks_substansi:
      "Perseroan Terbatas adalah badan hukum yang merupakan persekutuan modal, didirikan berdasarkan perjanjian, melakukan kegiatan usaha dengan modal dasar yang seluruhnya terbagi dalam saham atau badan hukum perorangan yang memenuhi kriteria usaha mikro dan kecil sebagaimana diatur dalam UU Cipta Kerja. Organ Perseroan terdiri dari RUPS, Direksi, dan Dewan Komisaris.",
    url_resmi: "https://peraturan.bpk.go.id/Details/39965/uu-no-40-tahun-2007",
    kata_kunci: [
      "perseroan terbatas",
      "pt",
      "badan hukum",
      "organ perseroan",
      "rups",
      "direksi",
      "komisaris",
    ],
  },
  {
    source_id: "SRC-UUPT-3",
    regulasi: "UU No. 40 Tahun 2007 tentang Perseroan Terbatas",
    pasal: "Pasal 3",
    judul: "Tanggung Jawab Terbatas Pemegang Saham & Piercing the Corporate Veil",
    kategori: "Hukum Perusahaan (Corporate)",
    teks_substansi:
      "Pemegang saham Perseroan tidak bertanggung jawab secara pribadi atas perikatan yang dibuat atas nama Perseroan dan tidak bertanggung jawab atas kerugian Perseroan melebihi saham yang dimiliki (Pasal 3 ayat 1). Pembatasan ini tidak berlaku apabila persyaratan Perseroan sebagai badan hukum belum/tidak terpenuhi, pemegang saham beritikad buruk memanfaatkan Perseroan untuk kepentingan pribadi, terlibat perbuatan melawan hukum oleh Perseroan, atau menggunakan kekayaan Perseroan secara melawan hukum sehingga kekayaan Perseroan tidak cukup melunasi utang (Pasal 3 ayat 2).",
    url_resmi: "https://peraturan.bpk.go.id/Details/39965/uu-no-40-tahun-2007",
    kata_kunci: [
      "tanggung jawab terbatas",
      "pemegang saham",
      "piercing the corporate veil",
      "utang",
      "badan hukum",
      "uu pt",
    ],
  },
  {
    source_id: "SRC-UUPT-92-97",
    regulasi: "UU No. 40 Tahun 2007 tentang Perseroan Terbatas",
    pasal: "Pasal 92 & Pasal 97",
    judul: "Kewenangan, Fiduciary Duty, dan Business Judgment Rule Direksi",
    kategori: "Hukum Perusahaan (Corporate)",
    teks_substansi:
      "Direksi menjalankan pengurusan Perseroan untuk kepentingan Perseroan dan sesuai dengan maksud dan tujuan Perseroan (Pasal 92). Setiap anggota Direksi wajib dengan itikad baik dan penuh tanggung jawab menjalankan tugas pengurusan. Anggota Direksi bertanggung jawab penuh secara pribadi atas kerugian Perseroan apabila bersalah atau lalai, kecuali dapat membuktikan syarat Business Judgment Rule: kerugian bukan karena kesalahan/kelalaiannya, telah melakukan pengurusan dengan itikad baik dan kehati-hatian, tidak mempunyai benturan kepentingan, dan telah mengambil tindakan mencegah timbul/berlanjutnya kerugian (Pasal 97 ayat 5).",
    url_resmi: "https://peraturan.bpk.go.id/Details/39965/uu-no-40-tahun-2007",
    kata_kunci: [
      "direksi",
      "fiduciary duty",
      "business judgment rule",
      "tanggung jawab pribadi",
      "benturan kepentingan",
      "tata kelola",
      "uu pt",
    ],
  },
  {
    source_id: "SRC-UUPT-102",
    regulasi: "UU No. 40 Tahun 2007 tentang Perseroan Terbatas",
    pasal: "Pasal 102",
    judul: "Persetujuan RUPS atas Pengalihan atau Penjaminan >50% Kekayaan Bersih",
    kategori: "Hukum Perusahaan (Corporate)",
    teks_substansi:
      "Direksi wajib meminta persetujuan RUPS untuk mengalihkan kekayaan Perseroan atau menjadikan jaminan utang kekayaan Perseroan yang merupakan lebih dari 50% jumlah kekayaan bersih Perseroan dalam 1 transaksi atau lebih, baik yang berkaitan satu sama lain maupun tidak, dalam jangka waktu 1 tahun buku atau lebih sebagaimana diatur anggaran dasar.",
    url_resmi: "https://peraturan.bpk.go.id/Details/39965/uu-no-40-tahun-2007",
    kata_kunci: [
      "rups",
      "pengalihan aset",
      "penjaminan",
      "50%",
      "kekayaan bersih",
      "persetujuan",
      "uu pt",
    ],
  },
  {
    source_id: "SRC-UUPT-122-126",
    regulasi: "UU No. 40 Tahun 2007 tentang Perseroan Terbatas",
    pasal: "Pasal 122–126",
    judul: "Penggabungan, Peleburan, dan Pengambilalihan (M&A / Akuisisi)",
    kategori: "M&A & Investasi",
    teks_substansi:
      "Pengambilalihan (akuisisi) saham yang mengakibatkan beralihnya pengendalian terhadap Perseroan wajib memenuhi prosedur rancangan pengambilalihan, persetujuan RUPS dengan kuorum khusus, pengumuman surat kabar minimal 30 hari sebelum pemanggilan RUPS untuk hak keberatan kreditur, serta memperhatikan kepentingan Perseroan, pemegang saham minoritas, karyawan, kreditur, masyarakat, dan persaingan usaha yang sehat (Pasal 125–126).",
    url_resmi: "https://peraturan.bpk.go.id/Details/39965/uu-no-40-tahun-2007",
    kata_kunci: [
      "akuisisi",
      "merger",
      "pengambilalihan",
      "saham",
      "pengendalian",
      "kreditur",
      "m&a",
      "due diligence",
      "uji tuntas",
      "utang tersembunyi",
    ],
  },

  // UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)
  {
    source_id: "SRC-UUPDP-4",
    regulasi: "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)",
    pasal: "Pasal 4",
    judul: "Klasifikasi Data Pribadi Spesifik dan Umum",
    kategori: "Pelindungan Data Pribadi",
    teks_substansi:
      "Data Pribadi terdiri atas Data Pribadi yang bersifat spesifik (data kesehatan, biometrik, genetika, catatan kejahatan, data anak, data keuangan pribadi, dan data lainnya sesuai peraturan) dan Data Pribadi yang bersifat umum (nama lengkap, jenis kelamin, kewarganegaraan, agama, status perkawinan, dan data yang dikombinasikan untuk mengidentifikasi seseorang).",
    url_resmi: "https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022",
    kata_kunci: [
      "data pribadi",
      "data spesifik",
      "data umum",
      "pelanggan",
      "karyawan",
      "uu pdp",
    ],
  },
  {
    source_id: "SRC-UUPDP-20",
    regulasi: "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)",
    pasal: "Pasal 20",
    judul: "Dasar Pemrosesan Data Pribadi & Persetujuan Sah Secara Eksplisit",
    kategori: "Pelindungan Data Pribadi",
    teks_substansi:
      "Pengendali Data Pribadi wajib memiliki dasar pemrosesan Data Pribadi yang meliputi: persetujuan yang sah secara eksplisit dari Subjek Data Pribadi untuk 1 atau beberapa tujuan tertentu yang telah disampaikan; pemenuhan kewajiban perjanjian; pemenuhan kewajiban hukum; pemenuhan kepentingan vital; pelaksanaan tugas kepentingan umum; atau pemenuhan kepentingan sah lainnya dengan memperhatikan keseimbangan hak Subjek Data.",
    url_resmi: "https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022",
    kata_kunci: [
      "pemrosesan data",
      "persetujuan eksplisit",
      "consent",
      "pengendali data",
      "transfer data",
      "uu pdp",
    ],
  },
  {
    source_id: "SRC-UUPDP-35-39",
    regulasi: "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)",
    pasal: "Pasal 35–39",
    judul: "Kewajiban Keamanan, Kerahasiaan, dan Pengawasan Pengendali Data",
    kategori: "Pelindungan Data Pribadi",
    teks_substansi:
      "Pengendali Data Pribadi wajib melindungi dan memastikan keamanan Data Pribadi yang diprosesnya melalui penyusunan dan penerapan langkah teknis operasional untuk melindungi Data Pribadi dari gangguan pemrosesan yang bertentangan dengan peraturan (Pasal 35), menjaga kerahasiaan (Pasal 36), melakukan pengawasan terhadap setiap pihak yang terlibat termasuk Prosesor Data / Vendor (Pasal 37), serta mencegah akses secara tidak sah (Pasal 39).",
    url_resmi: "https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022",
    kata_kunci: [
      "keamanan data",
      "prosesor data",
      "vendor",
      "kerahasiaan",
      "akses tidak sah",
      "kebocoran",
      "uu pdp",
    ],
  },
  {
    source_id: "SRC-UUPDP-46",
    regulasi: "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)",
    pasal: "Pasal 46",
    judul: "Kewajiban Pemberitahuan Kegagalan Pelindungan Data Pribadi (3x24 Jam)",
    kategori: "Pelindungan Data Pribadi",
    teks_substansi:
      "Dalam hal terjadi kegagalan Pelindungan Data Pribadi (data breach), Pengendali Data Pribadi wajib menyampaikan pemberitahuan secara tertulis paling lambat 3 x 24 (tiga kali dua puluh empat) jam kepada Subjek Data Pribadi dan Lembaga Pelindungan Data Pribadi, memuat minimal data yang terungkap, kapan dan bagaimana terungkap, serta upaya penanganan dan pemulihan.",
    url_resmi: "https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022",
    kata_kunci: [
      "kebocoran data",
      "data breach",
      "3x24 jam",
      "notifikasi",
      "kegagalan pelindungan data",
      "uu pdp",
    ],
  },
  {
    source_id: "SRC-UUPDP-57-67",
    regulasi: "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)",
    pasal: "Pasal 57 & Pasal 67",
    judul: "Sanksi Administratif (Denda hingga 2% Pendapatan Tahunan) & Sanksi Pidana",
    kategori: "Pelindungan Data Pribadi",
    teks_substansi:
      "Pelanggaran kewajiban pengendali/prosesor data dikenai sanksi administratif berupa peringatan tertulis, penghentian sementara kegiatan pemrosesan, penghapusan/pemusnahan data, dan/atau denda administratif paling tinggi 2% dari pendapatan tahunan atau penerimaan tahunan terhadap variabel pelanggaran (Pasal 57). Pengungkapan, penggunaan, atau perolehan Data Pribadi secara melawan hukum diancam pidana penjara dan/atau denda miliaran rupiah, serta pidana denda korporasi hingga 10 kali maksimal (Pasal 67 & Pasal 70).",
    url_resmi: "https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022",
    kata_kunci: [
      "sanksi administratif",
      "denda 2%",
      "pidana data pribadi",
      "korporasi",
      "kebocoran data",
      "uu pdp",
    ],
  },

  // UU ITE (UU No. 11/2008 jo. UU No. 19/2016 jo. UU No. 1/2024)
  {
    source_id: "SRC-UUITE-5",
    regulasi: "UU Informasi dan Transaksi Elektronik (UU No. 11/2008 jo. UU No. 19/2016 jo. UU No. 1/2024)",
    pasal: "Pasal 5",
    judul: "Informasi dan Dokumen Elektronik sebagai Alat Bukti Hukum yang Sah",
    kategori: "Transaksi Elektronik & Pembuktian",
    teks_substansi:
      "Informasi Elektronik dan/atau Dokumen Elektronik dan/atau hasil cetaknya merupakan alat bukti hukum yang sah dan merupakan perluasan dari alat bukti yang sah sesuai dengan Hukum Acara yang berlaku di Indonesia, sepanjang informasi di dalamnya dapat diakses, ditampilkan, dijamin keutuhannya, dan dapat dipertanggungjawabkan.",
    url_resmi: "https://peraturan.bpk.go.id/Details/274494/uu-no-1-tahun-2024",
    kata_kunci: [
      "dokumen elektronik",
      "alat bukti",
      "email",
      "log sistem",
      "uu ite",
      "pembuktian",
    ],
  },
  {
    source_id: "SRC-UUITE-11",
    regulasi: "UU Informasi dan Transaksi Elektronik (UU No. 11/2008 jo. UU No. 1/2024)",
    pasal: "Pasal 11",
    judul: "Kekuatan Hukum Tanda Tangan Elektronik",
    kategori: "Transaksi Elektronik & Pembuktian",
    teks_substansi:
      "Tanda Tangan Elektronik memiliki kekuatan hukum dan akibat hukum yang sah selama memenuhi persyaratan: data pembuatan terkait hanya kepada Penanda Tangan, berada dalam kuasa Penanda Tangan saat penandatanganan, segala perubahan dapat diketahui, dan terdapat cara tertentu untuk mengidentifikasi Penanda Tangan serta menunjukkan persetujuan.",
    url_resmi: "https://peraturan.bpk.go.id/Details/274494/uu-no-1-tahun-2024",
    kata_kunci: [
      "tanda tangan elektronik",
      "e-signature",
      "keabsahan",
      "uu ite",
    ],
  },
  {
    source_id: "SRC-UUITE-18",
    regulasi: "UU Informasi dan Transaksi Elektronik (UU No. 11/2008 jo. UU No. 1/2024)",
    pasal: "Pasal 18",
    judul: "Kekuatan Mengikat Kontrak Elektronik & Pilihan Hukum",
    kategori: "Transaksi Elektronik & Pembuktian",
    teks_substansi:
      "Transaksi Elektronik yang dituangkan ke dalam Kontrak Elektronik mengikat Para Pihak. Para Pihak memiliki kewenangan untuk memilih hukum yang berlaku bagi Transaksi Elektronik internasional yang dibuatnya serta memilih forum pengadilan, arbitrase, atau lembaga penyelesaian sengketa alternatif lainnya.",
    url_resmi: "https://peraturan.bpk.go.id/Details/274494/uu-no-1-tahun-2024",
    kata_kunci: [
      "kontrak elektronik",
      "transaksi elektronik",
      "pilihan hukum",
      "yurisdiksi",
      "uu ite",
    ],
  },

  // UU Ketenagakerjaan (UU No. 13/2003 jo. UU No. 6/2023 Cipta Kerja) & PP No. 35/2021
  {
    source_id: "SRC-UUCK-PKWT",
    regulasi: "UU No. 6 Tahun 2023 (Cipta Kerja) & PP No. 35 Tahun 2021",
    pasal: "Pasal 56–61A UU Ketenagakerjaan (diubah UU Cipta Kerja) & Pasal 15–17 PP 35/2021",
    judul: "Ketentuan PKWT, Jangka Waktu Maksimal 5 Tahun, dan Uang Kompensasi",
    kategori: "Ketenagakerjaan",
    teks_substansi:
      "PKWT hanya dapat dibuat untuk pekerjaan tertentu yang menurut jenis dan sifat atau kegiatan pekerjaannya akan selesai dalam waktu tertentu (maksimal 5 tahun termasuk perpanjangan). Pengusaha wajib memberikan uang kompensasi kepada pekerja PKWT yang telah mempunyai masa kerja paling sedikit 1 bulan secara terus-menerus pada saat berakhirnya PKWT.",
    url_resmi: "https://peraturan.bpk.go.id/Details/246523/uu-no-6-tahun-2023",
    kata_kunci: [
      "pkwt",
      "kontrak kerja",
      "kompensasi",
      "ketenagakerjaan",
      "cipta kerja",
      "pp 35",
    ],
  },
  {
    source_id: "SRC-UUCK-ALIHDAYA",
    regulasi: "UU No. 6 Tahun 2023 (Cipta Kerja) & PP No. 35 Tahun 2021",
    pasal: "Pasal 64–66 UU Ketenagakerjaan (diubah UU Cipta Kerja)",
    judul: "Ketentuan Alih Daya (Outsourcing) & Pelindungan Pekerja",
    kategori: "Ketenagakerjaan",
    teks_substansi:
      "Perusahaan dapat menyerahkan sebagian pelaksanaan pekerjaan kepada perusahaan alih daya melalui perjanjian tertulis. Hubungan kerja antara perusahaan alih daya dengan pekerja dapat berdasarkan PKWT atau PKWTT secara tertulis, dengan kewajiban pelindungan upah, kesejahteraan, syarat kerja, serta syarat pengalihan pelindungan hak (TUPE) apabila terjadi pergantian perusahaan alih daya.",
    url_resmi: "https://peraturan.bpk.go.id/Details/246523/uu-no-6-tahun-2023",
    kata_kunci: [
      "alih daya",
      "outsourcing",
      "vendor tenaga kerja",
      "cipta kerja",
      "ketenagakerjaan",
    ],
  },
  {
    source_id: "SRC-UUCK-PHK",
    regulasi: "UU No. 6 Tahun 2023 (Cipta Kerja) & PP No. 35 Tahun 2021",
    pasal: "Pasal 151–156 UU Ketenagakerjaan (diubah UU Cipta Kerja) & Pasal 37–40 PP 35/2021",
    judul: "Prosedur Pemberitahuan PHK & Hak Pesangon / Uang Penghargaan Masa Kerja",
    kategori: "Ketenagakerjaan",
    teks_substansi:
      "Pengusaha wajib memberitahukan maksud dan alasan PHK secara tertulis kepada pekerja dan/atau serikat pekerja paling lama 14 hari kerja sebelum PHK. Dalam hal terjadi PHK, pengusaha wajib membayar uang pesangon, uang penghargaan masa kerja, dan/atau uang penggantian hak sesuai alasan PHK sebagaimana diatur dalam PP No. 35 Tahun 2021.",
    url_resmi: "https://peraturan.bpk.go.id/Details/161904/pp-no-35-tahun-2021",
    kata_kunci: [
      "phk",
      "pesangon",
      "pemutusan hubungan kerja",
      "cipta kerja",
      "pp 35",
    ],
  },

  // UU No. 30 Tahun 1999 tentang Arbitrase & APS
  {
    source_id: "SRC-UUARB-3-11",
    regulasi: "UU No. 30 Tahun 1999 tentang Arbitrase dan Alternatif Penyelesaian Sengketa",
    pasal: "Pasal 3 & Pasal 11",
    judul: "Kompetensi Absolut Klausul Arbitrase",
    kategori: "Penyelesaian Sengketa",
    teks_substansi:
      "Pengadilan Negeri tidak berwenang untuk mengadili sengketa para pihak yang telah terikat dalam perjanjian arbitrase (Pasal 3). Adanya perjanjian arbitrase tertulis meniadakan hak para pihak untuk mengajukan penyelesaian sengketa ke Pengadilan Negeri, dan Pengadilan Negeri wajib menolak serta tidak akan campur tangan dalam sengketa yang telah ditetapkan melalui arbitrase (Pasal 11).",
    url_resmi: "https://peraturan.bpk.go.id/Details/45348/uu-no-30-tahun-1999",
    kata_kunci: [
      "arbitrase",
      "bani",
      "siac",
      "kompetensi absolut",
      "sengketa",
      "pengadilan negeri",
    ],
  },
  {
    source_id: "SRC-UUARB-6",
    regulasi: "UU No. 30 Tahun 1999 tentang Arbitrase dan Alternatif Penyelesaian Sengketa",
    pasal: "Pasal 6",
    judul: "Penyelesaian Sengketa Non-Litigasi, Negosiasi, dan Mediasi",
    kategori: "Penyelesaian Sengketa",
    teks_substansi:
      "Sengketa atau beda pendapat perdata dapat diselesaikan oleh para pihak melalui alternatif penyelesaian sengketa yang didasarkan pada itikad baik dengan mengesampingkan penyelesaian secara litigasi di Pengadilan Negeri melalui pertemuan langsung (musyawarah/negosiasi) dalam waktu paling lama 14 hari atau melalui bantuan penasihat ahli/mediator; kesepakatan tertulis bersifat final dan mengikat.",
    url_resmi: "https://peraturan.bpk.go.id/Details/45348/uu-no-30-tahun-1999",
    kata_kunci: [
      "mediasi",
      "musyawarah",
      "negosiasi",
      "non-litigasi",
      "aps",
      "sengketa",
    ],
  },

  // Hukum Acara & Pidana Korporasi
  {
    source_id: "SRC-HIR-164",
    regulasi: "HIR / RBg (Hukum Acara Perdata Indonesia)",
    pasal: "Pasal 164 HIR / Pasal 284 RBg",
    judul: "Alat Bukti dalam Perkara Perdata",
    kategori: "Hukum Acara & Litigasi",
    teks_substansi:
      "Alat bukti yang sah dalam hukum acara perdata meliputi: (1) bukti surat/tulisan (akta autentik & akta di bawah tangan); (2) bukti saksi; (3) persangkaan; (4) pengakuan; dan (5) sumpah — yang diperluas dengan dokumen dan informasi elektronik berdasarkan Pasal 5 UU ITE.",
    url_resmi: "https://jdih.mahkamahagung.go.id",
    kata_kunci: [
      "alat bukti",
      "perdata",
      "hir",
      "rbg",
      "pembuktian",
      "gugatan",
      "surat",
      "akta",
    ],
  },
  {
    source_id: "SRC-KUHAP-184",
    regulasi: "UU No. 8 Tahun 1981 tentang Hukum Acara Pidana (KUHAP Lama)",
    pasal: "Pasal 183–184 (KUHAP Lama)",
    judul: "Alat Bukti dalam Perkara Pidana (Aturan Lama — Cek Transisi)",
    kategori: "Hukum Acara & Pidana Korporasi",
    status_berlaku: "Perlu Verifikasi Transisi",
    keterangan_status:
      "Hukum acara pidana lama (UU No. 8 Tahun 1981). Pastikan ketentuan yang dikutip tidak berubah/digantikan oleh KUHAP Baru dan aturan peralihannya di JDIH resmi sebelum digunakan.",
    teks_substansi:
      "Dalam KUHAP lama (UU No. 8 Tahun 1981), alat bukti mencakup keterangan saksi, keterangan ahli, surat, petunjuk, dan keterangan terdakwa dengan syarat minimum dua alat bukti sah (Pasal 183–184). Wajib dilakukan pengecekan silang terhadap ketentuan KUHAP Baru dan ketentuan peralihannya sebelum dijadikan satu-satunya dasar hukum.",
    url_resmi: "https://peraturan.bpk.go.id/Details/47041/uu-no-8-tahun-1981",
    kata_kunci: [
      "kuhap",
      "kuhap lama",
      "alat bukti pidana",
      "pidana",
      "penyidikan",
      "saksi",
      "ahli",
      "eksepsi",
    ],
  },
  {
    source_id: "SRC-KUHP-LAMA-WVS",
    regulasi: "Kitab Undang-Undang Hukum Pidana Lama (Wetboek van Strafrecht / WvS)",
    pasal: "KUHP Lama (WvS)",
    judul: "Status Keberlakuan KUHP Lama (Digantikan UU No. 1 Tahun 2023)",
    kategori: "Hukum Acara & Pidana Korporasi",
    status_berlaku: "Dicabut / Digantikan",
    keterangan_status:
      "Dicabut dan digantikan oleh UU No. 1 Tahun 2023 tentang KUHP sesuai tanggal berlakunya serta ketentuan peralihan.",
    teks_substansi:
      "Ketentuan hukum pidana materiil dalam KUHP lama (WvS) telah digantikan oleh UU No. 1 Tahun 2023 tentang Kitab Undang-Undang Hukum Pidana. Perkara yang sedang berjalan wajib memperhatikan ketentuan peralihan (asas lex mitior / aturan yang paling meringankan).",
    url_resmi: "https://peraturan.bpk.go.id/Details/234935/uu-no-1-tahun-2023",
    kata_kunci: ["kuhp lama", "wvs", "dicabut", "pidana", "peralihan"],
  },
  {
    source_id: "SRC-KUHP-BARU-2023",
    regulasi: "UU No. 1 Tahun 2023 tentang Kitab Undang-Undang Hukum Pidana (KUHP Baru)",
    pasal: "Hukum Pidana Materiil Nasional",
    judul: "Pilar 1 Hukum Pidana Nasional — Hukum Pidana Materiil (KUHP Baru)",
    kategori: "Hukum Acara & Pidana Korporasi",
    status_berlaku: "Berlaku",
    keterangan_status:
      "Berlaku sebagai kodifikasi hukum pidana materiil nasional Indonesia (berbeda dari hukum acara pidana / KUHAP).",
    teks_substansi:
      "UU No. 1 Tahun 2023 mengatur hukum pidana materiil nasional, termasuk asas legalitas, pertanggungjawaban pidana individu dan korporasi, penyertaan (deelneming), serta jenis pidana dan tindakan. Untuk prosedur beracara di persidangan (dakwaan, eksepsi, tanggapan penuntut umum, putusan sela, alat bukti), rujuk KUHAP Baru dan ketentuan peralihannya.",
    url_resmi: "https://peraturan.bpk.go.id/Details/234935/uu-no-1-tahun-2023",
    kata_kunci: [
      "kuhp baru",
      "uu 1 2023",
      "pidana materiil",
      "deelneming",
      "penyertaan",
      "tindak pidana",
    ],
  },
  {
    source_id: "SRC-KUHAP-BARU",
    regulasi: "KUHAP Baru (Hukum Acara Pidana Baru)",
    pasal: "Hukum Acara Pidana (Verifikasi Pasal di JDIH)",
    judul: "Pilar 2 Hukum Pidana Nasional — KUHAP Baru (Hukum Acara Pidana)",
    kategori: "Hukum Acara & Pidana Korporasi",
    status_berlaku: "Perlu Verifikasi Nomor & Pasal di JDIH",
    keterangan_status:
      "Wajib dicek nomor UU resmi, pasal spesifik (syarat dakwaan, eksepsi, tanggapan penuntut umum, alat bukti, putusan sela), dan ketentuan peralihan di JDIH resmi sebelum dikutip dalam dokumen final.",
    teks_substansi:
      "KUHAP Baru merupakan pilar hukum acara pidana (hukum pidana formil) yang mengatur penyelidikan, penyidikan, penuntutan, surat dakwaan, eksepsi (nota keberatan), tanggapan jaksa penuntut umum, putusan sela, pembuktian, dan upaya hukum. Jangan mengarang nomor pasal; wajib verifikasi nomor UU dan pasal resmi melalui JDIH.",
    url_resmi: "https://jdih.setneg.go.id",
    kata_kunci: [
      "kuhap baru",
      "hukum acara pidana",
      "dakwaan",
      "eksepsi",
      "putusan sela",
      "tanggapan penuntut umum",
      "alat bukti",
      "sidang pidana",
    ],
  },
  {
    source_id: "SRC-UU-PENYESUAIAN-PIDANA",
    regulasi: "UU Penyesuaian Pidana",
    pasal: "Penyesuaian Ketentuan Pidana (Verifikasi di JDIH)",
    judul: "Pilar 3 Hukum Pidana Nasional — UU Penyesuaian Pidana",
    kategori: "Hukum Acara & Pidana Korporasi",
    status_berlaku: "Perlu Verifikasi Nomor & Pasal di JDIH",
    keterangan_status:
      "Salah satu dari 3 pilar hukum pidana nasional bersama KUHP Baru & KUHAP Baru. Wajib verifikasi nomor UU resmi dan pasal penyesuaian terkait melalui JDIH resmi.",
    teks_substansi:
      "UU Penyesuaian Pidana menyelaraskan ketentuan pidana dalam berbagai undang-undang sektoral dan peraturan daerah dengan sistem pemidanaan dan kategori denda pada KUHP Baru (UU No. 1 Tahun 2023). Wajib verifikasi nomor UU dan pasal penyesuaian spesifik di portal JDIH resmi sebelum dikutip.",
    url_resmi: "https://jdih.setneg.go.id",
    kata_kunci: [
      "uu penyesuaian pidana",
      "penyesuaian pidana",
      "3 pilar pidana",
      "kuhp baru",
      "kuhap baru",
      "pidana",
    ],
  },
  {
    source_id: "SRC-PIDKOR-PERMA13-KUHP",
    regulasi: "PERMA No. 13 Tahun 2016 & UU No. 1 Tahun 2023 (KUHP Baru)",
    pasal: "Pasal 4 PERMA 13/2016 & Pasal 45–50 UU No. 1/2023",
    judul: "Pertanggungjawaban Pidana Korporasi dan Pengurus",
    kategori: "Hukum Acara & Pidana Korporasi",
    teks_substansi:
      "Korporasi merupakan subjek tindak pidana yang dapat dimintai pertanggungjawaban pidana bersama atau terpisah dari pengurus yang mempunyai kedudukan fungsional. Penilaian kesalahan korporasi antara lain melihat apakah korporasi memperoleh keuntungan/manfaat, membiarkan terjadinya tindak pidana, atau tidak melakukan langkah pencegahan dan kepatuhan (compliance program) yang memadai.",
    url_resmi: "https://peraturan.bpk.go.id/Details/234935/uu-no-1-tahun-2023",
    kata_kunci: [
      "pidana korporasi",
      "perma 13",
      "kuhp baru",
      "pengurus",
      "direksi",
      "compliance",
      "tindak pidana",
    ],
  },

  // UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022 (Pembentukan Peraturan Perundang-undangan)
  {
    source_id: "SRC-UU12-7",
    regulasi:
      "UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022 tentang Pembentukan Peraturan Perundang-undangan",
    pasal: "Pasal 7",
    judul: "Jenis dan Hierarki Peraturan Perundang-undangan",
    kategori: "Hukum Pemerintahan & Legislasi",
    teks_substansi:
      "Jenis dan hierarki Peraturan Perundang-undangan terdiri atas: (a) UUD NRI Tahun 1945; (b) Ketetapan MPR; (c) UU/Perppu; (d) Peraturan Pemerintah; (e) Peraturan Presiden; (f) Peraturan Daerah Provinsi; dan (g) Peraturan Daerah Kabupaten/Kota. Kekuatan hukum Peraturan Perundang-undangan sesuai dengan hierarki tersebut (lex superior derogat legi inferiori).",
    url_resmi: "https://peraturan.bpk.go.id/Details/212810/uu-no-13-tahun-2022",
    kata_kunci: [
      "hierarki",
      "peraturan perundang-undangan",
      "raperda",
      "permen",
      "perkada",
      "uu 12 2011",
      "uu 13 2022",
    ],
  },
  {
    source_id: "SRC-UU12-5-6",
    regulasi:
      "UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022 tentang Pembentukan Peraturan Perundang-undangan",
    pasal: "Pasal 5 & Pasal 6",
    judul: "Asas Pembentukan dan Asas Materi Muatan Peraturan",
    kategori: "Hukum Pemerintahan & Legislasi",
    teks_substansi:
      "Pembentukan peraturan wajib memenuhi asas kejelasan tujuan, kelembagaan atau pejabat pembentuk yang tepat, kesesuaian antara jenis, hierarki, dan materi muatan, dapat dilaksanakan, kedayagunaan dan kehasilgunaan, kejelasan rumusan, dan keterbukaan (Pasal 5), serta mencerminkan pengayoman, kemanusiaan, keadilan, kesamaan kedudukan, ketertiban dan kepastian hukum (Pasal 6).",
    url_resmi: "https://peraturan.bpk.go.id/Details/212810/uu-no-13-tahun-2022",
    kata_kunci: [
      "asas pembentukan",
      "materi muatan",
      "legal drafting",
      "harmonisasi",
      "uu 12 2011",
    ],
  },
  {
    source_id: "SRC-UU12-43-LAMPIRAN",
    regulasi:
      "UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022 tentang Pembentukan Peraturan Perundang-undangan",
    pasal: "Pasal 43, Pasal 56 & Lampiran I–II",
    judul: "Kewajiban Naskah Akademik & Teknik Penyusunan Peraturan",
    kategori: "Hukum Pemerintahan & Legislasi",
    teks_substansi:
      "Rancangan Undang-Undang dan Rancangan Peraturan Daerah wajib disertai Naskah Akademik (kecuali rancangan APBN/APBD, penetapan Perppu, atau pencabutan) yang memuat landasan filosofis, sosiologis, dan yuridis sesuai Lampiran I, serta dirumuskan dengan sistematika Judul, Pembukaan (Konsiderans Menimbang & Dasar Hukum Mengingat), Batang Tubuh, Penutup, dan Penjelasan sesuai Lampiran II.",
    url_resmi: "https://peraturan.bpk.go.id/Details/212810/uu-no-13-tahun-2022",
    kata_kunci: [
      "naskah akademik",
      "konsiderans",
      "menimbang",
      "mengingat",
      "teknik penyusunan",
      "raperda",
    ],
  },

  // UU No. 30 Tahun 2014 tentang Administrasi Pemerintahan
  {
    source_id: "SRC-UUAP-10",
    regulasi: "UU No. 30 Tahun 2014 tentang Administrasi Pemerintahan",
    pasal: "Pasal 10",
    judul: "Asas-Asas Umum Pemerintahan yang Baik (AUPB)",
    kategori: "Hukum Pemerintahan & TUN",
    teks_substansi:
      "Asas-Asas Umum Pemerintahan yang Baik (AUPB) meliputi asas: (a) kepastian hukum; (b) kemanfaatan; (c) ketidakberpihakan; (d) kecermatan; (e) tidak menyalahgunakan kewenangan; (f) keterbukaan; (g) kepentingan umum; dan (h) pelayanan yang baik. Keputusan atau tindakan pejabat yang melanggar AUPB dapat dibatalkan melalui upaya administratif maupun PTUN.",
    url_resmi: "https://peraturan.bpk.go.id/Details/38695/uu-no-30-tahun-2014",
    kata_kunci: [
      "aupb",
      "administrasi pemerintahan",
      "kecermatan",
      "kepastian hukum",
      "menyalahgunakan kewenangan",
      "uu 30 2014",
    ],
  },
  {
    source_id: "SRC-UUAP-17-24",
    regulasi: "UU No. 30 Tahun 2014 tentang Administrasi Pemerintahan",
    pasal: "Pasal 17–19 & Pasal 22–24",
    judul: "Larangan Penyalahgunaan Wewenang & Syarat Diskresi Pejabat",
    kategori: "Hukum Pemerintahan & TUN",
    teks_substansi:
      "Badan dan/atau Pejabat Pemerintahan dilarang menyalahgunakan wewenang yang meliputi larangan melampaui wewenang, mencampuradukkan wewenang, dan/atau bertindak sewenang-wenang (Pasal 17). Penggunaan diskresi hanya dapat dilakukan oleh pejabat berwenang untuk melancarkan penyelenggaraan pemerintahan, mengisi kekosongan hukum, memberikan kepastian hukum, dan mengatasi stagnasi dalam keadaan tertentu guna kemanfaatan umum (Pasal 22–24).",
    url_resmi: "https://peraturan.bpk.go.id/Details/38695/uu-no-30-tahun-2014",
    kata_kunci: [
      "wewenang",
      "diskresi",
      "penyalahgunaan wewenang",
      "sewenang-wenang",
      "pejabat",
      "uu 30 2014",
    ],
  },
  {
    source_id: "SRC-UUAP-52-56",
    regulasi: "UU No. 30 Tahun 2014 tentang Administrasi Pemerintahan",
    pasal: "Pasal 52–56",
    judul: "Syarat Sah Keputusan Tata Usaha Negara (KTUN / SK)",
    kategori: "Hukum Pemerintahan & TUN",
    teks_substansi:
      "Syarat sahnya Keputusan meliputi: (a) ditetapkan oleh pejabat yang berwenang; (b) dibuat sesuai prosedur; dan (c) substansi yang sesuai dengan objek Keputusan (Pasal 52). Keputusan yang tidak memenuhi syarat wewenang menjadi tidak sah (batal demi hukum), sedangkan cacat prosedur atau substansi dapat dibatalkan (Pasal 56).",
    url_resmi: "https://peraturan.bpk.go.id/Details/38695/uu-no-30-tahun-2014",
    kata_kunci: [
      "surat keputusan",
      "sk",
      "ktun",
      "syarat sah keputusan",
      "batal demi hukum",
      "uu 30 2014",
    ],
  },

  // UU No. 5 Tahun 1986 jo. UU No. 51 Tahun 2009 (Peradilan Tata Usaha Negara / PTUN)
  {
    source_id: "SRC-UUPTUN-1-53",
    regulasi:
      "UU No. 5 Tahun 1986 jo. UU No. 51 Tahun 2009 tentang Peradilan Tata Usaha Negara",
    pasal: "Pasal 1 angka 9 & Pasal 53",
    judul: "Objek Sengketa TUN & Alasan Gugatan PTUN",
    kategori: "Hukum Pemerintahan & TUN",
    teks_substansi:
      "Keputusan Tata Usaha Negara adalah penetapan tertulis oleh badan/pejabat TUN yang berisi tindakan hukum TUN berdasarkan peraturan perundang-undangan yang bersifat konkret, individual, dan final yang menimbulkan akibat hukum. Orang atau badan hukum perdata yang kepentingannya dirugikan dapat mengajukan gugatan ke PTUN dengan alasan KTUN bertentangan dengan peraturan perundang-undangan dan/atau AUPB (Pasal 53).",
    url_resmi: "https://peraturan.bpk.go.id/Details/38831/uu-no-51-tahun-2009",
    kata_kunci: [
      "ptun",
      "sengketa tun",
      "ktun",
      "konkret individual final",
      "gugatan ptun",
    ],
  },
  {
    source_id: "SRC-UUPTUN-55",
    regulasi:
      "UU No. 5 Tahun 1986 jo. UU No. 51 Tahun 2009 tentang Peradilan Tata Usaha Negara",
    pasal: "Pasal 55",
    judul: "Tenggang Waktu Gugatan PTUN (90 Hari)",
    kategori: "Hukum Pemerintahan & TUN",
    teks_substansi:
      "Gugatan dapat diajukan hanya dalam tenggang waktu 90 (sembilan puluh) hari terhitung sejak saat diterimanya atau diumumkannya Keputusan Badan atau Pejabat Tata Usaha Negara, setelah menempuh upaya administratif sebagaimana diatur dalam UU Administrasi Pemerintahan dan PERMA No. 6 Tahun 2018.",
    url_resmi: "https://peraturan.bpk.go.id/Details/38831/uu-no-51-tahun-2009",
    kata_kunci: [
      "90 hari",
      "tenggang waktu",
      "kadaluarsa",
      "ptun",
      "upaya administratif",
    ],
  },

  // UU No. 16 Tahun 2011 tentang Bantuan Hukum
  {
    source_id: "SRC-UUBANKUM-1-5",
    regulasi: "UU No. 16 Tahun 2011 tentang Bantuan Hukum",
    pasal: "Pasal 1, Pasal 4 & Pasal 5",
    judul: "Hak Penerima Bantuan Hukum & Ruang Lingkup Layanan LBH",
    kategori: "Bantuan Hukum (LBH)",
    teks_substansi:
      "Bantuan Hukum adalah jasa hukum yang diberikan oleh Pemberi Bantuan Hukum (OBH/LBH terakreditasi) secara cuma-cuma kepada Penerima Bantuan Hukum yaitu orang atau kelompok orang miskin yang tidak dapat memenuhi hak dasar secara layak dan mandiri. Meliputi masalah hukum keperdataan, pidana, dan tata usaha negara baik litigasi maupun non-litigasi.",
    url_resmi: "https://peraturan.bpk.go.id/Details/39252/uu-no-16-tahun-2011",
    kata_kunci: [
      "bantuan hukum",
      "lbh",
      "pro bono",
      "cuma-cuma",
      "miskin",
      "uu 16 2011",
    ],
  },
  {
    source_id: "SRC-UUBANKUM-14",
    regulasi: "UU No. 16 Tahun 2011 tentang Bantuan Hukum",
    pasal: "Pasal 14 & Pasal 15",
    judul: "Syarat Permohonan Bantuan Hukum & Surat Keterangan Tidak Mampu (SKTM)",
    kategori: "Bantuan Hukum (LBH)",
    teks_substansi:
      "Untuk memperoleh Bantuan Hukum, pemohon harus mengajukan permohonan tertulis/lisan yang berisi identitas dan uraian singkat pokok persoalan, menyerahkan dokumen berkenaan dengan perkara, dan melampirkan Surat Keterangan Miskin/Tidak Mampu (SKTM) dari lurah/kepala desa atau dokumen pengganti (kartu jaminan sosial/DTKS). Pemberi Bantuan Hukum wajib memeriksa kelengkapan dalam waktu paling lama 3 hari kerja.",
    url_resmi: "https://peraturan.bpk.go.id/Details/39252/uu-no-16-tahun-2011",
    kata_kunci: [
      "sktm",
      "tidak mampu",
      "permohonan bantuan hukum",
      "verifikasi",
      "lbh",
      "uu 16 2011",
    ],
  },

  // UU No. 18 Tahun 2003 tentang Advokat
  {
    source_id: "SRC-UUADV-16-19",
    regulasi: "UU No. 18 Tahun 2003 tentang Advokat",
    pasal: "Pasal 16, Pasal 18 & Pasal 19",
    judul: "Hak Imunitas, Larangan Diskriminasi, dan Kerahasiaan Klien Advokat",
    kategori: "Profesi Advokat & Law Firm",
    teks_substansi:
      "Advokat tidak dapat dituntut baik secara perdata maupun pidana dalam menjalankan tugas profesinya dengan itikad baik untuk kepentingan pembelaan Klien di dalam maupun di luar sidang pengadilan (Pasal 16 jo. Putusan MK No. 26/PUU-XI/2013). Advokat wajib merahasiakan segala sesuatu yang diketahui atau diperoleh dari Kliennya karena hubungan profesinya, kecuali ditentukan lain oleh Undang-Undang (Pasal 19).",
    url_resmi: "https://peraturan.bpk.go.id/Details/43915/uu-no-18-tahun-2003",
    kata_kunci: [
      "advokat",
      "hak imunitas",
      "kerahasiaan klien",
      "law firm",
      "kuasa hukum",
      "uu 18 2003",
    ],
  },
  {
    source_id: "SRC-UUADV-21-22",
    regulasi: "UU No. 18 Tahun 2003 tentang Advokat",
    pasal: "Pasal 21 & Pasal 22",
    judul: "Honorarium Jasa Hukum & Kewajiban Bantuan Hukum Cuma-Cuma",
    kategori: "Profesi Advokat & Law Firm",
    teks_substansi:
      "Advokat berhak menerima honorarium atas jasa hukum yang telah diberikan kepada Kliennya yang ditetapkan secara wajar berdasarkan persetujuan kedua belah pihak (Pasal 21). Advokat wajib memberikan bantuan hukum secara cuma-cuma kepada pencari keadilan yang tidak mampu (Pasal 22).",
    url_resmi: "https://peraturan.bpk.go.id/Details/43915/uu-no-18-tahun-2003",
    kata_kunci: [
      "honorarium",
      "retainer",
      "engagement",
      "pro bono",
      "advokat",
      "uu 18 2003",
    ],
  },

  // PP No. 5 Tahun 2021 tentang Perizinan Berusaha Berbasis Risiko (OSS RBA)
  {
    source_id: "SRC-PP5-OSS-RBA",
    regulasi:
      "PP No. 5 Tahun 2021 tentang Penyelenggaraan Perizinan Berusaha Berbasis Risiko (OSS RBA)",
    pasal: "Pasal 4, Pasal 7–15 & Pasal 176",
    judul: "Persyaratan Dasar (KKPR, Lingkungan, PBG/SLF) & NIB / Sertifikat Standar",
    kategori: "Perizinan & Kepatuhan Usaha",
    teks_substansi:
      "Pelaksanaan kegiatan usaha wajib memenuhi Persyaratan Dasar Perizinan Berusaha meliputi Kesesuaian Kegiatan Pemanfaatan Ruang (KKPR/PKKPR), Persetujuan Lingkungan, serta Persetujuan Bangunan Gedung (PBG) dan Sertifikat Laik Fungsi (SLF). Perizinan Berusaha Berbasis Risiko dibagi menjadi Risiko Rendah (NIB), Risiko Menengah Rendah (NIB + Sertifikat Standar pernyataan mandiri), Risiko Menengah Tinggi (NIB + Sertifikat Standar terverifikasi), dan Risiko Tinggi (NIB + Izin).",
    url_resmi: "https://peraturan.bpk.go.id/Details/161835/pp-no-5-tahun-2021",
    kata_kunci: [
      "oss",
      "nib",
      "sertifikat standar",
      "pkkpr",
      "pbg",
      "slf",
      "kbli",
      "perizinan",
      "pp 5 2021",
    ],
  },

  // UU No. 27 Tahun 2022 (UU PDP) tentang Pelindungan Data Pribadi
  {
    source_id: "SRC-PP33-2026-PDP",
    regulasi: "UU No. 27 Tahun 2022 (UU PDP) tentang Pelindungan Data Pribadi",
    pasal: "Ketentuan Pelaksana UU No. 27 Tahun 2022",
    judul:
      "Aturan Pelaksana Pelindungan Data Pribadi & Tenggat Kepatuhan Penuh 16 Januari 2027",
    kategori: "Pelindungan Data Pribadi",
    status_berlaku: "Berlaku",
    keterangan_status:
      "Aturan pelaksana UU No. 27 Tahun 2022; kepatuhan penuh wajib mulai 16 Januari 2027",
    teks_substansi:
      "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi mengatur pelaksanaan teknis kewajiban Pengendali dan Prosesor Data Pribadi berdasarkan UU No. 27 Tahun 2022, termasuk standar tata kelola keamanan pemrosesan data, anonimisasi/pseudonimisasi pra-pemrosesan pihak ketiga, penilaian dampak pelindungan data (DPIA), tata cara pemberitahuan kegagalan pelindungan data 3x24 jam, serta kewajiban kepatuhan penuh mulai 16 Januari 2027.",
    url_resmi: "https://peraturan.bpk.go.id",
    kata_kunci: [
      "pp 33 2026",
      "pelindungan data pribadi",
      "anonimisasi",
      "pii",
      "16 januari 2027",
      "dpia",
      "uu pdp",
    ],
  },

  // SE Menkominfo No. 9 Tahun 2023 tentang Etika Kecerdasan Artifisial
  {
    source_id: "SRC-SE-KOMINFO-9-2023",
    regulasi:
      "Surat Edaran Menkominfo No. 9 Tahun 2023 tentang Etika Kecerdasan Artifisial",
    pasal: "Pedoman Etika Penyelenggaraan & Pemanfaatan AI",
    judul:
      "Prinsip Etika AI, Tinjauan Manusia (Human-in-the-Loop) & Akuntabilitas",
    kategori: "Tata Kelola AI & Kepatuhan",
    status_berlaku: "Berlaku",
    keterangan_status:
      "Berlaku sebagai pedoman etika (soft law / tidak mengikat secara sanksi pidana langsung)",
    teks_substansi:
      "Surat Edaran Menkominfo No. 9 Tahun 2023 menetapkan nilai dan prinsip etika pemanfaatan kecerdasan artifisial di Indonesia, meliputi inklusivitas, kemanusiaan, keamanan, aksesibilitas, transparansi, kredibilitas dan akuntabilitas, pelindungan data pribadi, pembangunan berkelanjutan, serta pengawasan manusia (human oversight) atas setiap keputusan berdampak hukum.",
    url_resmi: "https://jdih.komdigi.go.id",
    kata_kunci: [
      "etika ai",
      "kecerdasan artifisial",
      "human in the loop",
      "se menkominfo 9 2023",
      "transparansi",
      "akuntabilitas",
    ],
  },

  // UU No. 2 Tahun 2014 tentang Perubahan atas UU No. 30 Tahun 2004 (UUJN)
  {
    source_id: "SRC-UUJN-2-2014",
    regulasi:
      "UU No. 2 Tahun 2014 tentang Perubahan atas UU No. 30 Tahun 2004 tentang Jabatan Notaris (UUJN)",
    pasal: "Pasal 15, 16, 36, 38, 58 & 61",
    judul:
      "Kewenangan, Kewajiban, Honorarium, Bentuk Akta & Repertorium Notaris",
    kategori: "Notaris & PPAT",
    status_berlaku: "Berlaku",
    keterangan_status:
      "Berlaku sebagai hukum positif Jabatan Notaris (periksa pembaruan peraturan pelaksana Kemenkum/MPD di JDIH resmi)",
    teks_substansi:
      "Mengatur kewenangan Notaris membuat akta autentik, pengesahan tanda tangan (legalisasi), pembukuan surat di bawah tangan (waarmerking), kewajiban pembacaan akta dan pelaporan daftar wasiat paling lambat tanggal 5 (Pasal 16), batas atas honorarium berdasarkan nilai ekonomis (Pasal 36), bentuk dan susunan akta meliputi awal/komparisi, badan, dan akhir akta (Pasal 38), serta pencatatan repertorium dan pengiriman laporan bulanan ke MPD paling lambat tanggal 15 (Pasal 58 & 61).",
    url_resmi: "https://peraturan.bpk.go.id/Details/38577/uu-no-2-tahun-2014",
    kata_kunci: [
      "notaris",
      "uujn",
      "uu 2 2014",
      "komparisi",
      "repertorium",
      "legalisasi",
      "waarmerking",
      "wasiat",
      "mpd",
      "honorarium notaris",
    ],
  },

  // PP No. 24 Tahun 2016 tentang Perubahan atas PP No. 37 Tahun 1998 (PPAT)
  {
    source_id: "SRC-PP24-2016-PPAT",
    regulasi:
      "PP No. 24 Tahun 2016 tentang Perubahan atas PP No. 37 Tahun 1998 tentang Peraturan Jabatan PPAT",
    pasal: "Ketentuan Tugas, Daerah Kerja, Daftar Akta & Pelaporan PPAT",
    judul:
      "Kewenangan Pejabat Pembuat Akta Tanah (PPAT) & Pelaporan Kantor Pertanahan",
    kategori: "Notaris & PPAT",
    status_berlaku: "Berlaku",
    keterangan_status:
      "Berlaku (periksa keselarasan dengan peraturan Menteri ATR/BPN terbaru di JDIH resmi)",
    teks_substansi:
      "Mengatur tugas pokok PPAT dalam melaksanakan sebagian kegiatan pendaftaran tanah melalui pembuatan akta peralihan dan pembebanan hak atas tanah (AJB, Tukar Menukar, Hibah, Inbreng, APHB, APHT, SKMHT), batas honorarium PPAT paling tinggi 1% dari harga transaksi, kewajiban pembuatan buku daftar akta PPAT, serta kewajiban penyampaian laporan bulanan kepada Kepala Kantor Pertanahan paling lambat tanggal 10 bulan berikutnya.",
    url_resmi: "https://peraturan.bpk.go.id/Details/5754/pp-no-24-tahun-2016",
    kata_kunci: [
      "ppat",
      "pp 24 2016",
      "ajb",
      "hibah",
      "aphb",
      "inbreng",
      "bpn",
      "laporan ppat",
      "balik nama",
    ],
  },

  // UU No. 4 Tahun 1996 tentang Hak Tanggungan atas Tanah Beserta Benda-Benda yang Berkaitan dengan Tanah (UUHT)
  {
    source_id: "SRC-UUHT-4-1996",
    regulasi:
      "UU No. 4 Tahun 1996 tentang Hak Tanggungan (UUHT)",
    pasal: "Pasal 10, 11, 13 & 15",
    judul:
      "Pemberian Hak Tanggungan (APHT), Pendaftaran 7 Hari Kerja & Batas Waktu SKMHT",
    kategori: "Notaris & PPAT",
    status_berlaku: "Berlaku",
    keterangan_status:
      "Berlaku (pelaksanaan pendaftaran Hak Tanggungan Elektronik / HT-el mengikuti Permen ATR/BPN terbaru di JDIH)",
    teks_substansi:
      "Mengatur pemberian Hak Tanggungan melalui Akta Pemberian Hak Tanggungan (APHT) oleh PPAT (Pasal 10–11), kewajiban PPAT mengirimkan APHT dan warkah terkait ke Kantor Pertanahan selambat-lambatnya 7 hari kerja setelah penandatanganan (Pasal 13 ayat 2), serta batas waktu tindak lanjut SKMHT menjadi APHT paling lama 1 bulan untuk hak atas tanah terdaftar dan 3 bulan untuk hak atas tanah yang belum terdaftar (Pasal 15 ayat 3–4).",
    url_resmi: "https://peraturan.bpk.go.id/Details/46088/uu-no-4-tahun-1996",
    kata_kunci: [
      "hak tanggungan",
      "uuht",
      "apht",
      "skmht",
      "ht-el",
      "7 hari kerja",
      "jaminan tanah",
    ],
  },

  // UU No. 42 Tahun 1999 tentang Jaminan Fidusia
  {
    source_id: "SRC-UUFIDUSIA-42-1999",
    regulasi: "UU No. 42 Tahun 1999 tentang Jaminan Fidusia",
    pasal: "Pasal 5, 11, 14 & 29",
    judul:
      "Akta Notaris Jaminan Fidusia, Pendaftaran AHU & Eksekusi (jo. Putusan MK)",
    kategori: "Notaris & PPAT",
    status_berlaku: "Berlaku Sebagian / Diubah",
    keterangan_status:
      "Berlaku dengan memperhatikan Putusan Mahkamah Konstitusi No. 18/PUU-XVII/2019 terkait mekanisme eksekusi cidera janji (periksa JDIH resmi)",
    teks_substansi:
      "Pembebanan benda dengan Jaminan Fidusia wajib dibuat dengan akta Notaris dalam bahasa Indonesia dan merupakan akta Jaminan Fidusia (Pasal 5), wajib didaftarkan pada Kantor Pendaftaran Fidusia (AHU Online) untuk memperoleh Sertifikat Jaminan Fidusia (Pasal 11 & 14), serta ketentuan eksekusi titel eksekutorial yang dalam praktiknya wajib memperhatikan Putusan MK terkait kesepakatan cidera janji atau penyerahan sukarela.",
    url_resmi: "https://peraturan.bpk.go.id/Details/45354/uu-no-42-tahun-1999",
    kata_kunci: [
      "fidusia",
      "jaminan fidusia",
      "uu 42 1999",
      "ahu fidusia",
      "eksekusi fidusia",
      "benda bergerak",
    ],
  },

  // KUHPerdata Pasal 1313 & Pasal 1234 (Definisi Perjanjian & Objek Prestasi)
  {
    source_id: "SRC-KUHPER-1313-1234",
    regulasi: "Kitab Undang-Undang Hukum Perdata (KUHPerdata / Burgerlijk Wetboek)",
    pasal: "Pasal 1313 & Pasal 1234",
    judul: "Definisi Perjanjian & Bentuk Prestasi (Memberikan, Berbuat, Tidak Berbuat)",
    kategori: "Hukum Perjanjian & Perikatan",
    status_berlaku: "Berlaku",
    keterangan_status:
      "Berlaku sebagai dasar hukum perikatan dan perjanjian perdata di Indonesia",
    teks_substansi:
      "Perjanjian adalah suatu perbuatan dengan mana satu orang atau lebih mengikatkan dirinya terhadap satu orang lain atau lebih (Pasal 1313 KUHPerdata). Setiap perikatan ditujukan untuk memberikan sesuatu, untuk berbuat sesuatu, atau untuk tidak berbuat sesuatu (Pasal 1234 KUHPerdata).",
    url_resmi: "https://jdih.mahkamahagung.go.id",
    kata_kunci: [
      "pasal 1313",
      "pasal 1234",
      "prestasi",
      "definisi perjanjian",
      "perikatan",
      "kontrak",
      "somasi",
    ],
  },

  // UU No. 5 Tahun 1960 tentang Peraturan Dasar Pokok-Pokok Agraria (UUPA)
  {
    source_id: "SRC-UUPA-5-1960",
    regulasi:
      "UU No. 5 Tahun 1960 tentang Peraturan Dasar Pokok-Pokok Agraria (UUPA)",
    pasal: "Pasal 16, 19, 20–43",
    judul: "Jenis Hak Atas Tanah (SHM, SHGB, SHGU, Hak Pakai) & Pendaftaran Tanah",
    kategori: "Pertanahan & Notaris/PPAT",
    status_berlaku: "Berlaku",
    keterangan_status:
      "Berlaku sebagai hukum agraria nasional (peraturan pendaftaran tanah dilaksanakan melalui PP No. 24/1997 jo. PP No. 18/2021 — periksa JDIH resmi)",
    teks_substansi:
      "Menetapkan jenis-jenis hak atas tanah meliputi Hak Milik (HM), Hak Guna Usaha (HGU), Hak Guna Bangunan (HGB), Hak Pakai, Hak Sewa, dan hak lainnya (Pasal 16), serta mewajibkan pendaftaran tanah di seluruh wilayah Republik Indonesia untuk menjamin kepastian hukum (Pasal 19).",
    url_resmi: "https://peraturan.bpk.go.id/Details/51310/uu-no-5-tahun-1960",
    kata_kunci: [
      "uupa",
      "uu 5 1960",
      "agraria",
      "hak milik",
      "shm",
      "hgb",
      "hgu",
      "tanah",
      "ppat",
      "ajb",
    ],
  },

  // UU No. 10 Tahun 2020 tentang Bea Meterai
  {
    source_id: "SRC-UUBM-10-2020",
    regulasi: "UU No. 10 Tahun 2020 tentang Bea Meterai",
    pasal: "Pasal 3 & Pasal 5",
    judul: "Objek Bea Meterai & Tarif Tunggal Meterai Rp10.000",
    kategori: "Perpajakan & Administrasi Dokumen",
    status_berlaku: "Berlaku",
    keterangan_status: "Berlaku sejak 1 Januari 2021",
    teks_substansi:
      "Bea Meterai dikenakan dengan tarif tetap sebesar Rp10.000 atas dokumen yang dibuat sebagai alat untuk menerangkan suatu kejadian bersifat perdata (termasuk surat perjanjian, surat kuasa, akta notaris, akta PPAT, dan surat berharga) serta dokumen yang digunakan sebagai alat bukti di pengadilan.",
    url_resmi: "https://peraturan.bpk.go.id/Details/150040/uu-no-10-tahun-2020",
    kata_kunci: [
      "bea meterai",
      "meterai",
      "uu 10 2020",
      "10000",
      "perjanjian",
      "surat kuasa",
      "akta",
    ],
  },

  // UU No. 37 Tahun 2004 tentang Kepailitan dan PKPU
  {
    source_id: "SRC-UUKPKPU-37-2004",
    regulasi:
      "UU No. 37 Tahun 2004 tentang Kepailitan dan Penundaan Kewajiban Pembayaran Utang (PKPU)",
    pasal: "Pasal 2, 15, 70, 113–116, 185, 222, 225, 228 & 281",
    judul:
      "Syarat Kepailitan/PKPU, Batas 45/270 Hari, Verifikasi Piutang, Voting & Pemberesan Boedel",
    kategori: "Kepailitan & PKPU",
    status_berlaku: "Berlaku",
    keterangan_status:
      "Berlaku (memperhatikan putusan MK dan SEMA terkait praktik Pengadilan Niaga — periksa JDIH resmi)",
    teks_substansi:
      "Mengatur syarat kepailitan dan PKPU (minimal dua kreditor dan satu utang jatuh tempo & dapat ditagih — Pasal 2 & 222), pengangkatan Kurator/Pengurus independen (Pasal 15 & 70), batas PKPU Sementara 45 hari dan PKPU Tetap maksimal kumulatif 270 hari (Pasal 225 & 228), pencocokan piutang (Pasal 113–116), kuorum persetujuan rencana perdamaian (Pasal 281), serta pemberesan harta pailit dan penjualan di muka umum/di bawah tangan atas izin Hakim Pengawas (Pasal 185).",
    url_resmi: "https://peraturan.bpk.go.id/Details/40784/uu-no-37-tahun-2004",
    kata_kunci: [
      "kepailitan",
      "pkpu",
      "kurator",
      "pengurus",
      "uu 37 2004",
      "boedel",
      "homologasi",
      "pencocokan piutang",
      "lelang",
      "hakim pengawas",
    ],
  },
];

function resolveDefaultValidity(entry: RawStatuteEntry): {
  status_berlaku: StatuteValidityStatus;
  keterangan_status: string;
} {
  if (entry.status_berlaku && entry.keterangan_status) {
    return {
      status_berlaku: entry.status_berlaku,
      keterangan_status: entry.keterangan_status,
    };
  }
  const id = entry.source_id;
  if (id.startsWith("SRC-UUPT-")) {
    return {
      status_berlaku: "Berlaku Sebagian / Diubah",
      keterangan_status:
        "Masih berlaku (diubah sebagian oleh UU No. 6 Tahun 2023 tentang Cipta Kerja)",
    };
  }
  if (id.startsWith("SRC-UUCK-")) {
    return {
      status_berlaku: "Berlaku Sebagian / Diubah",
      keterangan_status:
        "Berlaku berdasarkan UU No. 6 Tahun 2023 & PP No. 35 Tahun 2021 (memperhatikan Putusan MK No. 168/PUU-XXI/2023)",
    };
  }
  if (id.startsWith("SRC-UUITE-")) {
    return {
      status_berlaku: "Berlaku Sebagian / Diubah",
      keterangan_status:
        "Masih berlaku sebagaimana telah diubah terakhir dengan UU No. 1 Tahun 2024",
    };
  }
  if (id.startsWith("SRC-UUPDP-")) {
    return {
      status_berlaku: "Berlaku",
      keterangan_status:
        "Berlaku; aturan pelaksana UU No. 27 Tahun 2022 (UU PDP) berlaku penuh mulai 16 Januari 2027",
    };
  }
  if (id.startsWith("SRC-UU12-")) {
    return {
      status_berlaku: "Berlaku Sebagian / Diubah",
      keterangan_status:
        "Masih berlaku sebagaimana diubah dengan UU No. 13 Tahun 2022",
    };
  }
  if (id.startsWith("SRC-UUPTUN-")) {
    return {
      status_berlaku: "Berlaku Sebagian / Diubah",
      keterangan_status:
        "Masih berlaku sebagaimana diubah dengan UU No. 51 Tahun 2009 jo. UU No. 30 Tahun 2014",
    };
  }
  return {
    status_berlaku: "Berlaku",
    keterangan_status: "Masih berlaku sebagai hukum positif Republik Indonesia",
  };
}

export const VERIFIED_STATUTE_CORPUS: StatuteCorpusEntry[] =
  RAW_STATUTE_CORPUS.map((entry) => ({
    ...entry,
    ...resolveDefaultValidity(entry),
  }));
