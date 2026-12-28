import type {
  CaseBundlePreset,
  CatalogDocumentItem,
  InstitutionModuleDef,
} from "@/types/legal";

export const KURATOR_MODULES: InstitutionModuleDef[] = [
  {
    id: "kur-permohonan",
    institution: "kurator_pkpu",
    category: "Permohonan & Pengangkatan",
    label: "Permohonan & Pengangkatan",
    description:
      "Surat kesediaan & independensi, surat tugas tim, rencana kerja awal, konsep pengumuman 2 koran & Berita Negara RI, serta pencatatan putusan.",
  },
  {
    id: "kur-verifikasi",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    label: "Pencocokan Piutang & Rapat",
    description:
      "Undangan rapat kreditur, formulir pengajuan tagihan, Daftar Piutang Sementara/Tetap (DPT), risalah pencocokan, dan laporan Hakim Pengawas.",
  },
  {
    id: "kur-pkpu",
    institution: "kurator_pkpu",
    category: "Proses PKPU & Proposal Perdamaian",
    label: "PKPU & Perdamaian",
    description:
      "Agenda pembahasan perdamaian, permohonan perpanjangan PKPU (maks. 270 hari), proposal homologasi, berita acara voting, dan laporan Pengurus.",
  },
  {
    id: "kur-pemberesan",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    label: "Pemberesan & Lelang",
    description:
      "Berita acara inventarisasi & penyegelan, daftar boedel, appraisal KJPP, pengumuman & berita acara lelang (termasuk lelang gagal), daftar pembagian, dan LPJ Kurator.",
  },
  {
    id: "kur-register",
    institution: "kurator_pkpu",
    category: "Register, Formulir & Laporan Periodik",
    label: "Register, Kalkulator & Panduan",
    description:
      "Akses langsung 10 Register Perkara, Kalkulator Tenggat UU No. 37/2004, Daftar 18 Formulir Siap Isi, Dasbor Rekap, dan 8 Modul Panduan Staf.",
  },
];

export const KURATOR_DOCUMENTS: CatalogDocumentItem[] = [
  // 1. Permohonan & Pengangkatan
  {
    id: "kur-kesediaan-independensi",
    institution: "kurator_pkpu",
    category: "Permohonan & Pengangkatan",
    name: "Surat Kesediaan & Pernyataan Independensi Kurator/Pengurus",
    shortDesc:
      "Pernyataan resmi kesediaan diangkat serta pernyataan tidak memiliki benturan kepentingan sesuai UU No. 37/2004.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul, Identitas Kurator/Pengurus & Nomor Bukti Pendaftaran Kemenkum, Pernyataan Kesediaan, Pernyataan Independensi & Bebas Benturan Kepentingan, Pernyataan Batas Penanganan Perkara Aktif, Tempat/Tanggal, Tanda Tangan bermeterai.",
  },
  {
    id: "kur-surat-tugas-tim",
    institution: "kurator_pkpu",
    category: "Permohonan & Pengangkatan",
    name: "Surat Tugas Tim Kurator / Pengurus",
    shortDesc:
      "Penugasan internal anggota tim, associate, dan staf administrasi dalam pengurusan PKPU atau pemberesan pailit.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop Kantor Kurator/Pengurus, Nomor Surat Tugas, Dasar Putusan Pengadilan Niaga, Daftar Nama & Peran Tim, Ruang Lingkup Tugas & Masa Berlaku, Tanda Tangan.",
  },
  {
    id: "kur-rencana-kerja",
    institution: "kurator_pkpu",
    category: "Permohonan & Pengangkatan",
    name: "Rencana Kerja Awal & Anggaran Biaya",
    shortDesc:
      "Roadmap pengurusan/pemberesan awal beserta estimasi pos biaya pengumuman, operasional, dan appraisal.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul, Identitas Perkara & Debitor, Tahapan Kerja & Target Jadwal (UU 37/2004), Tabel Estimasi Anggaran Biaya Pengurusan/Pemberesan, Penanggung Jawab, Persetujuan.",
  },
  {
    id: "kur-konsep-pengumuman",
    institution: "kurator_pkpu",
    category: "Permohonan & Pengangkatan",
    name: "Konsep Pengumuman Putusan (2 Surat Kabar & Berita Negara RI)",
    shortDesc:
      "Naskah pengumuman resmi putusan PKPU/Pailit, jadwal rapat kreditur pertama, dan batas akhir pengajuan tagihan.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul PENGUMUMAN PUTUSAN PKPU/PAILIT, Nomor & Tanggal Putusan Pengadilan Niaga, Identitas Debitor, Susunan Hakim Pengawas & Tim Kurator/Pengurus, Jadwal Rapat Kreditur Pertama, Batas Akhir Pengajuan Tagihan, Rapat Pencocokan Piutang, Alamat Sekretariat.",
  },
  {
    id: "kur-pemberitahuan-pihak",
    institution: "kurator_pkpu",
    category: "Permohonan & Pengangkatan",
    name: "Pemberitahuan ke Debitor, Pengadilan, Kreditur & Instansi Terkait",
    shortDesc:
      "Surat pemberitahuan resmi putusan kepada Debitor, perbankan, BPN, Kantor Pajak, dan instansi terkait.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Kop, Nomor, Lampiran, Perihal, Tujuan (Debitor/Kreditur/Bank/BPN/KPP), Uraian Amar Putusan, Permohonan Pemblokiran/Kooperatifan Data, Kontak Sekretariat, Tanda Tangan.",
  },
  {
    id: "kur-putusan-pkpu-pailit",
    institution: "kurator_pkpu",
    category: "Permohonan & Pengangkatan",
    name: "Petikan / Salinan Putusan PKPU atau Pailit",
    shortDesc:
      "Dokumen resmi Pengadilan Niaga. Unggah untuk pencatatan kelengkapan dan pemeriksaan amar serta tanggal kritis.",
    mode: "manage_and_check_only",
    formSchemaType: "litigation",
    structureGuide: "Dokumen resmi Pengadilan Niaga (Kelola & Periksa).",
  },
  {
    id: "kur-bukti-pengumuman",
    institution: "kurator_pkpu",
    category: "Permohonan & Pengangkatan",
    name: "Bukti Pengumuman Koran & Berita Negara RI",
    shortDesc:
      "Bukti terbit 2 surat kabar harian dan Berita Negara RI sesuai ketentuan UU No. 37/2004.",
    mode: "manage_and_check_only",
    formSchemaType: "advocacy_admin",
    structureGuide: "Dokumen bukti publikasi resmi (Kelola & Periksa).",
  },

  // 2. Pencocokan Piutang & Rapat Kreditur
  {
    id: "kur-undangan-rapat",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Undangan Rapat Kreditur Pertama",
    shortDesc:
      "Undangan resmi bagi kreditur dan debitor menghadiri rapat kreditur pertama di Pengadilan Niaga.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Kop, Nomor, Perihal Undangan Rapat Kreditur Pertama, Dasar Putusan & Penetapan Hakim Pengawas, Hari/Tanggal/Jam/Ruang Sidang, Agenda Rapat, Persyaratan Kuasa/Kehadiran, Tanda Tangan.",
  },
  {
    id: "kur-form-tagihan",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Daftar Isian / Formulir Pengajuan Tagihan Kreditur",
    shortDesc:
      "Formulir standar pengajuan tagihan pokok, bunga, denda, sifat piutang (Separatis/Preferen/Konkuren), dan daftar bukti.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Judul Formulir, Identitas Kreditur & Kuasa, Rincian Nilai Tagihan (Pokok, Bunga, Denda), Klasifikasi Sifat Piutang & Jaminan Kebendaan, Daftar Lampiran Bukti, Pernyataan Kebenaran & Tanda Tangan.",
  },
  {
    id: "kur-ba-batas-tagihan",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Berita Acara Batas Akhir Pengajuan Tagihan",
    shortDesc:
      "Berita acara penutupan penerimaan berkas tagihan kreditur tepat pada batas waktu penetapan Hakim Pengawas.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul Berita Acara, Tanggal & Jam Penutupan, Rekapitulasi Jumlah Kreditur & Total Tagihan Masuk, Catatan Tagihan Terlambat (bila ada), Tanda Tangan Tim Kurator/Pengurus.",
  },
  {
    id: "kur-dps",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Daftar Piutang Sementara (Diakui / Dibantah)",
    shortDesc:
      "Daftar pencocokan awal memuat rincian tagihan yang diakui, dibantah sementara, dan alasan verifikasi.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul, Identitas Perkara, Tabel Daftar Piutang (No, Nama Kreditur, Sifat Piutang, Nilai Diajukan, Nilai Diakui, Nilai Dibantah, Catatan/Alasan), Ringkasan Total, Tanda Tangan.",
  },
  {
    id: "kur-dpt",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Daftar Piutang Tetap (DPT)",
    shortDesc:
      "Daftar final hasil rapat pencocokan piutang yang disahkan bersama Hakim Pengawas sebagai dasar hak suara & pembagian.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul Daftar Piutang Tetap (DPT), Dasar Rapat Pencocokan Piutang, Tabel Final Piutang Separatis/Preferen/Konkuren, Rekapitulasi Hak Suara, Blok Pengesahan Tim & Hakim Pengawas.",
  },
  {
    id: "kur-risalah-pencocokan",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Risalah & Notulen Rapat Pencocokan Piutang",
    shortDesc:
      "Catatan lengkap jalannya rapat verifikasi piutang, keberatan/bantahan kreditur, serta arahan Hakim Pengawas.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul Risalah, Waktu & Tempat, Daftar Hadir (Hakim Pengawas, Debitor, Tim, Kreditur), Jalannya Pencocokan & Daftar Bantahan, Keputusan/Arahan Hakim Pengawas, Penutup.",
  },
  {
    id: "kur-laporan-hp",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Laporan Hakim Pengawas",
    shortDesc:
      "Laporan perkembangan pengurusan/verifikasi berkala kepada Hakim Pengawas Pengadilan Niaga.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Kop, Tujuan Yth. Hakim Pengawas, Perihal, Ringkasan Perkembangan Perkara, Status Verifikasi Piutang & Aset, Kendala & Permohonan Penetapan, Penutup.",
  },
  {
    id: "kur-kuasa-rapat",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Surat Kuasa Menghadiri Rapat Kreditur",
    shortDesc:
      "Template surat kuasa khusus bagi kreditur atau debitor untuk menghadiri rapat dan menggunakan hak suara.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul Surat Kuasa Khusus, Identitas Pemberi & Penerima Kuasa, Nomor Perkara PKPU/Pailit, Ruang Lingkup Kewenangan (Mengajukan Tagihan, Mencocokkan, Voting Perdamaian), Tempat/Tanggal, Meterai & Tanda Tangan.",
  },
  {
    id: "kur-bukti-tagihan-kreditur",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Bukti Tagihan & Pendukung dari Kreditur",
    shortDesc:
      "Perjanjian kredit, invoice, bilyet, atau akta jaminan dari kreditur untuk diverifikasi keabsahannya.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide: "Berkas bukti tagihan pihak ketiga (Kelola & Periksa).",
  },
  {
    id: "kur-penetapan-hp",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur",
    name: "Surat Tugas / Penetapan Hakim Pengawas",
    shortDesc:
      "Penetapan jadwal rapat dan instruksi resmi Hakim Pengawas Pengadilan Niaga.",
    mode: "manage_and_check_only",
    formSchemaType: "litigation",
    structureGuide: "Dokumen resmi Pengadilan Niaga (Kelola & Periksa).",
  },

  // 3. Proses PKPU & Proposal Perdamaian
  {
    id: "kur-risalah-perdamaian",
    institution: "kurator_pkpu",
    category: "Proses PKPU & Proposal Perdamaian",
    name: "Agenda & Risalah Pembahasan Rencana Perdamaian",
    shortDesc:
      "Dokumentasi rapat pembahasan skema restrukturisasi utang antara Debitor dan para Kreditur.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul, Waktu/Tempat, Pihak Hadir, Pokok Paparan Proposal Debitor, Tanggapan Kreditur Separatis & Konkuren, Catatan Perbaikan Proposal, Penutup.",
  },
  {
    id: "kur-perpanjangan-pkpu",
    institution: "kurator_pkpu",
    category: "Proses PKPU & Proposal Perdamaian",
    name: "Surat Permohonan Perpanjangan PKPU",
    shortDesc:
      "Permohonan perpanjangan PKPU Tetap dengan verifikasi batas kumulatif maksimal 270 hari kalender (UU No. 37/2004).",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul, Tujuan Yth. Majelis Hakim / Hakim Pengawas, Riwayat Jangka Waktu PKPU (cek total <= 270 hari), Alasan Objektif Perpanjangan & Progres Proposal, Hasil Voting Perpanjangan, Permohonan, Tanda Tangan.",
  },
  {
    id: "kur-proposal-perdamaian",
    institution: "kurator_pkpu",
    category: "Proses PKPU & Proposal Perdamaian",
    name: "Proposal / Rencana Perdamaian (Homologasi)",
    shortDesc:
      "Naskah rencana perdamaian dan restrukturisasi pembayaran kreditur separatis, preferen, dan konkuren.",
    mode: "draft_and_check",
    formSchemaType: "contract",
    structureGuide:
      "Judul Rencana Perdamaian, Profil & Kondisi Usaha Debitor, Klasifikasi Utang Berdasarkan DPT, Skema Restrukturisasi (Tenor, Grace Period, Haircut/Bunga), Jadwal Pembayaran (Tabel), Klausul Cidera Janji & Pengawasan, Penutup.",
  },
  {
    id: "kur-ba-voting",
    institution: "kurator_pkpu",
    category: "Proses PKPU & Proposal Perdamaian",
    name: "Berita Acara Pemungutan Suara (Voting) Kreditur Separatis & Konkuren",
    shortDesc:
      "Berita acara penghitungan kuorum kehadiran dan persetujuan (>1/2 jumlah kreditur & >=2/3 nilai tagihan) sesuai Pasal 281 UU 37/2004.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul Berita Acara Voting, Dasar Hukum (Pasal 281 UU 37/2004), Tabel Rekapitulasi Suara Kreditur Separatis & Konkuren (Setuju vs Menolak — Jumlah Kepala & Nilai Piutang), Kesimpulan Memenuhi/Tidak Memenuhi Kuorum, Tanda Tangan.",
  },
  {
    id: "kur-laporan-pengurus-pkpu",
    institution: "kurator_pkpu",
    category: "Proses PKPU & Proposal Perdamaian",
    name: "Laporan Pengurus atas Pelaksanaan PKPU",
    shortDesc:
      "Laporan pertanggungjawaban Pengurus selama masa PKPU hingga tahapan homologasi.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul Laporan, Identitas Perkara, Kronologi Pengurusan & Rapat, Ringkasan DPT, Hasil Voting Perdamaian, Laporan Biaya & Imbalan Jasa, Rekomendasi ke Majelis Hakim.",
  },
  {
    id: "kur-laporan-pkpu-gagal",
    institution: "kurator_pkpu",
    category: "Proses PKPU & Proposal Perdamaian",
    name: "Laporan Pengurus jika Perdamaian Ditolak / Gagal",
    shortDesc:
      "Laporan resmi kepada Hakim Pengawas & Majelis Hakim ketika rencana perdamaian ditolak atau jangka waktu 270 hari berakhir.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul, Dasar Hukum UU 37/2004, Kronologi Voting/Kegagalan Perdamaian, Status Harta & Kewajiban Debitor, Rekomendasi Pernyataan Pailit & Pengangkatan Kurator, Penutup.",
  },
  {
    id: "kur-putusan-homologasi",
    institution: "kurator_pkpu",
    category: "Proses PKPU & Proposal Perdamaian",
    name: "Putusan Homologasi / Putusan Pailit Akibat PKPU Gagal",
    shortDesc:
      "Salinan putusan resmi Pengadilan Niaga atas pengesahan perdamaian atau pernyataan pailit.",
    mode: "manage_and_check_only",
    formSchemaType: "litigation",
    structureGuide: "Dokumen resmi Pengadilan Niaga (Kelola & Periksa).",
  },

  // 4. Pemberesan Harta Pailit & Lelang
  {
    id: "kur-ba-inventarisasi",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Berita Acara Inventarisasi & Penyegelan Harta Pailit",
    shortDesc:
      "Dokumentasi resmi pencatatan lapangan dan penyegelan aset bergerak maupun tidak bergerak milik boedel pailit.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul Berita Acara, Hari/Tanggal/Lokasi, Pihak Hadir (Kurator, Hakim Pengawas/Saksi, Debitor), Daftar Aset Diinventarisasi & Disegel (Tabel), Kondisi Fisik & Dokumentasi, Tanda Tangan.",
  },
  {
    id: "kur-daftar-boedel",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Daftar Harta Pailit (Boedel)",
    shortDesc:
      "Inventaris terstruktur seluruh aset, piutang, dan status hak jaminan kebendaan dalam boedel pailit.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul Daftar Harta Pailit, Tabel Aset Tidak Bergerak, Tabel Aset Bergerak & Piutang, Status Hak Tanggungan/Fidusia, Estimasi Nilai, Catatan Hukum, Pengesahan.",
  },
  {
    id: "kur-permintaan-appraisal",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Surat Permintaan Penilaian / Appraisal Aset",
    shortDesc:
      "Permohonan resmi penilaian nilai pasar dan nilai likuidasi aset boedel kepada KJPP independen.",
    mode: "draft_and_check",
    formSchemaType: "advocacy_admin",
    structureGuide:
      "Kop, Nomor, Tujuan KJPP, Dasar Putusan Pailit, Daftar Objek Aset & Dokumen Pendukung, Tujuan Penilaian (Nilai Pasar & Likuidasi untuk Lelang), Tenggat Laporan, Tanda Tangan.",
  },
  {
    id: "kur-rencana-pemberesan",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Rencana Pemberesan & Strategi Likuidasi",
    shortDesc:
      "Strategi penjualan publik melalui KPKNL maupun penjualan di bawah tangan dengan izin Hakim Pengawas.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul, Profil Boedel & DPT, Strategi Penjualan (Lelang KPKNL vs Di Bawah Tangan), Jadwal & Target Nilai Limit, Mitigasi Risiko Lelang Gagal, Rencana Pembagian.",
  },
  {
    id: "kur-pengumuman-lelang",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Pengumuman Lelang Harta Pailit",
    shortDesc:
      "Konsep pengumuman lelang eksekusi harta pailit memuat rincian objek, nilai limit, uang jaminan, dan jadwal KPKNL.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul PENGUMUMAN LELANG HARTA PAILIT, Dasar Putusan & Penetapan, Rincian Objek Aset (SHM/Luas/Lokasi), Nilai Limit & Uang Jaminan, Jadwal & Tata Cara Penawaran, Kontak Kurator.",
  },
  {
    id: "kur-ba-lelang",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Berita Acara Lelang (Berhasil / Lelang Gagal)",
    shortDesc:
      "Catatan pelaksanaan lelang KPKNL termasuk evaluasi khusus dan rencana tindak lanjut apabila terjadi Lelang Gagal (TAP).",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul Berita Acara Pelaksanaan Lelang, Identitas Objek & Nilai Limit, Hasil Pelaksanaan (Terjual / Lelang Gagal Tidak Ada Peminat), Evaluasi Penyebab & Usulan Penurunan Limit / Penjualan Di Bawah Tangan (izin Hakim Pengawas), Tanda Tangan.",
  },
  {
    id: "kur-daftar-pembagian",
    institution: "kurator_pkpu",
    category: "Pencocokan Piutang & Rapat Kreditur" === "Pencocokan Piutang & Rapat Kreditur" ? "Pemberesan Harta Pailit & Lelang" : "Pemberesan Harta Pailit & Lelang",
    name: "Daftar Pembagian Pertama / Lanjutan / Akhir",
    shortDesc:
      "Rincian distribusi hasil likuidasi boedel sesuai urutan preferensi, biaya kepailitan, dan proporsi pari passu pro rata parte.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul Daftar Pembagian, Rekap Penerimaan Boedel & Biaya Pemberesan, Tabel Distribusi Kreditur (Preferen/Separatis/Konkuren, Persentase, Nominal), Masa Keberatan, Pengesahan Hakim Pengawas.",
  },
  {
    id: "kur-lpj-kurator",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Laporan Pertanggungjawaban Kurator",
    shortDesc:
      "Laporan pertanggungjawaban menyeluruh pengurusan dan pemberesan harta pailit menjelang penutupan perkara.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul LPJ Kurator, Identitas Perkara, Kronologi Pemberesan & Lelang, Ringkasan Penerimaan & Pengeluaran Kas Boedel, Bukti Pelaksanaan Pembagian, Permohonan Penutupan Kepailitan.",
  },
  {
    id: "kur-pengumuman-berakhir",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Pengumuman Berakhirnya Kepailitan",
    shortDesc:
      "Naskah pengumuman resmi berakhirnya kepailitan pada surat kabar dan Berita Negara RI pasca pembagian akhir.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Judul PENGUMUMAN BERAKHIRNYA KEPAILITAN, Dasar Daftar Pembagian Penutup yang Mengikat, Identitas Debitor & Kurator, Pernyataan Berakhirnya Kepailitan Demi Hukum.",
  },
  {
    id: "kur-penagihan-piutang-boedel",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Surat Penagihan Piutang Boedel",
    shortDesc:
      "Surat tagihan atau somasi kepada pihak ketiga yang memiliki utang kepada Debitor Pailit agar dibayarkan ke rekening boedel.",
    mode: "draft_and_check",
    formSchemaType: "litigation",
    structureGuide:
      "Kop, Nomor, Perihal Penagihan Piutang Boedel Pailit, Dasar Kewenangan Kurator (UU 37/2004), Rincian Utang & Jatuh Tempo, Rekening Resmi Boedel, Tenggat Pembayaran & Konsekuensi Hukum.",
  },
  {
    id: "kur-sertifikat-aset",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Sertifikat Aset / SHM / BPKB Debitor",
    shortDesc:
      "Dokumen kepemilikan aset debitor untuk pencatatan kelengkapan boedel dan validasi hak tanggungan/fidusia.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide: "Dokumen resmi kepemilikan aset (Kelola & Periksa).",
  },
  {
    id: "kur-laporan-kjpp",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Laporan Penilai Independen (KJPP)",
    shortDesc:
      "Laporan penilaian resmi dari Kantor Jasa Penilai Publik sebagai dasar penetapan nilai limit lelang.",
    mode: "manage_and_check_only",
    formSchemaType: "audit",
    structureGuide: "Laporan pihak ketiga independen (Kelola & Periksa).",
  },
  {
    id: "kur-risalah-lelang-kpknl",
    institution: "kurator_pkpu",
    category: "Pemberesan Harta Pailit & Lelang",
    name: "Risalah Lelang Resmi (KPKNL)",
    shortDesc:
      "Risalah resmi pejabat lelang KPKNL atas pelaksanaan lelang eksekusi harta pailit.",
    mode: "manage_and_check_only",
    formSchemaType: "litigation",
    structureGuide: "Dokumen resmi KPKNL (Kelola & Periksa).",
  },

  // 5. Administrasi, Register & Laporan Periodik
  {
    id: "kur-laporan-triwulanan",
    institution: "kurator_pkpu",
    category: "Register, Formulir & Laporan Periodik",
    name: "Laporan Berkala Kurator (Per 3 Bulan)",
    shortDesc:
      "Laporan wajib berkala setiap 3 bulan mengenai keadaan harta pailit dan pelaksanaan tugas Kurator (Pasal 74 UU 37/2004).",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul Laporan Berkala 3 Bulanan (Pasal 74 UU 37/2004), Periode Laporan, Perkembangan Pemberesan & Lelang, Posisi Kas Boedel, Daftar Perkara Terkait/Gugatan Lain-Lain, Rencana Periode Berikutnya.",
  },
  {
    id: "kur-usulan-fee",
    institution: "kurator_pkpu",
    category: "Register, Formulir & Laporan Periodik",
    name: "Permohonan Penetapan Imbalan Jasa (Fee) Kurator / Pengurus",
    shortDesc:
      "Usulan perhitungan imbalan jasa berdasarkan Permenkumham tentang Pedoman Imbalan Jasa Kurator dan Pengurus.",
    mode: "draft_and_check",
    formSchemaType: "audit",
    structureGuide:
      "Judul Permohonan, Dasar Hukum Permenkumham Imbalan Jasa, Ringkasan Kinerja & Nilai Boedel/Utang, Tabel Perhitungan Usulan Fee & Biaya Operasional, Permohonan Penetapan Majelis Hakim.",
  },
];

export interface KuratorFormShortcut {
  id: string;
  number: number;
  title: string;
  stage: string;
  promptTemplate: string;
}

export const KURATOR_18_FORMS: KuratorFormShortcut[] = [
  {
    id: "kf-01",
    number: 1,
    title: "Form Identitas Debitor",
    stage: "Permohonan",
    promptTemplate:
      "Susun Formulir Identitas Lengkap Debitor PKPU/Pailit (data badan hukum/perorangan, akta, direksi, komisaris, alamat usaha, NPWP, dan daftar kontak resmi).",
  },
  {
    id: "kf-02",
    number: 2,
    title: "Form Verifikasi Kuasa Kreditur",
    stage: "Pencocokan",
    promptTemplate:
      "Susun Formulir Verifikasi Surat Kuasa & Legal Standing Kreditur untuk kehadiran dan hak suara pada Rapat Kreditur PKPU/Pailit.",
  },
  {
    id: "kf-03",
    number: 3,
    title: "Form Pengajuan Tagihan",
    stage: "Pencocokan",
    promptTemplate:
      "Susun Formulir Pengajuan Tagihan Kreditur lengkap dengan tabel rincian pokok, bunga, denda, klasifikasi separatis/preferen/konkuren, dan daftar bukti pendukung.",
  },
  {
    id: "kf-04",
    number: 4,
    title: "Form Bantahan Tagihan",
    stage: "Pencocokan",
    promptTemplate:
      "Susun Formulir Pencatatan Bantahan Tagihan Piutang (identitas pembantah, kreditur dibantah, nilai dibantah, dasar hukum & bukti bantahan, serta rekomendasi verifikasi).",
  },
  {
    id: "kf-05",
    number: 5,
    title: "Form Rekap Voting",
    stage: "PKPU",
    promptTemplate:
      "Susun Formulir Rekapitulasi Pemungutan Suara (Voting) Rencana Perdamaian terpisah untuk Kreditur Separatis dan Konkuren sesuai kuorum Pasal 281 UU No. 37/2004.",
  },
  {
    id: "kf-06",
    number: 6,
    title: "Form Inventaris Aset Bergerak",
    stage: "Pemberesan",
    promptTemplate:
      "Susun Formulir Inventarisasi Aset Bergerak Boedel Pailit (kendaraan, mesin, persediaan, nomor polisi/seri, lokasi, kondisi fisik, dan status jaminan fidusia).",
  },
  {
    id: "kf-07",
    number: 7,
    title: "Form Inventaris Aset Tidak Bergerak",
    stage: "Pemberesan",
    promptTemplate:
      "Susun Formulir Inventarisasi Aset Tidak Bergerak Boedel Pailit (tanah & bangunan, nomor SHM/SHGB, luas, alamat, NJOP, status penguasaan, dan hak tanggungan).",
  },
  {
    id: "kf-08",
    number: 8,
    title: "Form Cek Status Jaminan Kebendaan",
    stage: "Pemberesan",
    promptTemplate:
      "Susun Formulir Pemeriksaan Status Jaminan Kebendaan (Hak Tanggungan, Fidusia, Gadai, Hipotek) termasuk tanggal pendaftaran, peringkat, dan batas eksekusi separatis.",
  },
  {
    id: "kf-09",
    number: 9,
    title: "Form Pencatatan Biaya Pemberesan",
    stage: "Pemberesan",
    promptTemplate:
      "Susun Formulir Pencatatan Kas & Biaya Kepailitan/Pemberesan (tanggal, uraian, kategori biaya pengumuman/appraisal/lelang/operasional, nominal, nomor bukti, persetujuan).",
  },
  {
    id: "kf-10",
    number: 10,
    title: "Form Usulan Fee Kurator",
    stage: "Administrasi",
    promptTemplate:
      "Susun Formulir Perhitungan & Usulan Imbalan Jasa (Fee) Kurator/Pengurus berdasarkan nilai harta pailit atau utang sesuai ketentuan Permenkumham yang berlaku.",
  },
  {
    id: "kf-11",
    number: 11,
    title: "Form Lelang & Peserta",
    stage: "Lelang",
    promptTemplate:
      "Susun Formulir Pencatatan Pelaksanaan Lelang & Data Peserta Lelang Boedel Pailit (objek, nilai limit, KPKNL, daftar peserta, penawaran tertinggi, dan status pelunasan).",
  },
  {
    id: "kf-12",
    number: 12,
    title: "Form Berita Acara Lelang Gagal",
    stage: "Lelang",
    promptTemplate:
      "Susun Formulir Berita Acara & Evaluasi Lelang Gagal (Tidak Ada Peminat) lengkap dengan analisis penyebab, usulan penyesuaian nilai limit, dan opsi penjualan di bawah tangan atas izin Hakim Pengawas.",
  },
  {
    id: "kf-13",
    number: 13,
    title: "Form Penyerahan Dokumen",
    stage: "Administrasi",
    promptTemplate:
      "Susun Berita Acara Serah Terima Dokumen & Aset Boedel Pailit antara Debitor/Kreditur/Pihak Ketiga dan Tim Kurator/Pengurus.",
  },
  {
    id: "kf-14",
    number: 14,
    title: "Form Korespondensi Hakim Pengawas",
    stage: "Administrasi",
    promptTemplate:
      "Susun Formulir Pencatatan & Pengantar Surat Korespondensi Resmi kepada Hakim Pengawas Pengadilan Niaga.",
  },
  {
    id: "kf-15",
    number: 15,
    title: "Form Monitoring Gugatan Lain-Lain",
    stage: "Administrasi",
    promptTemplate:
      "Susun Formulir Pemantauan Perkara Terkait & Gugatan Lain-Lain (nomor perkara, pengadilan, para pihak, objek sengketa, agenda sidang, dan dampaknya terhadap boedel).",
  },
  {
    id: "kf-16",
    number: 16,
    title: "Form Pengaduan / Keberatan Kreditur",
    stage: "Administrasi",
    promptTemplate:
      "Susun Formulir Pencatatan Pengaduan atau Keberatan Kreditur beserta analisis tanggapan resmi dan tindak lanjut Tim Kurator/Pengurus.",
  },
  {
    id: "kf-17",
    number: 17,
    title: "Form Laporan Triwulanan",
    stage: "Administrasi",
    promptTemplate:
      "Susun Formulir Laporan Berkala Triwulanan Kurator (Pasal 74 UU No. 37/2004) mencakup ringkasan status aset, lelang, kas boedel, dan perkara terkait.",
  },
  {
    id: "kf-18",
    number: 18,
    title: "Form Penutupan Berkas Perkara",
    stage: "Administrasi",
    promptTemplate:
      "Susun Formulir Daftar Periksa Penutupan Berkas Perkara PKPU/Kepailitan (bukti pembagian akhir, LPJ Kurator, pengumuman berakhirnya kepailitan, dan arsip final).",
  },
];

export const KURATOR_CASE_BUNDLES: CaseBundlePreset[] = [
  {
    id: "bundle-kur-pkpu",
    institution: "kurator_pkpu",
    title: "Siklus Pengurusan PKPU (UU No. 37/2004)",
    description:
      "Kelengkapan berkas pengurusan PKPU dari penetapan, pengumuman 2 koran, DPT, proposal perdamaian, hingga voting homologasi.",
    requiredDocIds: [
      "kur-kesediaan-independensi",
      "kur-putusan-pkpu-pailit",
      "kur-konsep-pengumuman",
      "kur-bukti-pengumuman",
      "kur-dps",
      "kur-dpt",
      "kur-proposal-perdamaian",
      "kur-ba-voting",
      "kur-putusan-homologasi",
    ],
  },
  {
    id: "bundle-kur-pailit",
    institution: "kurator_pkpu",
    title: "Siklus Pemberesan Harta Pailit & Lelang",
    description:
      "Kelengkapan pemberesan boedel dari inventarisasi, appraisal KJPP, lelang KPKNL, daftar pembagian, hingga LPJ Kurator.",
    requiredDocIds: [
      "kur-putusan-pkpu-pailit",
      "kur-ba-inventarisasi",
      "kur-daftar-boedel",
      "kur-laporan-kjpp",
      "kur-pengumuman-lelang",
      "kur-ba-lelang",
      "kur-risalah-lelang-kpknl",
      "kur-daftar-pembagian",
      "kur-lpj-kurator",
    ],
  },
];
