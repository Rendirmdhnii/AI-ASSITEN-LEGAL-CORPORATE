"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  Download,
  FileText,
  GitCompareArrows,
  Loader2,
  RefreshCw,
  Scale,
  Upload,
} from "lucide-react";
import { CitationPill } from "@/components/CitationInspectorDrawer";
import { PiiAnonymizerBar } from "@/components/PiiAnonymizerBar";
import { LiveLegalProgress } from "@/components/LiveLegalProgress";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import {
  exportUniversalCompareDocx,
  exportUniversalComparePdf,
} from "@/lib/exporters";
import type {
  DeadlineCategory,
  InstitutionType,
  LegalDeadlineItem,
  PlaybookRule,
  StatuteCorpusEntry,
  UniversalCompareMode,
  UniversalCompareResult,
  UniversalImpactLevel,
  VerifiedCitation,
} from "@/types/legal";

const MAX_COMBINED_BYTES = 4 * 1024 * 1024;

const COMPARE_MODES: {
  id: UniversalCompareMode;
  label: string;
  defaultLabel1: string;
  defaultLabel2: string;
}[] = [
  {
    id: "revisi_versi",
    label: "Perbandingan Versi / Redline",
    defaultLabel1: "Versi Awal (Draf Kita)",
    defaultLabel2: "Versi Revisi (Pihak Lawan)",
  },
  {
    id: "uji_kesesuaian",
    label: "Uji Kesesuaian / Harmonisasi",
    defaultLabel1: "Dokumen / Draf Kita",
    defaultLabel2: "Aturan / Standar Acuan",
  },
  {
    id: "analisis_berlawanan",
    label: "Analisis Berlawanan / Sengketa",
    defaultLabel1: "Posisi / Gugatan Kita",
    defaultLabel2: "Jawaban / Dalil Lawan",
  },
  {
    id: "verifikasi_fakta",
    label: "Cek Konsistensi Fakta & Bukti",
    defaultLabel1: "Kronologi / Klaim",
    defaultLabel2: "Bukti / Surat Resmi",
  },
];

function getDefaultCompareMode(
  institution: InstitutionType,
  moduleId: string
): UniversalCompareMode {
  if (institution === "lbh") return "verifikasi_fakta";
  if (institution === "audit") {
    return moduleId === "aud-objek" ? "verifikasi_fakta" : "uji_kesesuaian";
  }
  if (institution === "lawfirm") {
    if (
      moduleId === "lf-perdata" ||
      moduleId === "lf-pidana" ||
      moduleId === "lf-upaya-hukum"
    ) {
      return "analisis_berlawanan";
    }
    return "revisi_versi";
  }
  if (institution === "pemerintahan") {
    if (moduleId === "gov-perkara") return "analisis_berlawanan";
    if (moduleId === "gov-peraturan") return "uji_kesesuaian";
    return "revisi_versi";
  }
  if (moduleId === "corp-legalitas" || moduleId === "corp-aset-hki") {
    return "uji_kesesuaian";
  }
  return "revisi_versi";
}

const SAMPLE_COMPARE_PAIRS: Record<
  InstitutionType,
  {
    buttonLabel: string;
    mode: UniversalCompareMode;
    label1: string;
    label2: string;
    doc1: string;
    doc2: string;
    focus: string;
  }
> = {
  perusahaan: {
    buttonLabel: "Muat Contoh: Vendor IT V1 vs Revisi Vendor V2",
    mode: "revisi_versi",
    label1: "Perjanjian Vendor IT (V1 — Draf Kita)",
    label2: "Revisi Vendor IT (V2 — Draf Vendor)",
    focus: "Cek perubahan liability cap, pemutusan sepihak, HKI, dan UU PDP.",
    doc1: `PERJANJIAN JASA PENGEMBANGAN SISTEM IT (VERSI 1)
Pasal 5 - Hak Kekayaan Intelektual: Seluruh kode sumber dan dokumentasi yang dikembangkan berdasarkan Perjanjian ini menjadi milik penuh Pihak Pertama (Klien) setelah pelunasan.
Pasal 7 - Batas Tanggung Jawab: Tanggung jawab ganti rugi masing-masing pihak dibatasi maksimal 100% (seratus persen) dari total nilai kontrak.
Pasal 8 - Pelindungan Data Pribadi: Pihak Kedua wajib mematuhi UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi dan melaporkan insiden kebocoran data maksimal 2x24 jam.
Pasal 9 - Pengakhiran: Pemutusan sepihak hanya dapat dilakukan dengan pemberitahuan tertulis minimal 30 hari kalender dan kesempatan perbaikan 14 hari.
Pasal 11 - Sengketa: Diselesaikan melalui musyawarah, dan jika gagal melalui BANI Jakarta.`,
    doc2: `PERJANJIAN JASA PENGEMBANGAN SISTEM IT (VERSI 2 - REVISI VENDOR)
Pasal 5 - Hak Kekayaan Intelektual: Kode sumber tetap menjadi milik Pihak Kedua (Vendor), dan Pihak Pertama hanya menerima lisensi penggunaan non-eksklusif selama berlangganan.
Pasal 7 - Batas Tanggung Jawab: Pihak Kedua dibebaskan dari segala tuntutan ganti rugi tidak langsung, sedangkan Pihak Pertama menanggung seluruh kerugian tanpa batas apabila melanggar lisensi.
Pasal 9 - Pengakhiran: Pihak Kedua berhak memutus layanan secara sepihak dengan pemberitahuan 7 hari kalender tanpa pengembalian biaya yang telah dibayar.
Pasal 11 - Sengketa: Diselesaikan melalui arbitrase di Singapura berdasarkan hukum Singapura.`,
  },
  lawfirm: {
    buttonLabel: "Muat Contoh: Gugatan Wanprestasi vs Jawaban Tergugat",
    mode: "analisis_berlawanan",
    label1: "Gugatan Wanprestasi Penggugat",
    label2: "Jawaban & Eksepsi Tergugat",
    focus: "Petakan celah eksepsi Tergugat dan poin serangan untuk Replik.",
    doc1: `GUGATAN WANPRESTASI
1. Penggugat dan Tergugat menandatangani PKS Distribusi No. 08/PKS/2025 tanggal 10 Februari 2025 senilai Rp 1,8 Miliar.
2. Penggugat telah mengirim seluruh barang sesuai Berita Acara Serah Terima (BAST) tanggal 15 Maret 2025.
3. Tergugat lalai membayar sisa tagihan Rp 1,2 Miliar yang jatuh tempo 15 April 2025 meskipun telah disomasi dua kali (Pasal 1243 KUHPerdata).
Petitum: Menyatakan Tergugat wanprestasi dan menghukum membayar Rp 1,2 Miliar plus bunga moratoir 6% per tahun.`,
    doc2: `JAWABAN & EKSEPSI TERGUGAT
Dalam Eksepsi:
1. Gugatan kabur (obscuur libel) karena tidak merinci nomor faktur pajak.
2. PN Jakarta Selatan tidak berwenang karena kantor cabang Tergugat berada di Surabaya.
Dalam Pokok Perkara:
1. Tergugat menolak dalil wanprestasi karena keterlambatan pembayaran disebabkan kenaikan kurs USD yang merupakan keadaan memaksa (force majeure).
2. Tergugat mengklaim 20% barang cacat meskipun belum pernah mengajukan klaim tertulis dalam batas 7 hari sejak BAST.`,
  },
  lbh: {
    buttonLabel: "Muat Contoh: Kronologi Pekerja vs Surat PHK Perusahaan",
    mode: "verifikasi_fakta",
    label1: "Kronologi Aduan Pekerja",
    label2: "Surat PHK Perusahaan",
    focus: "Uji cacat prosedur PHK dan hak pesangon sesuai UU Cipta Kerja & PP 35/2021.",
    doc1: `KRONOLOGI ADUAN PEKERJA
- Nama Pekerja: [NAMA_1], bekerja sejak Januari 2021 (masa kerja 5 tahun) di bagian gudang sebagai karyawan tetap.
- Tidak pernah menerima SP 1, SP 2, maupun SP 3 sepanjang bekerja.
- Pada 12 Oktober 2026 dipanggil mendadak oleh HRD dan langsung diminta tidak bekerja mulai keesokan harinya tanpa perundingan bipartit.
- Perusahaan hanya menawarkan uang pisah Rp 2 juta tanpa pesangon maupun UPMK.`,
    doc2: `SURAT PEMUTUSAN HUBUNGAN KERJA
Nomor: 044/HRD-PHK/X/2026 — Tanggal 12 Oktober 2026
Perusahaan menyatakan mengakhiri hubungan kerja Saudara efektif terhitung tanggal 13 Oktober 2026 dengan alasan efisiensi operasional dan penurunan disiplin. Karena perusahaan sedang mengalami penurunan omzet, perusahaan hanya memberikan kebijakan tali asih sebesar Rp 2.000.000,- dan tidak berkewajiban membayar uang pesangon maupun uang penghargaan masa kerja.`,
  },
  audit: {
    buttonLabel: "Muat Contoh: SOP Data Internal vs UU PDP",
    mode: "uji_kesesuaian",
    label1: "SOP Pengelolaan Data Internal Perusahaan",
    label2: "Standar Kepatuhan UU PDP No. 27/2022",
    focus: "Identifikasi gap kepatuhan menjelang batas berlaku penuh 16 Januari 2027.",
    doc1: `SOP PENGELOLAAN DATA PELANGGAN (REVISI 2022)
1. Data KTP, nomor HP, dan alamat pelanggan disimpan selamanya di server lokal untuk keperluan promosi.
2. Persetujuan pelanggan dianggap diberikan otomatis saat membuat akun tanpa formulir terpisah.
3. Jika terjadi kebocoran data, tim IT melaporkan ke manajemen internal dalam 14 hari kerja tanpa kewajiban pemberitahuan kepada pelanggan.
4. Perusahaan belum menunjuk Pejabat Pelindungan Data Pribadi (DPO).`,
    doc2: `STANDAR KEPATUHAN UU NO. 27/2022 (BERLAKU PENUH 16 JANUARI 2027)
1. Pemrosesan data wajib memiliki dasar hukum sah dan persetujuan eksplisit (Pasal 20 UU PDP).
2. Masa retensi data wajib terbatas sesuai tujuan pemrosesan dan wajib dihapus bila diminta subjek data.
3. Kegagalan pelindungan data pribadi wajib dinotifikasikan tertulis maksimal 3x24 jam kepada Subjek Data dan Lembaga PDP (Pasal 46 UU PDP).
4. Wajib menunjuk DPO untuk pemrosesan data berskala besar atau berisiko tinggi.`,
  },
  pemerintahan: {
    buttonLabel: "Muat Contoh: Draf Raperda Retribusi vs UU HKPD & UU 30/2014",
    mode: "uji_kesesuaian",
    label1: "Draf Raperda Retribusi Daerah",
    label2: "Prinsip UU HKPD No. 1/2022 & UU 30/2014",
    focus: "Uji konflik hierarki peraturan dan kewenangan pejabat sesuai UU 12/2011.",
    doc1: `DRAF RAPERDA RETRIBUSI LAYANAN PERIZINAN DAERAH
Pasal 8: Pemerintah Daerah memungut retribusi tambahan sebesar 2% dari nilai investasi setiap permohonan izin usaha baru melalui OSS.
Pasal 12: Kepala Dinas dapat langsung mencabut izin usaha pelaku usaha tanpa peringatan tertulis maupun hak klarifikasi apabila terlambat membayar retribusi 7 hari.
Pasal 15: Raperda ini berlaku surut sejak 1 Januari tahun berjalan.`,
    doc2: `PRINSIP UU NO. 1/2022 (HKPD), UU NO. 12/2011, & UU NO. 30/2014 (AUPB)
1. Jenis retribusi daerah bersifat tertutup (closed list) sesuai UU HKPD; daerah dilarang memungut pungutan di luar objek retribusi yang ditetapkan UU.
2. Keputusan sanksi administratif/pencabutan izin wajib memenuhi Asas-Asas Umum Pemerintahan yang Baik (AUPB — Pasal 10 UU 30/2014), termasuk asas kecermatan dan hak dengar pendapat.
3. Peraturan perundang-undangan pada prinsipnya tidak berlaku surut (asas non-retroaktif) sesuai teknik penyusunan UU 12/2011.`,
  },
  kurator_pkpu: {
    buttonLabel: "Muat Contoh: Proposal Perdamaian V1 vs V2 (PKPU)",
    mode: "revisi_versi",
    label1: "Proposal Perdamaian V1 (Usulan Awal Debitor)",
    label2: "Proposal Perdamaian V2 (Revisi Pasca Pembahasan Kreditur)",
    focus: "Periksa perubahan tenor, grace period, haircut bunga, dan klausul cidera janji (UU 37/2004).",
    doc1: `PROPOSAL PERDAMAIAN V1 — PT DEBITOR NUSANTARA (DALAM PKPU)
1. Kreditur Konkuren dibayar bertahap selama 10 tahun dengan grace period 3 tahun dan penghapusan bunga/denda 100%.
2. Kreditur Separatis dibayar selama 8 tahun tanpa pengawasan arus kas.
3. Apabila Debitor terlambat membayar cicilan, tidak ada mekanisme pembatalan perdamaian otomatis.`,
    doc2: `PROPOSAL PERDAMAIAN V2 — PT DEBITOR NUSANTARA (DALAM PKPU)
1. Kreditur Konkuren dibayar bertahap selama 6 tahun dengan grace period 12 bulan, pokok 100% dibayar dan bunga berjalan 4%/tahun.
2. Kreditur Separatis dibayar selama 5 tahun disertai rekening penampungan (escrow) dan laporan arus kas triwulanan.
3. Apabila Debitor lalai membayar 2 kali angsuran berturut-turut dan tidak memperbaiki dalam 30 hari, Kreditur berhak mengajukan pembatalan perdamaian sesuai Pasal 291 UU No. 37/2004.`,
  },
  notaris_ppat: {
    buttonLabel: "Muat Contoh: Konsep PPJB V1 vs Revisi Pembeli V2",
    mode: "revisi_versi",
    label1: "Konsep PPJB V1 (Rancangan Awal)",
    label2: "Konsep PPJB V2 (Usulan Perubahan Pembeli)",
    focus: "Periksa perubahan jadwal AJB, klausul pembatalan, tanggungan PPh/BPHTB, dan serah terima sertifikat.",
    doc1: `KONSEP PPJB TANAH DAN BANGUNAN (V1)
Pasal 2 - Harga & Pembayaran: Harga disepakati Rp 2.500.000.000,- dengan uang muka 30% dan pelunasan saat penandatanganan AJB paling lambat 60 hari.
Pasal 4 - Pajak & Biaya: PPh Final 2,5% ditanggung Penjual, BPHTB 5% ditanggung Pembeli, dan biaya akta PPAT ditanggung bersama 50:50.
Pasal 5 - Pembatalan: Jika Pembeli batal sepihak, uang muka hangus; jika Penjual batal sepihak, Penjual mengembalikan uang muka 100% ditambah denda 10%.`,
    doc2: `KONSEP PPJB TANAH DAN BANGUNAN (V2 - USULAN PEMBELI)
Pasal 2 - Harga & Pembayaran: Uang muka 20% dan pelunasan setelah sertifikat selesai dibalik nama atas nama Pembeli di BPN.
Pasal 4 - Pajak & Biaya: Seluruh pajak termasuk BPHTB dan biaya akta PPAT ditanggung sepenuhnya oleh Penjual.
Pasal 5 - Pembatalan: Pembeli berhak membatalkan sepihak sewaktu-waktu dengan pengembalian uang muka 100% tanpa potongan.`,
  },
};

const IMPACT_BADGE: Record<UniversalImpactLevel, string> = {
  Kritis: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
  Tinggi: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
  Sedang: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  Rendah: "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]",
};

interface UniversalComparatorProps {
  institution: InstitutionType;
  moduleId: string;
  moduleName: string;
  subContextLabel?: string;
  chiefCounselReview?: boolean;
  playbookRules: PlaybookRule[];
  customCorpus: StatuteCorpusEntry[];
  onInspectCitation: (citation: VerifiedCitation) => void;
  onCompareCompleted: (summary: string, count: number) => void;
  onSendToLegalMemo?: (briefText: string, title: string) => void;
  onPushDeadlinesToCalendar?: (
    items: Omit<LegalDeadlineItem, "id" | "createdAt">[]
  ) => void;
}

export function UniversalComparator({
  institution,
  moduleId,
  moduleName,
  subContextLabel,
  chiefCounselReview,
  playbookRules,
  customCorpus,
  onInspectCitation,
  onCompareCompleted,
  onSendToLegalMemo,
  onPushDeadlinesToCalendar,
}: UniversalComparatorProps) {
  const defaultMode = getDefaultCompareMode(institution, moduleId);
  const defaultModeMeta =
    COMPARE_MODES.find((m) => m.id === defaultMode) ?? COMPARE_MODES[0];

  const [mode, setMode] = useState<UniversalCompareMode>(defaultMode);
  const [labelDoc1, setLabelDoc1] = useState(defaultModeMeta.defaultLabel1);
  const [labelDoc2, setLabelDoc2] = useState(defaultModeMeta.defaultLabel2);
  const [textDoc1, setTextDoc1] = useState("");
  const [textDoc2, setTextDoc2] = useState("");
  const [fileDoc1, setFileDoc1] = useState<File | null>(null);
  const [fileDoc2, setFileDoc2] = useState<File | null>(null);
  const [focusInstruction, setFocusInstruction] = useState("");

  const [piiEnabled, setPiiEnabled] = useState(true);
  const [customPii, setCustomPii] = useState("");

  const [isComparing, setIsComparing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [result, setResult] = useState<UniversalCompareResult | null>(null);
  const [filterChip, setFilterChip] = useState<
    "ALL" | "Kritis" | "Tinggi" | "Bertentangan"
  >("ALL");
  const [pushedCalendar, setPushedCalendar] = useState(false);

  const file1Ref = useRef<HTMLInputElement | null>(null);
  const file2Ref = useRef<HTMLInputElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const nextMode = getDefaultCompareMode(institution, moduleId);
    const meta =
      COMPARE_MODES.find((m) => m.id === nextMode) ?? COMPARE_MODES[0];
    setMode(nextMode);
    setLabelDoc1(meta.defaultLabel1);
    setLabelDoc2(meta.defaultLabel2);
  }, [institution, moduleId]);

  const handleModeChange = (nextMode: UniversalCompareMode) => {
    setMode(nextMode);
    const meta =
      COMPARE_MODES.find((m) => m.id === nextMode) ?? COMPARE_MODES[0];
    setLabelDoc1(meta.defaultLabel1);
    setLabelDoc2(meta.defaultLabel2);
  };

  const handleLoadSample = () => {
    const sample = SAMPLE_COMPARE_PAIRS[institution];
    setMode(sample.mode);
    setLabelDoc1(sample.label1);
    setLabelDoc2(sample.label2);
    setTextDoc1(sample.doc1);
    setTextDoc2(sample.doc2);
    setFocusInstruction(sample.focus);
    setFileDoc1(null);
    setFileDoc2(null);
    setErrorMsg(null);
  };

  const handleCompare = async () => {
    if ((!textDoc1.trim() && !fileDoc1) || (!textDoc2.trim() && !fileDoc2)) {
      setErrorMsg(
        "Mohon isi atau unggah kedua dokumen (Dokumen 1 dan Dokumen 2) terlebih dahulu."
      );
      setErrorRetryable(false);
      return;
    }

    const totalSize = (fileDoc1?.size ?? 0) + (fileDoc2?.size ?? 0);
    if (totalSize > MAX_COMBINED_BYTES) {
      setErrorMsg(
        "Total ukuran gabungan Dokumen 1 dan Dokumen 2 melebihi batas 4 MB. Kompres berkas atau tempelkan teksnya."
      );
      setErrorRetryable(false);
      return;
    }

    setErrorMsg(null);
    setErrorRetryable(false);
    setIsComparing(true);

    try {
      const terms = customPii
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const safe1 = piiEnabled
        ? anonymizeIndonesianPii(textDoc1, terms).maskedText
        : textDoc1;
      const safe2 = piiEnabled
        ? anonymizeIndonesianPii(textDoc2, terms).maskedText
        : textDoc2;

      let res: Response;
      if (fileDoc1 || fileDoc2) {
        const fd = new FormData();
        if (fileDoc1) fd.append("fileDoc1", fileDoc1);
        else fd.append("textDoc1", safe1);
        if (fileDoc2) fd.append("fileDoc2", fileDoc2);
        else fd.append("textDoc2", safe2);
        fd.append("labelDoc1", labelDoc1);
        fd.append("labelDoc2", labelDoc2);
        fd.append("mode", mode);
        fd.append("focusInstruction", focusInstruction);
        fd.append("institution", institution);
        fd.append("moduleName", moduleName);
        if (subContextLabel) fd.append("subContext", subContextLabel);
        fd.append(
          "chiefCounselReview",
          String(institution === "perusahaan" && Boolean(chiefCounselReview))
        );
        fd.append("playbookRules", JSON.stringify(playbookRules));
        fd.append("customCorpus", JSON.stringify(customCorpus));
        res = await fetch("/api/compare", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/compare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            textDoc1: safe1,
            textDoc2: safe2,
            labelDoc1,
            labelDoc2,
            mode,
            focusInstruction,
            institution,
            moduleName,
            subContext: subContextLabel,
            chiefCounselReview:
              institution === "perusahaan" ? chiefCounselReview : false,
            playbookRules,
            customCorpus,
          }),
        });
      }

      const rawText = await res.text();
      let data: {
        result?: UniversalCompareResult;
        error?: string;
        retryable?: boolean;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {
          error: "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
          retryable: true,
        };
      }

      if (!res.ok || !data.result) {
        setErrorMsg(
          data.error || "Gagal membandingkan dokumen. Silakan coba kembali."
        );
        setErrorRetryable(data.retryable !== false);
        return;
      }

      setResult(data.result);
      setFilterChip("ALL");
      setPushedCalendar(false);
      onCompareCompleted(
        data.result.penilaian_utama,
        data.result.perbandingan_detail.length
      );

      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setTimeout(() => {
          resultRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 120);
      }
    } catch {
      setErrorMsg(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
      setErrorRetryable(true);
    } finally {
      setIsComparing(false);
    }
  };

  const filteredDetails = useMemo(() => {
    if (!result) return [];
    if (filterChip === "ALL") return result.perbandingan_detail;
    if (filterChip === "Bertentangan") {
      return result.perbandingan_detail.filter(
        (d) => d.jenis_temuan === "Bertentangan"
      );
    }
    return result.perbandingan_detail.filter(
      (d) => d.tingkat_dampak === filterChip
    );
  }, [result, filterChip]);

  const handlePushFollowUps = () => {
    if (
      !result ||
      !onPushDeadlinesToCalendar ||
      result.rekomendasi_tindak_lanjut.length === 0
    ) {
      return;
    }
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 14);
    const fallbackIso = defaultDate.toISOString().slice(0, 10);
    const cat: DeadlineCategory =
      mode === "analisis_berlawanan"
        ? "Batas Upaya Hukum"
        : mode === "revisi_versi"
          ? "Masa Kontrak"
          : "Kepatuhan Regulasi";

    onPushDeadlinesToCalendar(
      result.rekomendasi_tindak_lanjut.map((r) => ({
        title: `${r.tindakan} (${r.pic})`,
        category: cat,
        institution,
        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(r.target_tenggat)
          ? r.target_tenggat
          : fallbackIso,
        reminderDaysBefore: 3,
        notes: `Dari Perbandingan: ${result.judul_analisis}. Target: ${r.target_tenggat}.`,
        completed: false,
      }))
    );
    setPushedCalendar(true);
  };

  const samplePair = SAMPLE_COMPARE_PAIRS[institution];

  const [exportingFmt, setExportingFmt] = useState<"docx" | "pdf" | null>(null);
  const [exportNotice, setExportNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleExportCompare = async (fmt: "docx" | "pdf") => {
    if (!result || exportingFmt) return;
    setExportingFmt(fmt);
    setExportNotice(null);
    try {
      if (fmt === "docx") {
        await exportUniversalCompareDocx(result);
        setExportNotice({ type: "success", text: "Berkas Word (.docx) siap diunduh." });
      } else {
        await exportUniversalComparePdf(result);
        setExportNotice({ type: "success", text: "Berkas PDF (.pdf) siap diunduh." });
      }
    } catch (err) {
      console.error("[LexaNusa Compare Export]", err);
      setExportNotice({
        type: "error",
        text: "Berkas belum dapat diunduh. Silakan coba kembali.",
      });
    } finally {
      setExportingFmt(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Mode Selector + Sample Button */}
      <div className="rounded-xl border border-[#E5E5E3] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#18181B]">
              Bandingkan Dokumen 1 vs Dokumen 2
            </h2>
            <p className="mt-0.5 text-xs text-[#52525B]">
              Analisis perbedaan, kontradiksi, celah pengaturan, dan masukan
              hukum strategis lintas jenis berkas (maksimal gabungan 4 MB).
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSample}
            className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#111827] hover:bg-white"
          >
            {samplePair.buttonLabel}
          </button>
        </div>

        {/* 4 Comparison Modes */}
        <div className="flex flex-wrap gap-2">
          {COMPARE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeChange(m.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                mode === m.id
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#E5E5E3] bg-white text-[#52525B] hover:border-[#111827] hover:text-[#18181B]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Side-by-side Dokumen 1 & Dokumen 2 */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Dokumen 1 */}
          <div className="space-y-2.5 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={labelDoc1}
                onChange={(e) => setLabelDoc1(e.target.value)}
                aria-label="Label Dokumen 1"
                className="w-full rounded-md border border-[#E5E5E3] bg-white px-2.5 py-1 text-xs font-semibold text-[#18181B] focus:border-[#111827] focus:outline-none"
              />
              <input
                ref={file1Ref}
                type="file"
                accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFileDoc1(f);
                    setTextDoc1("");
                  }
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => file1Ref.current?.click()}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E5E5E3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:border-[#111827]"
              >
                <Upload className="h-3 w-3" strokeWidth={1.75} />
                Unggah
              </button>
            </div>

            {fileDoc1 ? (
              <div className="flex items-center justify-between rounded-lg border border-[#E5E5E3] bg-white px-3 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#18181B]">
                  <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {fileDoc1.name} ({(fileDoc1.size / 1024).toFixed(0)} KB)
                </span>
                <button
                  type="button"
                  onClick={() => setFileDoc1(null)}
                  className="text-[11px] font-medium text-[#991B1B] hover:underline"
                >
                  Hapus
                </button>
              </div>
            ) : (
              <textarea
                rows={7}
                value={textDoc1}
                onChange={(e) => setTextDoc1(e.target.value)}
                placeholder="Tempelkan teks Dokumen 1 di sini, atau klik Unggah (.pdf, .docx, .txt, .jpg, .png)..."
                className="w-full rounded-lg border border-[#E5E5E3] bg-white px-3 py-2 text-xs leading-relaxed text-[#18181B] focus:border-[#111827] focus:outline-none"
              />
            )}
          </div>

          {/* Dokumen 2 */}
          <div className="space-y-2.5 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={labelDoc2}
                onChange={(e) => setLabelDoc2(e.target.value)}
                aria-label="Label Dokumen 2"
                className="w-full rounded-md border border-[#E5E5E3] bg-white px-2.5 py-1 text-xs font-semibold text-[#18181B] focus:border-[#111827] focus:outline-none"
              />
              <input
                ref={file2Ref}
                type="file"
                accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFileDoc2(f);
                    setTextDoc2("");
                  }
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => file2Ref.current?.click()}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E5E5E3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:border-[#111827]"
              >
                <Upload className="h-3 w-3" strokeWidth={1.75} />
                Unggah
              </button>
            </div>

            {fileDoc2 ? (
              <div className="flex items-center justify-between rounded-lg border border-[#E5E5E3] bg-white px-3 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#18181B]">
                  <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {fileDoc2.name} ({(fileDoc2.size / 1024).toFixed(0)} KB)
                </span>
                <button
                  type="button"
                  onClick={() => setFileDoc2(null)}
                  className="text-[11px] font-medium text-[#991B1B] hover:underline"
                >
                  Hapus
                </button>
              </div>
            ) : (
              <textarea
                rows={7}
                value={textDoc2}
                onChange={(e) => setTextDoc2(e.target.value)}
                placeholder="Tempelkan teks Dokumen 2 di sini, atau klik Unggah (.pdf, .docx, .txt, .jpg, .png)..."
                className="w-full rounded-lg border border-[#E5E5E3] bg-white px-3 py-2 text-xs leading-relaxed text-[#18181B] focus:border-[#111827] focus:outline-none"
              />
            )}
          </div>
        </div>

        {/* Optional Focus Instruction with VN */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="text"
            value={focusInstruction}
            onChange={(e) => setFocusInstruction(e.target.value)}
            placeholder="Instruksi fokus analisis (opsional): mis. fokus cek pasal denda, tanggung jawab, dan batas waktu..."
            className="flex-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-xs text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
          />
          <VoiceNoteTrigger
            institution={institution}
            mode="auto"
            variant="compact"
            label="Rekam Fokus"
            onResult={(vn) =>
              setFocusInstruction(
                anonymizeIndonesianPii(vn.instruksi_rapi).maskedText
              )
            }
          />
        </div>

        <PiiAnonymizerBar
          enabled={piiEnabled}
          onToggle={setPiiEnabled}
          customTermsRaw={customPii}
          onChangeCustomTerms={setCustomPii}
          sampleTextForPreview={`${textDoc1}\n${textDoc2}`}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={isComparing}
            onClick={handleCompare}
            className="inline-flex items-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#1F2937] disabled:opacity-50"
          >
            {isComparing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                Menganalisis Perbandingan Dokumen...
              </>
            ) : (
              <>
                <GitCompareArrows className="h-4 w-4" strokeWidth={1.75} />
                Bandingkan &amp; Beri Masukan Hukum
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
            <div className="flex items-start gap-2">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <span>{errorMsg}</span>
            </div>
            {errorRetryable && (
              <button
                type="button"
                onClick={handleCompare}
                className="inline-flex items-center gap-1 rounded-md border border-[#991B1B] bg-white px-2.5 py-1 text-[11px] font-medium text-[#991B1B]"
              >
                <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                Coba Lagi
              </button>
            )}
          </div>
        )}
      </div>

      {/* Live Progress while Comparing */}
      {isComparing && (
        <LiveLegalProgress
          active={isComparing}
          variant="full"
          title="Sedang Membandingkan Pasal & Menemukan Celah Risiko..."
          stages={[
            "Mengamankan data sensitif pada kedua dokumen (UU PDP)",
            "Memetakan perbedaan klausul & perubahan substansi",
            "Menganalisis implikasi hukum & pasal terkait",
            "Menyusun matriks perbandingan & rekomendasi taktis",
          ]}
        />
      )}

      {/* Results Section */}
      {result && (
        <div ref={resultRef} className="space-y-4">
          {/* Executive Summary Card */}
          <div className="rounded-xl border border-[#E5E5E3] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-[#18181B]">
                    {result.judul_analisis}
                  </h3>
                  <span className="rounded-md border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-0.5 text-xs font-semibold text-[#18181B]">
                    {result.penilaian_utama}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#52525B]">
                  {result.ringkasan_eksekutif}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onSendToLegalMemo && (
                  <button
                    type="button"
                    onClick={() =>
                      onSendToLegalMemo(
                        `${result.ringkasan_eksekutif}\n\nMasukan Strategis:\n${result.masukan_strategis.join("\n- ")}`,
                        result.judul_analisis
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#111827]"
                  >
                    <Scale className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Kirim ke Legal Memo
                  </button>
                )}
                {onPushDeadlinesToCalendar &&
                  result.rekomendasi_tindak_lanjut.length > 0 && (
                    <button
                      type="button"
                      onClick={handlePushFollowUps}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#111827]"
                    >
                      {pushedCalendar ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-[#065F46]"
                            strokeWidth={2}
                          />
                          Terkirim ke Kalender
                        </>
                      ) : (
                        <>
                          <Calendar
                            className="h-3.5 w-3.5"
                            strokeWidth={1.75}
                          />
                          Kirim ke Kalender
                        </>
                      )}
                    </button>
                  )}
                <button
                  type="button"
                  disabled={exportingFmt !== null}
                  onClick={() => handleExportCompare("docx")}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8] disabled:opacity-50"
                >
                  {exportingFmt === "docx" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  {exportingFmt === "docx" ? "Menyiapkan..." : ".docx"}
                </button>
                <button
                  type="button"
                  disabled={exportingFmt !== null}
                  onClick={() => handleExportCompare("pdf")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  {exportingFmt === "pdf" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  {exportingFmt === "pdf" ? "Menyiapkan..." : ".pdf"}
                </button>
              </div>
            </div>

            {exportNotice && (
              <div
                role={exportNotice.type === "error" ? "alert" : "status"}
                className={`rounded-lg border px-3.5 py-2 text-xs ${
                  exportNotice.type === "error"
                    ? "border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]"
                    : "border-[#A7F3D0] bg-[#ECFDF5] font-medium text-[#047857]"
                }`}
              >
                {exportNotice.text}
              </div>
            )}

            {/* Strengths & Gaps Grid */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#18181B]">
                  Kekuatan {result.label_dok_1}
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#52525B]">
                  {result.kekuatan_dokumen_1.length > 0 ? (
                    result.kekuatan_dokumen_1.map((s, i) => <li key={i}>{s}</li>)
                  ) : (
                    <li>Tidak ada catatan khusus.</li>
                  )}
                </ul>
              </div>

              <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#18181B]">
                  Kekuatan {result.label_dok_2}
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#52525B]">
                  {result.kekuatan_dokumen_2.length > 0 ? (
                    result.kekuatan_dokumen_2.map((s, i) => <li key={i}>{s}</li>)
                  ) : (
                    <li>Tidak ada catatan khusus.</li>
                  )}
                </ul>
              </div>

              <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#92400E]">
                  Celah yang Belum Diatur
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#92400E]">
                  {result.celah_yang_belum_diatur.length > 0 ? (
                    result.celah_yang_belum_diatur.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))
                  ) : (
                    <li>Tidak teridentifikasi celah tambahan.</li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "Kritis", "Tinggi", "Bertentangan"] as const).map(
              (chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setFilterChip(chip)}
                  className={`rounded-lg border px-3 py-1 text-xs font-medium transition ${
                    filterChip === chip
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#E5E5E3] bg-white text-[#52525B] hover:border-[#111827]"
                  }`}
                >
                  {chip === "ALL"
                    ? `Semua (${result.perbandingan_detail.length})`
                    : chip}
                </button>
              )
            )}
          </div>

          {/* Editorial Comparison Cards */}
          <div className="space-y-3">
            {filteredDetails.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E5E5E3] bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#18181B]">
                    {item.bagian_atau_pasal}
                  </h4>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-[#E5E5E3] bg-[#F8F8F7] px-2 py-0.5 text-[11px] font-medium text-[#18181B]">
                      {item.jenis_temuan}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${IMPACT_BADGE[item.tingkat_dampak]}`}
                    >
                      Dampak {item.tingkat_dampak}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border-l-2 border-[#71717A] bg-[#F8F8F7] p-3">
                    <p className="text-[11px] font-semibold text-[#52525B]">
                      {result.label_dok_1}
                    </p>
                    <p className="mt-1 font-serif text-[13px] leading-relaxed text-[#18181B]">
                      {item.ringkasan_dok_1}
                    </p>
                  </div>
                  <div className="rounded-lg border-l-2 border-[#111827] bg-[#F8F8F7] p-3">
                    <p className="text-[11px] font-semibold text-[#18181B]">
                      {result.label_dok_2}
                    </p>
                    <p className="mt-1 font-serif text-[13px] leading-relaxed text-[#18181B]">
                      {item.ringkasan_dok_2}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="leading-relaxed text-[#52525B]">
                    <strong className="text-[#18181B]">
                      Analisis &amp; Masukan:
                    </strong>{" "}
                    {item.analisis_dan_masukan}
                  </p>
                  <p className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 leading-relaxed text-[#065F46]">
                    <strong>Rekomendasi Konkret:</strong>{" "}
                    {item.rekomendasi_konkret}
                  </p>
                </div>

                {item.sitasi.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.sitasi.map((cit, i) => (
                      <CitationPill
                        key={i}
                        citation={cit}
                        onClick={onInspectCitation}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Masukan Strategis & Sitasi Keseluruhan */}
          {(result.masukan_strategis.length > 0 ||
            result.daftar_sitasi.length > 0) && (
            <div className="rounded-xl border border-[#E5E5E3] bg-white p-5 space-y-4">
              {result.masukan_strategis.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#18181B]">
                    Masukan Strategis &amp; Langkah Selanjutnya
                  </h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#52525B]">
                    {result.masukan_strategis.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.daftar_sitasi.length > 0 && (
                <div className="border-t border-[#E5E5E3] pt-3">
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#18181B]">
                    Daftar Sitasi &amp; Sumber Hukum
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {result.daftar_sitasi.map((cit, i) => (
                      <CitationPill
                        key={i}
                        citation={cit}
                        onClick={onInspectCitation}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
