"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckSquare,
  Square,
} from "lucide-react";

interface TrainingModule {
  id: string;
  number: number;
  title: string;
  goal: string;
  tasks: string[];
  relatedDocId?: string;
  relatedDocLabel: string;
  riskNote: string;
}

const STAFF_MODULES: TrainingModule[] = [
  {
    id: "tm-1",
    number: 1,
    title: "Alur Dasar PKPU & Kepailitan (UU No. 37/2004)",
    goal: "Memahami perbedaan peran Pengurus (PKPU — menjaga kelangsungan usaha & perdamaian) dan Kurator (Kepailitan — mengurus & membereskan boedel).",
    tasks: [
      "Pahami batas 45 hari PKPU Sementara dan maksimal 270 hari kumulatif PKPU Tetap.",
      "Bedakan kreditur Separatis, Preferen, dan Konkuren.",
      "Catat tanggal putusan dan penetapan Hakim Pengawas sejak hari pertama.",
    ],
    relatedDocId: "kur-kesediaan-independensi",
    relatedDocLabel: "Surat Kesediaan & Independensi",
    riskNote:
      "Terlewatnya batas 270 hari PKPU berakibat debitor demi hukum dinyatakan pailit.",
  },
  {
    id: "tm-2",
    number: 2,
    title: "Persiapan Awal, Surat Pernyataan & Pengumuman",
    goal: "Menuntaskan administrasi pasca putusan tepat waktu agar tidak terjadi cacat formil pengumuman.",
    tasks: [
      "Siapkan Surat Tugas Tim dan Rencana Kerja Awal.",
      "Terbitkan pengumuman di 2 surat kabar harian dan Berita Negara RI.",
      "Kirim pemberitahuan tertulis ke Debitor, bank, BPN, dan instansi terkait.",
    ],
    relatedDocId: "kur-konsep-pengumuman",
    relatedDocLabel: "Konsep Pengumuman 2 Koran & BNRI",
    riskNote:
      "Kesalahan jadwal rapat atau alamat sekretariat pada pengumuman menimbulkan keberatan kreditur.",
  },
  {
    id: "tm-3",
    number: 3,
    title: "Administrasi Tagihan & Rapat Pencocokan Piutang",
    goal: "Memverifikasi tagihan secara objektif, terdokumentasi, dan bebas sengketa hitung.",
    tasks: [
      "Periksa legal standing & surat kuasa bermeterai setiap wakil kreditur.",
      "Cocokkan pokok, bunga, denda, dan bukti akta jaminan kebendaan.",
      "Susun DPS, catat bantahan dalam risalah, lalu finalisasi DPT bersama Hakim Pengawas.",
    ],
    relatedDocId: "kur-dpt",
    relatedDocLabel: "Daftar Piutang Tetap (DPT)",
    riskNote:
      "Pengakuan tagihan tanpa bukti asli atau keliru mengklasifikasi hak separatis dapat memicu gugatan renvoi.",
  },
  {
    id: "tm-4",
    number: 4,
    title: "Pendampingan Rencana Perdamaian & Voting Kreditur",
    goal: "Memastikan proses pemungutan suara rencana perdamaian berlangsung transparan dan sah secara hukum.",
    tasks: [
      "Distribusikan draf proposal perdamaian sebelum rapat pembahasan.",
      "Hitung kuorum kehadiran dan suara setuju (>1/2 jumlah kreditur & >=2/3 nilai piutang) secara terpisah untuk Separatis dan Konkuren.",
      "Susun Berita Acara Voting dan Laporan Pengurus untuk sidang homologasi.",
    ],
    relatedDocId: "kur-ba-voting",
    relatedDocLabel: "Berita Acara Voting Kreditur",
    riskNote:
      "Kekeliruan hitung kuorum Pasal 281 dapat mengakibatkan putusan homologasi dibatalkan pada tingkat kasasi.",
  },
  {
    id: "tm-5",
    number: 5,
    title: "Inventarisasi, Penyegelan & Appraisal Boedel Pailit",
    goal: "Mengamankan seluruh aset debitor pailit secara fisik dan hukum agar tidak berpindah tangan.",
    tasks: [
      "Lakukan kunjungan lapangan, pencatatan, foto kondisi, dan penyegelan aset.",
      "Validasi sertifikat asli (SHM/SHGB/BPKB) serta status hak tanggungan/fidusia.",
      "Ajukan penunjukan KJPP independen untuk nilai pasar dan nilai likuidasi.",
    ],
    relatedDocId: "kur-ba-inventarisasi",
    relatedDocLabel: "Berita Acara Inventarisasi & Penyegelan",
    riskNote:
      "Keterlambatan pengamanan aset membuka celah pengalihan atau penyusutan nilai boedel.",
  },
  {
    id: "tm-6",
    number: 6,
    title: "Pelaksanaan Lelang & Penanganan Lelang Gagal",
    goal: "Mengelola eksekusi lelang KPKNL serta langkah hukum strategis saat lelang tidak laku (Lelang Gagal).",
    tasks: [
      "Terbitkan pengumuman lelang sesuai ketentuan dan verifikasi risalah KPKNL.",
      "Apabila terjadi Lelang Gagal (Tidak Ada Peminat), susun Berita Acara Evaluasi penyebabnya.",
      "Ajukan penetapan Hakim Pengawas untuk penyesuaian nilai limit atau penjualan di bawah tangan.",
    ],
    relatedDocId: "kur-ba-lelang",
    relatedDocLabel: "Berita Acara Lelang / Lelang Gagal",
    riskNote:
      "Penjualan di bawah tangan tanpa penetapan tertulis Hakim Pengawas melanggar Pasal 185 ayat (2) UU 37/2004.",
  },
  {
    id: "tm-7",
    number: 7,
    title: "Daftar Pembagian, Laporan Berkala & Penutupan Perkara",
    goal: "Menjalankan distribusi hasil pemberesan secara adil dan menutup perkara dengan LPJ lengkap.",
    tasks: [
      "Sampaikan Laporan Berkala setiap 3 bulan (Pasal 74 UU 37/2004) tanpa terlewat.",
      "Susun Daftar Pembagian sesuai urutan preferensi, biaya kepailitan, dan pari passu pro rata parte.",
      "Terbitkan LPJ Kurator dan Pengumuman Berakhirnya Kepailitan.",
    ],
    relatedDocId: "kur-daftar-pembagian",
    relatedDocLabel: "Daftar Pembagian Boedel",
    riskNote:
      "Kelalaian menyerahkan laporan 3 bulanan menjadi catatan serius dalam pengawasan Hakim Pengawas.",
  },
  {
    id: "tm-8",
    number: 8,
    title: "Tata Kelola Arsip, Etika, Perlindungan Data & Verifikasi Regulasi",
    goal: "Menjaga integritas tim, kerahasiaan data pribadi, serta akurasi dasar hukum setiap surat.",
    tasks: [
      "Pastikan penyamaran data pribadi aktif saat memproses data KTP/NPWP/rekening pihak ketiga.",
      "Periksa silang status keberlakuan setiap pasal melalui portal JDIH resmi sebelum surat dikirim.",
      "Arsipkan seluruh korespondensi, bukti transfer, dan tanda terima pada 10 Register Perkara.",
    ],
    relatedDocId: "kur-laporan-triwulanan",
    relatedDocLabel: "Laporan Berkala Kurator",
    riskNote:
      "Kebocoran data pribadi kreditur/debitor melanggar UU No. 27/2022 tentang Pelindungan Data Pribadi.",
  },
];

const STORAGE_KEY = "lexanusa_staff_training_v1";

interface StaffTrainingGuideProps {
  onJumpToDraftDoc?: (docId: string) => void;
}

export function StaffTrainingGuide({
  onJumpToDraftDoc,
}: StaffTrainingGuideProps) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setChecked(JSON.parse(raw) as Record<string, boolean>);
    } catch {
      // ignore
    }
  }, []);

  const toggleTask = (key: string) => {
    setChecked((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const totalTasks = STAFF_MODULES.reduce((s, m) => s + m.tasks.length, 0);
  const completedTasks = Object.values(checked).filter(Boolean).length;
  const pct = Math.round((completedTasks / Math.max(1, totalTasks)) * 100);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#DCE4EF] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.8} />
              <h2 className="text-base font-semibold text-[#0B2545]">
                8 Modul Panduan Kerja Associate &amp; Staf Kurator / Pengurus
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#475569]">
              Panduan operasional ringkas beserta daftar periksa tugas harian
              tim di lapangan dan Pengadilan Niaga.
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              Progres Pelatihan: {completedTasks} / {totalTasks} ({pct}%)
            </p>
            <div className="mt-1.5 h-2 w-44 overflow-hidden rounded-full bg-[#EFF6FF]">
              <div
                className="h-full rounded-full bg-[#1D4ED8] transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {STAFF_MODULES.map((mod) => (
          <div
            key={mod.id}
            className="flex flex-col justify-between rounded-xl border border-[#DCE4EF] bg-white p-5 space-y-3"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-xs font-bold text-[#1D4ED8]">
                  {mod.number}
                </span>
                <h3 className="text-sm font-semibold text-[#0B2545]">
                  {mod.title}
                </h3>
              </div>

              <p className="text-xs leading-relaxed text-[#475569]">
                {mod.goal}
              </p>

              <div className="space-y-1.5 pt-1">
                {mod.tasks.map((task, idx) => {
                  const key = `${mod.id}-${idx}`;
                  const done = Boolean(checked[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleTask(key)}
                      className="flex w-full items-start gap-2 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-2.5 py-2 text-left text-xs transition hover:border-[#1D4ED8]"
                    >
                      {done ? (
                        <CheckSquare
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]"
                          strokeWidth={2}
                        />
                      ) : (
                        <Square
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748B]"
                          strokeWidth={1.75}
                        />
                      )}
                      <span
                        className={
                          done ? "text-[#64748B] line-through" : "text-[#0B2545]"
                        }
                      >
                        {task}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-start gap-1.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[11px] text-[#92400E]">
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  strokeWidth={1.75}
                />
                <span>
                  <strong>Catatan Risiko:</strong> {mod.riskNote}
                </span>
              </div>
            </div>

            {mod.relatedDocId && onJumpToDraftDoc && (
              <div className="border-t border-[#DCE4EF] pt-3">
                <button
                  type="button"
                  onClick={() => onJumpToDraftDoc(mod.relatedDocId!)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  Susun Berkas Terkait: {mod.relatedDocLabel}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
