export interface GoldenSampleTemplate {
  id:
    | "pks_bagi_hasil"
    | "nda"
    | "pkwt"
    | "somasi"
    | "memo_internal_sidang"
    | "konsep_akta_notaris";
  title: string;
  keywords: string[];
  guidanceExcerpt: string;
}

export const GOLDEN_SAMPLES: GoldenSampleTemplate[] = [
  {
    id: "pks_bagi_hasil",
    title: "Perjanjian Kerja Sama Bagi Hasil (Standar Firma Hukum)",
    keywords: ["bagi hasil", "kerja sama", "pks", "profit sharing", "70", "30"],
    guidanceExcerpt: `ACUAN GAYA PENULISAN (PKS BAGI HASIL):
- Komparisi tegas memuat nama badan hukum, akta pendirian/perubahan terakhir, domisili, serta kapasitas penanda tangan (Direktur sesuai Anggaran Dasar).
- Pasal Pembagian Hasil wajib merinci: dasar perhitungan (pendapatan bersih vs kotor), mekanisme rekonsiliasi laporan keuangan bulanan, hak audit, tenggat transfer (mis. 7 hari kerja), serta konsekuensi keterlambatan pembayaran.
- Hindari kalimat klise; gunakan ayat bernomor (1), (2), (3) yang ringkas dan operasional.`,
  },
  {
    id: "nda",
    title: "Perjanjian Kerahasiaan (NDA) & Pelindungan Data Pribadi",
    keywords: ["nda", "kerahasiaan", "rahasia", "confidential", "data pribadi"],
    guidanceExcerpt: `ACUAN GAYA PENULISAN (NDA):
- Definisikan Informasi Rahasia secara terukur beserta pengecualian standar (informasi publik, telah diketahui sebelumnya, atau perintah pengadilan).
- Cantumkan kewajiban pelindungan data pribadi (UU No. 27/2022), notifikasi kegagalan pelindungan data maksimal 3x24 jam, serta kewajiban pemusnahan/pengembalian data pasca berakhirnya kerja sama.`,
  },
  {
    id: "pkwt",
    title: "Perjanjian Kerja Waktu Tertentu (PKWT — PP No. 35/2021)",
    keywords: ["pkwt", "karyawan", "pekerja", "kontrak kerja", "ketenagakerjaan"],
    guidanceExcerpt: `ACUAN GAYA PENULISAN (PKWT):
- Cantumkan jenis pekerjaan yang sifatnya selesai sekali atau sementara, jangka waktu pasti, hak upah, jam kerja, BPJS, serta kewajiban Uang Kompensasi PKWT saat berakhirnya perjanjian (PP No. 35/2021).
- Dilarang mencantumkan masa percobaan (probation) pada PKWT.`,
  },
  {
    id: "somasi",
    title: "Surat Teguran Hukum (Somasi) Wanprestasi",
    keywords: ["somasi", "teguran", "wanprestasi", "tunggakan", "invoice"],
    guidanceExcerpt: `ACUAN GAYA PENULISAN (SOMASI):
- Struktur lugas: Identitas Penerima, Dasar Hubungan Hukum (tanggal & nomor perjanjian), Uraian Fakta Kelalaian secara kronologis beserta nominal pasti, Dasar Hukum (Pasal 1243 KUHPerdata), Tenggat Pemenuhan tegas (mis. 7 hari kalender), dan Penegasan Langkah Hukum Lanjutan tanpa nada emosional.`,
  },
  {
    id: "memo_internal_sidang",
    title: "Memo Internal Manajemen (Ringkas & Berbasis Fakta)",
    keywords: ["memo", "sidang", "eksepsi", "direksi", "manajemen", "laporan rapat"],
    guidanceExcerpt: `ACUAN GAYA PENULISAN (MEMO INTERNAL MANAJEMEN):
- Gunakan Bahasa Indonesia lugas yang langsung dipahami manajemen non-hukum.
- Jelaskan istilah hukum secara singkat dalam tanda kurung (mis. eksepsi (nota keberatan), putusan sela (putusan awal hakim)).
- Dalam sidang pidana, tanggapan penuntut umum atas eksepsi disebut "Tanggapan Jaksa Penuntut Umum", BUKAN "Replik".
- Ketat berdasar fakta masukan pengguna; jangan mengarang dampak reputasi atau protokol krisis yang tidak ada pada masukan.`,
  },
  {
    id: "konsep_akta_notaris",
    title: "Konsep / Rancangan Akta Notaris & PPAT (Standar Pasal 38 UUJN)",
    keywords: [
      "akta",
      "notaris",
      "ppat",
      "ajb",
      "ppjb",
      "apht",
      "skmht",
      "fidusia",
      "cover note",
      "komparisi",
      "hibah",
      "wasiat",
    ],
    guidanceExcerpt: `ACUAN GAYA PENULISAN (KONSEP AKTA NOTARIS / PPAT):
- Selalu beri judul tegas "KONSEP / RANCANGAN AKTA ..." agar jelas ini rancangan kerja untuk ditelaah & dibacakan oleh Notaris/PPAT yang berwenang.
- Ikuti anatomi Pasal 38 UUJN: Kepala Akta (Pukul, Hari, Tanggal, Identitas Notaris/PPAT), Komparisi Penghadap (identitas lengkap, kapasitas bertindak, persetujuan pasangan/RUPS), Premis (Menerangkan Terlebih Dahulu), Isi Akta dalam Pasal-pasal bernomor, dan Penutup Akta (pembacaan, 2 saksi, tanda tangan).
- Jangan mengarang nomor akta, nomor SK AHU, atau nomor sertifikat tanah yang tidak diberikan pengguna; gunakan placeholder kurung siku seperti [Nomor Sertifikat], [Tanggal Akta].`,
  },
];

export function selectGoldenSample(query: string): GoldenSampleTemplate | null {
  const lower = query.toLowerCase();
  for (const sample of GOLDEN_SAMPLES) {
    if (sample.keywords.some((kw) => lower.includes(kw))) {
      return sample;
    }
  }
  return null;
}
