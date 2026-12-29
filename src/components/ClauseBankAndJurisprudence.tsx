"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookMarked,
  Check,
  Copy,
  ExternalLink,
  Plus,
  Scale,
  Search,
  Trash2,
} from "lucide-react";
import { SlidingPillTabs } from "@/components/motion/SlidingPillTabs";

export interface ClauseEntry {
  id: string;
  title: string;
  category: string;
  text: string;
  isCustom?: boolean;
}

export interface JurisprudenceEntry {
  id: string;
  caseNumber: string;
  court: string;
  year: string;
  legalPrinciple: string;
  officialUrl: string;
  verificationStatus: "Terverifikasi Resmi" | "Perlu Pemeriksaan Ulang";
}

const STARTER_CLAUSES: ClauseEntry[] = [
  {
    id: "cl-pdp",
    title: "Kerahasiaan & Pelindungan Data Pribadi (UU No. 27/2022)",
    category: "Data & Kerahasiaan",
    text: "Masing-masing Pihak wajib menjaga kerahasiaan seluruh Informasi Rahasia dan memproses Data Pribadi semata-mata untuk pelaksanaan Perjanjian ini sesuai ketentuan Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi. Apabila terjadi kegagalan pelindungan data pribadi, Pihak yang mengalami insiden wajib menyampaikan pemberitahuan tertulis disertai langkah penanganan paling lambat 3x24 (tiga kali dua puluh empat) jam sejak insiden diketahui.",
  },
  {
    id: "cl-pp33-2026",
    title: "Kepatuhan Kesiapan UU PDP No. 27/2022 & Pembatasan Pengalihan Data",
    category: "Data & Kerahasiaan",
    text: "Pemroses Data dilarang mengalihkan, menggandakan, atau memindahkan Data Pribadi kepada pihak ketiga atau ke luar wilayah hukum Negara Republik Indonesia tanpa persetujuan tertulis terlebih dahulu dari Pengendali Data, serta wajib menerapkan standar keamanan teknis dan pemusnahan data setelah berakhirnya Perjanjian sesuai ketentuan peraturan pelaksana UU Pelindungan Data Pribadi.",
  },
  {
    id: "cl-bagi-hasil",
    title: "Mekanisme Bagi Hasil (70% : 30%) & Rekonsiliasi Keuangan",
    category: "Komersial",
    text: "Para Pihak menyepakati pembagian hasil bersih dari pelaksanaan kerja sama sebesar 70% (tujuh puluh persen) untuk Pihak Pertama dan 30% (tiga puluh persen) untuk Pihak Kedua. Perhitungan hasil bersih dituangkan dalam laporan keuangan bulanan yang disertai bukti transaksi sah dan direkonsiliasi bersama paling lambat tanggal 10 (sepuluh) bulan berikutnya sebelum dilakukan pembayaran melalui transfer bank.",
  },
  {
    id: "cl-force-majeure",
    title: "Keadaan Kahar (Force Majeure — Pasal 1244–1245 KUHPerdata)",
    category: "Risiko & Tanggung Jawab",
    text: "Tidak satu pun Pihak dianggap melakukan wanprestasi apabila keterlambatan atau kegagalan pelaksanaan kewajiban disebabkan oleh Keadaan Kahar (bencana alam, peperangan, huru-hara, pemogokan massal, wabah, atau kebijakan pemerintah yang melarang pelaksanaan Perjanjian). Pihak yang terdampak wajib memberitahukan secara tertulis paling lambat 7 (tujuh) hari kerja disertai bukti resmi, dan Para Pihak akan bermusyawarah mengenai penyesuaian jadwal atau pengakhiran secara adil.",
  },
  {
    id: "cl-dispute-bani",
    title: "Penyelesaian Sengketa Musyawarah & BANI / Pengadilan Negeri",
    category: "Penyelesaian Sengketa",
    text: "Setiap perselisihan yang timbul dari atau sehubungan dengan Perjanjian ini wajib terlebih dahulu diselesaikan secara musyawarah untuk mufakat dalam jangka waktu 30 (tiga puluh) hari kalender sejak pemberitahuan tertulis salah satu Pihak. Apabila tidak tercapai kesepakatan, Para Pihak sepakat menyelesaikannya melalui Badan Arbitrase Nasional Indonesia (BANI) atau memilih domisili hukum tetap di Kepaniteraan Pengadilan Negeri [Kota Domisili].",
  },
  {
    id: "cl-wanprestasi",
    title: "Wanprestasi, Masa Perbaikan (Cure Period) & Ganti Rugi",
    category: "Risiko & Tanggung Jawab",
    text: "Apabila salah satu Pihak lalai memenuhi kewajibannya, Pihak lainnya wajib menyampaikan teguran tertulis (somasi) dengan memberikan masa perbaikan selama 14 (empat belas) hari kerja. Apabila kelalaian tetap berlanjut setelah berakhirnya masa perbaikan, Pihak yang dirugikan berhak menuntut pemenuhan kewajiban atau mengakhiri Perjanjian disertai penggantian kerugian langsung yang dapat dibuktikan secara wajar.",
  },
  {
    id: "cl-liability-cap",
    title: "Pembatasan Tanggung Jawab (Liability Cap)",
    category: "Risiko & Tanggung Jawab",
    text: "Kecuali untuk kerugian yang timbul akibat kesengajaan, kecurangan, pelanggaran kerahasiaan, atau pelanggaran hak kekayaan intelektual, total tanggung jawab kumulatif masing-masing Pihak berdasarkan Perjanjian ini dibatasi setinggi-tingginya sebesar 100% (seratus persen) dari total nilai imbalan yang telah dibayarkan dalam 12 (dua belas) bulan terakhir, dan tidak mencakup kerugian tidak langsung maupun kehilangan keuntungan.",
  },
  {
    id: "cl-pengakhiran",
    title: "Pengakhiran Perjanjian & Pengesampingan Pasal 1266 KUHPerdata",
    category: "Komersial",
    text: "Perjanjian ini dapat diakhiri sebelum berakhirnya jangka waktu berdasarkan kesepakatan tertulis Para Pihak atau melalui pemberitahuan tertulis sekurang-kurangnya 30 (tiga puluh) hari kalender sebelumnya dalam hal terjadi wanprestasi yang tidak diperbaiki. Sehubungan dengan pengakhiran tersebut, Para Pihak sepakat mengesampingkan berlakunya ketentuan Pasal 1266 KUHPerdata sepanjang mengenai keharusan memperoleh putusan pengadilan untuk mengakhiri Perjanjian.",
  },
  {
    id: "cl-hki",
    title: "Kepemilikan Hak Kekayaan Intelektual (Deliverables)",
    category: "HKI",
    text: "Seluruh hasil pekerjaan, dokumen, desain, maupun kode sumber yang secara khusus dikembangkan dan dibiayai berdasarkan Perjanjian ini menjadi milik eksklusif Pihak Pemberi Kerja setelah pelunasan pembayaran yang relevan, tanpa mengurangi hak kepemilikan masing-masing Pihak atas kekayaan intelektual yang telah ada sebelumnya (background IP).",
  },
  {
    id: "cl-gcg",
    title: "Anti-Korupsi, Anti-Penyuapan & Tata Kelola (GCG)",
    category: "Kepatuhan & Tata Kelola",
    text: "Para Pihak menjamin bahwa dalam negosiasi maupun pelaksanaan Perjanjian ini tidak akan menawarkan, menjanjikan, memberikan, atau menerima suap, gratifikasi, atau imbalan tidak sah dalam bentuk apa pun kepada pejabat publik maupun pihak swasta sesuai ketentuan peraturan pemberantasan tindak pidana korupsi di Republik Indonesia.",
  },
  {
    id: "cl-severability",
    title: "Keterpisahan (Severability) & Perubahan Tertulis",
    category: "Ketentuan Penutup",
    text: "Apabila sebagian ketentuan dalam Perjanjian ini dinyatakan tidak sah atau tidak dapat dilaksanakan berdasarkan putusan pengadilan yang berkekuatan hukum tetap, ketentuan lainnya tetap berlaku dan mengikat sepenuhnya. Setiap perubahan atau penambahan terhadap Perjanjian ini hanya sah apabila dibuat secara tertulis dalam bentuk Adendum yang ditandatangani oleh wakil sah Para Pihak.",
  },
  {
    id: "cl-kurator-independen",
    title: "Pernyataan Independensi & Bebas Benturan Kepentingan Kurator/Pengurus",
    category: "Kurator & PKPU",
    text: "Kurator/Pengurus menyatakan bersedia diangkat dan bertindak secara independen, tidak mempunyai benturan kepentingan dengan Debitor maupun salah satu Kreditur, serta tidak sedang menangani lebih dari batas jumlah perkara kepailitan dan PKPU yang diperkenankan oleh Undang-Undang Nomor 37 Tahun 2004 beserta peraturan pelaksananya.",
  },
  {
    id: "cl-notaris-jaminan-objek",
    title: "Jaminan Bebas Sengketa, Sita & Pembebanan (AJB / PPJB)",
    category: "Notaris & PPAT",
    text: "Pihak Pertama menjamin kepada Pihak Kedua bahwa objek hak atas tanah dan bangunan tersebut adalah benar miliknya yang sah, belum pernah dijual atau dialihkan kepada pihak lain, tidak sedang dibebani Hak Tanggungan atau jaminan apa pun, tidak dalam sengketa maupun sita jaminan, serta membebaskan Pihak Kedua dari segala tuntutan pihak ketiga di kemudian hari.",
  },
  {
    id: "cl-notaris-pajak-biaya",
    title: "Pembagian Kewajiban PPh Final, BPHTB, PBB & Biaya Akta PPAT",
    category: "Notaris & PPAT",
    text: "Pajak Penghasilan (PPh) Final atas pengalihan hak atas tanah dan/atau bangunan beserta tunggakan PBB sampai dengan tahun penandatanganan akta menjadi tanggungan Pihak Pertama (Penjual), sedangkan Bea Perolehan Hak atas Tanah dan Bangunan (BPHTB) serta biaya pendaftaran balik nama pada Kantor Pertanahan menjadi tanggungan Pihak Kedua (Pembeli). Biaya pembuatan akta ini ditanggung oleh Para Pihak sesuai kesepakatan.",
  },
  {
    id: "cl-notaris-persetujuan-pasangan",
    title: "Klausul Persetujuan Suami/Istri atas Pengalihan Harta Bersama",
    category: "Notaris & PPAT",
    text: "Untuk melakukan tindakan hukum pengalihan atau penjaminan aset dalam akta ini, Penghadap telah memperoleh persetujuan penuh dari suami/istrinya yang sah, yang turut hadir dan menandatangani akta ini di hadapan Notaris/PPAT sebagai bukti persetujuan sesuai ketentuan Undang-Undang Perkawinan.",
  },
  {
    id: "cl-notaris-kuasa-ahu",
    title: "Klausul Kuasa Pengurusan Pengesahan & Pemberitahuan Kemenkum (AHU)",
    category: "Notaris & PPAT",
    text: "Para Penghadap dengan ini memberi kuasa dengan hak substitusi kepada Notaris dan/atau Direksi Perseroan, baik bersama-sama maupun sendiri-sendiri, untuk mengajukan permohonan pengesahan badan hukum, persetujuan, atau pemberitahuan perubahan Anggaran Dasar kepada Menteri Hukum Republik Indonesia melalui sistem AHU dalam jangka waktu yang ditentukan Undang-Undang Perseroan Terbatas.",
  },
  {
    id: "cl-notaris-penutup-akta",
    title: "Redaksi Penutup Akta & Pembacaan di Hadapan Penghadap (Pasal 16 & 38 UUJN)",
    category: "Notaris & PPAT",
    text: "Demikian konsep akta ini dibuat dan diselesaikan untuk dibacakan oleh Notaris/PPAT kepada Para Penghadap dan para saksi, serta segera setelah dibacakan ditandatangani oleh Para Penghadap, para saksi, dan Notaris/PPAT dengan mencantumkan sidik jari pada lembar tersendiri yang dilekatkan pada minuta akta sesuai Undang-Undang Jabatan Notaris.",
  },
];

const CLAUSES_KEY = "lexanusa_custom_clauses_v1";
const JURIS_KEY = "lexanusa_jurisprudence_notes_v1";

interface ClauseBankAndJurisprudenceProps {
  onUseClauseInDraft?: (clauseText: string, clauseTitle: string) => void;
}

export function ClauseBankAndJurisprudence({
  onUseClauseInDraft,
}: ClauseBankAndJurisprudenceProps) {
  const [subTab, setSubTab] = useState<"clauses" | "jurisprudence">("clauses");
  const [customClauses, setCustomClauses] = useState<ClauseEntry[]>([]);
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New custom clause form
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Komersial");
  const [newText, setNewText] = useState("");

  // Jurisprudence log (zero fabricated rulings!)
  const [jurisList, setJurisList] = useState<JurisprudenceEntry[]>([]);
  const [jNumber, setJNumber] = useState("");
  const [jCourt, setJCourt] = useState("Mahkamah Agung RI");
  const [jYear, setJYear] = useState("");
  const [jPrinciple, setJPrinciple] = useState("");
  const [jUrl, setJUrl] = useState("");
  const [jStatus, setJStatus] = useState<
    "Terverifikasi Resmi" | "Perlu Pemeriksaan Ulang"
  >("Terverifikasi Resmi");

  useEffect(() => {
    try {
      const rawCl = window.localStorage.getItem(CLAUSES_KEY);
      if (rawCl) setCustomClauses(JSON.parse(rawCl) as ClauseEntry[]);
      const rawJ = window.localStorage.getItem(JURIS_KEY);
      if (rawJ) setJurisList(JSON.parse(rawJ) as JurisprudenceEntry[]);
    } catch {
      // ignore
    }
  }, []);

  const allClauses = useMemo(
    () => [...customClauses, ...STARTER_CLAUSES],
    [customClauses]
  );

  const filteredClauses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allClauses;
    return allClauses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.text.toLowerCase().includes(q)
    );
  }, [allClauses, search]);

  const handleCopy = async (clause: ClauseEntry) => {
    try {
      await navigator.clipboard.writeText(clause.text);
      setCopiedId(clause.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleAddClause = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newText.trim()) return;
    const created: ClauseEntry = {
      id: `cl-custom-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory.trim() || "Kustom",
      text: newText.trim(),
      isCustom: true,
    };
    const next = [created, ...customClauses];
    setCustomClauses(next);
    try {
      window.localStorage.setItem(CLAUSES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setNewTitle("");
    setNewText("");
  };

  const handleAddJuris = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jNumber.trim() || !jPrinciple.trim()) return;
    const entry: JurisprudenceEntry = {
      id: `JUR-${Date.now()}`,
      caseNumber: jNumber.trim(),
      court: jCourt.trim() || "Mahkamah Agung RI",
      year: jYear.trim() || "-",
      legalPrinciple: jPrinciple.trim(),
      officialUrl: jUrl.trim(),
      verificationStatus: jStatus,
    };
    const next = [entry, ...jurisList];
    setJurisList(next);
    try {
      window.localStorage.setItem(JURIS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setJNumber("");
    setJYear("");
    setJPrinciple("");
    setJUrl("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingPillTabs
          layoutId="clause-juris-tabs"
          value={subTab}
          onChange={setSubTab}
          options={[
            {
              id: "clauses",
              label: `Bank Klausul Siap Pakai (${allClauses.length})`,
              icon: BookMarked,
            },
            {
              id: "jurisprudence",
              label: `Catatan Yurisprudensi (${jurisList.length})`,
              icon: Scale,
            },
          ]}
        />
      </div>

      {/* SUB-TAB 1: BANK KLAUSUL */}
      {subTab === "clauses" && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari klausul (mis. UU PDP, bagi hasil, force majeure, BANI, kurator)..."
              className="w-full rounded-lg border border-[#DCE4EF] bg-white py-2 pl-8 pr-3 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          {/* Add Custom Clause */}
          <form
            onSubmit={handleAddClause}
            className="rounded-xl border border-[#DCE4EF] bg-white p-4 space-y-2.5"
          >
            <p className="text-xs font-semibold text-[#0B2545]">
              Simpan Klausul Standar Kantor / Perusahaan Anda
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Judul Klausul (mis. Klausul Denda Keterlambatan)"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs text-[#0B2545] sm:col-span-2"
              />
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Kategori"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs text-[#0B2545]"
              />
            </div>
            <textarea
              rows={2}
              required
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Tuliskan rumusan pasal atau klausul baku..."
              className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Simpan ke Bank Klausul
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredClauses.map((clause) => (
              <div
                key={clause.id}
                className="flex flex-col justify-between rounded-xl border border-[#DCE4EF] bg-white p-4 space-y-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                      {clause.category}
                    </span>
                    {clause.isCustom && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = customClauses.filter(
                            (x) => x.id !== clause.id
                          );
                          setCustomClauses(next);
                          window.localStorage.setItem(
                            CLAUSES_KEY,
                            JSON.stringify(next)
                          );
                        }}
                        className="rounded p-1 text-[#64748B] hover:text-[#BE123C]"
                        aria-label="Hapus klausul"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                  <h3 className="text-xs font-semibold text-[#0B2545]">
                    {clause.title}
                  </h3>
                  <p className="font-legal-serif text-xs leading-relaxed text-[#334155]">
                    {clause.text}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[#DCE4EF] pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(clause)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#DCE4EF] bg-[#F4F7FB] px-2.5 py-1 text-[11px] font-medium text-[#0B2545] hover:border-[#1D4ED8]"
                  >
                    {copiedId === clause.id ? (
                      <>
                        <Check className="h-3 w-3 text-[#047857]" strokeWidth={2} />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" strokeWidth={1.75} />
                        Salin
                      </>
                    )}
                  </button>
                  {onUseClauseInDraft && (
                    <button
                      type="button"
                      onClick={() => onUseClauseInDraft(clause.text, clause.title)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#1D4ED8] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      Tambahkan ke Draf
                      <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: CATATAN YURISPRUDENSI (ZERO FABRICATED RULINGS!) */}
      {subTab === "jurisprudence" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-xs leading-relaxed text-[#0B2545]">
            <p className="font-semibold text-[#1D4ED8]">
              Standar Integritas Yurisprudensi LexaNusa
            </p>
            <p className="mt-1 text-[#334155]">
              LexaNusa tidak menampilkan nomor putusan simulasi atau rekaan.
              Catat putusan pengadilan atau yurisprudensi Mahkamah Agung yang
              telah Anda verifikasi langsung melalui{" "}
              <a
                href="https://putusan3.mahkamahagung.go.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#1D4ED8] underline"
              >
                Direktori Putusan Mahkamah Agung RI
              </a>{" "}
              agar tersimpan rapi sebagai referensi tim Anda.
            </p>
          </div>

          <form
            onSubmit={handleAddJuris}
            className="rounded-xl border border-[#DCE4EF] bg-white p-5 space-y-3"
          >
            <p className="text-xs font-semibold text-[#0B2545]">
              Catat Putusan / Yurisprudensi Terverifikasi
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
              <input
                type="text"
                required
                value={jNumber}
                onChange={(e) => setJNumber(e.target.value)}
                placeholder="Nomor Putusan (wajib sesuai arsip resmi)"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs text-[#0B2545] sm:col-span-2"
              />
              <input
                type="text"
                value={jCourt}
                onChange={(e) => setJCourt(e.target.value)}
                placeholder="Pengadilan (MA / PN Niaga)"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs text-[#0B2545]"
              />
              <input
                type="text"
                value={jYear}
                onChange={(e) => setJYear(e.target.value)}
                placeholder="Tahun"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs text-[#0B2545]"
              />
            </div>
            <textarea
              rows={2}
              required
              value={jPrinciple}
              onChange={(e) => setJPrinciple(e.target.value)}
              placeholder="Ringkasan Kaidah Hukum / Pertimbangan Utama Majelis Hakim..."
              className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545]"
            />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="url"
                value={jUrl}
                onChange={(e) => setJUrl(e.target.value)}
                placeholder="Tautan Resmi Direktori Putusan MA (Opsional)"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs text-[#0B2545] sm:col-span-2"
              />
              <select
                value={jStatus}
                onChange={(e) =>
                  setJStatus(
                    e.target.value as
                      | "Terverifikasi Resmi"
                      | "Perlu Pemeriksaan Ulang"
                  )
                }
                className="rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs text-[#0B2545]"
              >
                <option value="Terverifikasi Resmi">Terverifikasi Resmi</option>
                <option value="Perlu Pemeriksaan Ulang">
                  Perlu Pemeriksaan Ulang
                </option>
              </select>
            </div>
            <button
              type="submit"
              className="btn-tactile inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Simpan Catatan Yurisprudensi
            </button>
          </form>

          {jurisList.length === 0 ? (
            <div className="rounded-xl border border-[#DCE4EF] bg-white p-6 text-center text-xs text-[#64748B]">
              Belum ada catatan yurisprudensi tersimpan. Tambahkan putusan yang
              sudah diverifikasi melalui formulir di atas.
            </div>
          ) : (
            <div className="space-y-2.5">
              {jurisList.map((j) => (
                <div
                  key={j.id}
                  className="rounded-xl border border-[#DCE4EF] bg-white p-4 space-y-1.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#0B2545]">
                        {j.caseNumber}
                      </span>
                      <span className="text-[#64748B]">
                        {j.court} ({j.year})
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                          j.verificationStatus === "Terverifikasi Resmi"
                            ? "bg-[#ECFDF5] text-[#047857]"
                            : "bg-[#FFFBEB] text-[#B45309]"
                        }`}
                      >
                        {j.verificationStatus}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = jurisList.filter((x) => x.id !== j.id);
                        setJurisList(next);
                        window.localStorage.setItem(
                          JURIS_KEY,
                          JSON.stringify(next)
                        );
                      }}
                      className="rounded p-1 text-[#64748B] hover:text-[#BE123C]"
                      aria-label="Hapus catatan"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                  <p className="leading-relaxed text-[#334155]">
                    {j.legalPrinciple}
                  </p>
                  {j.officialUrl && (
                    <a
                      href={j.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Buka Tautan Resmi Putusan
                      <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
