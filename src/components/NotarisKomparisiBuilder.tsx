"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  FileSignature,
  PenLine,
  Plus,
  Trash2,
  UserCheck,
} from "lucide-react";

type PenghadapType =
  | "perorangan_lajang"
  | "perorangan_kawin_persetujuan"
  | "perorangan_pisah_harta"
  | "direksi_pt"
  | "sekutu_cv"
  | "pengurus_yayasan"
  | "penerima_kuasa";

interface PenghadapEntry {
  id: string;
  pihakLabel: string;
  jenis: PenghadapType;
  nama: string;
  tempatLahir: string;
  tanggalLahir: string;
  pekerjaan: string;
  alamat: string;
  nik: string;
  // Conditional fields
  namaPasangan: string;
  nikPasangan: string;
  infoPisahHarta: string;
  namaBadan: string;
  kedudukanBadan: string;
  jabatan: string;
  infoAktaBadan: string;
  persetujuanOrgan: "tanpa" | "komisaris" | "rups";
  namaPemberiKuasa: string;
  infoAktaKuasa: string;
}

const JENIS_OPTIONS: { id: PenghadapType; label: string; hint: string }[] = [
  {
    id: "perorangan_lajang",
    label: "Perorangan (Belum Kawin / Duda / Janda)",
    hint: "Bertindak untuk diri sendiri tanpa persetujuan pasangan.",
  },
  {
    id: "perorangan_kawin_persetujuan",
    label: "Perorangan Kawin (dengan Persetujuan Pasangan)",
    hint: "Wajib persetujuan suami/istri untuk harta bersama (UU Perkawinan).",
  },
  {
    id: "perorangan_pisah_harta",
    label: "Perorangan Kawin (Perjanjian Pisah Harta)",
    hint: "Mencantumkan nomor & tanggal Akta Perjanjian Kawin / pencatatan.",
  },
  {
    id: "direksi_pt",
    label: "Direksi Perseroan Terbatas (PT)",
    hint: "Mewakili PT berdasarkan Anggaran Dasar & persetujuan Komisaris/RUPS.",
  },
  {
    id: "sekutu_cv",
    label: "Sekutu Pengurus CV / Firma",
    hint: "Mewakili Persekutuan Komanditer atau Firma sesuai akta pendirian.",
  },
  {
    id: "pengurus_yayasan",
    label: "Pengurus Yayasan / Perkumpulan",
    hint: "Mewakili Yayasan/Perkumpulan berdasarkan akta & pengesahan AHU.",
  },
  {
    id: "penerima_kuasa",
    label: "Penerima Kuasa (Berdasarkan Akta Kuasa)",
    hint: "Bertindak selaku kuasa berdasarkan akta kuasa otentik/di bawah tangan.",
  },
];

function createEmptyParty(index: number): PenghadapEntry {
  const roman = ["PERTAMA", "KEDUA", "KETIGA", "KEEMPAT", "KELIMA"];
  return {
    id: `party-${Date.now()}-${index}`,
    pihakLabel: `PIHAK ${roman[index] ?? index + 1}`,
    jenis: index === 0 ? "perorangan_kawin_persetujuan" : "direksi_pt",
    nama: "",
    tempatLahir: "",
    tanggalLahir: "",
    pekerjaan: "",
    alamat: "",
    nik: "",
    namaPasangan: "",
    nikPasangan: "",
    infoPisahHarta: "",
    namaBadan: "",
    kedudukanBadan: "",
    jabatan: index === 1 ? "Direktur Utama" : "Direktur",
    infoAktaBadan: "",
    persetujuanOrgan: "tanpa",
    namaPemberiKuasa: "",
    infoAktaKuasa: "",
  };
}

function v(val: string, placeholder: string): string {
  return val.trim() ? val.trim() : `[${placeholder}]`;
}

function buildPartyParagraph(p: PenghadapEntry, idx: number): string {
  const num = idx + 1;
  const identitasDasar = `Tuan/Nyonya ${v(p.nama, "NAMA LENGKAP PENGHADAP")}, lahir di ${v(p.tempatLahir, "Kota Lahir")}, pada tanggal ${v(p.tanggalLahir, "Tanggal Bulan Tahun")}, Warga Negara Indonesia, ${v(p.pekerjaan, "Pekerjaan")}, bertempat tinggal di ${v(p.alamat, "Alamat Lengkap sesuai KTP")}, pemegang Kartu Tanda Penduduk dengan Nomor Induk Kependudukan (NIK) ${v(p.nik, "16 Digit NIK")}`;

  let kapasitas = "";

  switch (p.jenis) {
    case "perorangan_lajang":
      kapasitas = `— menurut keterangannya dalam melakukan tindakan hukum dalam akta ini bertindak untuk dirinya sendiri dan menyatakan tidak sedang terikat dalam suatu perkawinan yang sah;`;
      break;
    case "perorangan_kawin_persetujuan":
      kapasitas = `— menurut keterangannya dalam melakukan tindakan hukum dalam akta ini bertindak untuk dirinya sendiri, dan untuk itu telah mendapat persetujuan dari suami/istrinya yang sah, yaitu Tuan/Nyonya ${v(p.namaPasangan, "Nama Suami/Istri")}, pemegang NIK ${v(p.nikPasangan, "NIK Pasangan")}, yang turut hadir di hadapan saya, Notaris/PPAT, serta ikut menandatangani akta ini sebagai tanda persetujuannya;`;
      break;
    case "perorangan_pisah_harta":
      kapasitas = `— menurut keterangannya dalam melakukan tindakan hukum dalam akta ini bertindak untuk dirinya sendiri, dengan ketentuan bahwa antara penghadap dengan suami/istrinya telah dibuat perjanjian pemisahan harta kekayaan sebagaimana ternyata dalam Akta Perjanjian Kawin ${v(p.infoPisahHarta, "Nomor, Tanggal, Nama Notaris & Bukti Pencatatan Dukcapil/KUA")}, sehingga untuk tindakan hukum ini tidak diperlukan persetujuan suami/istrinya;`;
      break;
    case "direksi_pt": {
      const organClause =
        p.persetujuanOrgan === "komisaris"
          ? ` dan untuk melakukan tindakan hukum dalam akta ini telah memperoleh persetujuan tertulis dari Dewan Komisaris Perseroan sebagaimana ternyata dalam Surat Persetujuan Dewan Komisaris tertanggal [Tanggal Surat Persetujuan]`
          : p.persetujuanOrgan === "rups"
            ? ` dan untuk melakukan tindakan hukum dalam akta ini telah memperoleh persetujuan Rapat Umum Pemegang Saham (RUPS) Perseroan sesuai Pasal 102 UU No. 40 Tahun 2007 sebagaimana ternyata dalam Risalah/Keputusan Sirkuler RUPS tertanggal [Tanggal RUPS]`
            : ` dan karenanya sah bertindak mewakili Direksi dari dan oleh karena itu untuk dan atas nama Perseroan tersebut`;
      kapasitas = `— menurut keterangannya dalam hal ini bertindak dalam jabatannya selaku ${v(p.jabatan, "Direktur Utama / Direktur")} dari dan oleh karena itu untuk dan atas nama perseroan terbatas ${v(p.namaBadan, "PT Nama Perseroan")}, berkedudukan di ${v(p.kedudukanBadan, "Kota Kedudukan")}, yang anggaran dasarnya beserta perubahannya dimuat dalam ${v(p.infoAktaBadan, "Akta Pendirian/Perubahan Nomor, Tanggal, Notaris & SK Kemenkum AHU")}${organClause};`;
      break;
    }
    case "sekutu_cv":
      kapasitas = `— menurut keterangannya dalam hal ini bertindak dalam jabatannya selaku ${v(p.jabatan || "Sekutu Pengurus / Direktur", "Sekutu Pengurus")} dari dan oleh karena itu untuk dan atas nama persekutuan komanditer/firma ${v(p.namaBadan, "CV / Firma Nama Badan Usaha")}, berkedudukan di ${v(p.kedudukanBadan, "Kota Kedudukan")}, sebagaimana ternyata dalam ${v(p.infoAktaBadan, "Akta Pendirian Nomor, Tanggal, Notaris & Surat Keterangan Terdaftar SABU Kemenkum")};`;
      break;
    case "pengurus_yayasan":
      kapasitas = `— menurut keterangannya dalam hal ini bertindak dalam jabatannya selaku ${v(p.jabatan || "Ketua Pengurus", "Ketua / Pengurus")} dari dan oleh karena itu untuk dan atas nama ${v(p.namaBadan, "Yayasan / Perkumpulan Nama Lembaga")}, berkedudukan di ${v(p.kedudukanBadan, "Kota Kedudukan")}, yang anggaran dasarnya dimuat dalam ${v(p.infoAktaBadan, "Akta Pendirian Nomor, Tanggal, Notaris & SK Pengesahan Kemenkum AHU")}, serta telah mendapat persetujuan Pembina apabila disyaratkan Anggaran Dasar;`;
      break;
    case "penerima_kuasa":
      kapasitas = `— menurut keterangannya dalam hal ini bertindak berdasarkan kuasa dari dan oleh karena itu untuk dan atas nama ${v(p.namaPemberiKuasa, "Nama Lengkap Pemberi Kuasa")}, sebagaimana ternyata dalam ${v(p.infoAktaKuasa, "Akta Kuasa Nomor, Tanggal, Nama Notaris / Surat Kuasa Khusus yang telah dilegalisasi")};`;
      break;
  }

  return `${num}. ${identitasDasar};\n   ${kapasitas}\n   — selanjutnya dalam akta ini disebut sebagai "${p.pihakLabel || `PIHAK ${num}`}".`;
}

interface NotarisKomparisiBuilderProps {
  onSendToDraft?: (komparisiText: string) => void;
}

export function NotarisKomparisiBuilder({
  onSendToDraft,
}: NotarisKomparisiBuilderProps) {
  const [parties, setParties] = useState<PenghadapEntry[]>([
    createEmptyParty(0),
    createEmptyParty(1),
  ]);
  const [copied, setCopied] = useState(false);

  const updateParty = (id: string, patch: Partial<PenghadapEntry>) => {
    setParties((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const addParty = () => {
    setParties((prev) => [...prev, createEmptyParty(prev.length)]);
  };

  const removeParty = (id: string) => {
    setParties((prev) => (prev.length > 1 ? prev.filter((p) => p.id !== id) : prev));
  };

  const loadSample = () => {
    setParties([
      {
        id: "sample-1",
        pihakLabel: "PIHAK PERTAMA (PENJUAL)",
        jenis: "perorangan_kawin_persetujuan",
        nama: "Budi Santoso",
        tempatLahir: "Surabaya",
        tanggalLahir: "14 Mei 1978",
        pekerjaan: "Wiraswasta",
        alamat: "Jalan Dharmahusada Indah Blok B-12, Kota Surabaya",
        nik: "3578011405780001",
        namaPasangan: "Rina Wijaya",
        nikPasangan: "3578015208800002",
        infoPisahHarta: "",
        namaBadan: "",
        kedudukanBadan: "",
        jabatan: "",
        infoAktaBadan: "",
        persetujuanOrgan: "tanpa",
        namaPemberiKuasa: "",
        infoAktaKuasa: "",
      },
      {
        id: "sample-2",
        pihakLabel: "PIHAK KEDUA (PEMBELI)",
        jenis: "direksi_pt",
        nama: "Hendra Kusuma",
        tempatLahir: "Jakarta",
        tanggalLahir: "22 November 1983",
        pekerjaan: "Direktur Utama",
        alamat: "Jalan Kemang Raya Nomor 45, Jakarta Selatan",
        nik: "3174012211830004",
        namaPasangan: "",
        nikPasangan: "",
        infoPisahHarta: "",
        namaBadan: "PT Graha Properti Nusantara",
        kedudukanBadan: "Jakarta Selatan",
        jabatan: "Direktur Utama",
        infoAktaBadan:
          "Akta Pendirian Nomor 12 tanggal 10 Januari 2020 dibuat di hadapan Notaris di Jakarta dan disahkan melalui SK Kemenkum RI",
        persetujuanOrgan: "komisaris",
        namaPemberiKuasa: "",
        infoAktaKuasa: "",
      },
    ]);
  };

  const generatedKomparisi = useMemo(() => {
    const header = `KONSEP KOMPARISI PENGHADAP (UNTUK DITELAAH NOTARIS / PPAT)\n\nMenghadap kepada saya, [Nama Lengkap & Gelar Notaris/PPAT], Notaris/PPAT di [Kabupaten/Kota Wilayah Kerja], dengan dihadiri oleh saksi-saksi yang saya kenal dan akan disebutkan pada bagian akhir akta ini:\n`;
    const body = parties.map((p, i) => buildPartyParagraph(p, i)).join("\n\n");
    const footer = `\n\nPara penghadap telah saya, Notaris/PPAT, kenal berdasarkan kartu identitasnya yang diperlihatkan kepada saya.\nPara penghadap bertindak sebagaimana tersebut di atas terlebih dahulu menerangkan sebagai berikut:`;
    return `${header}\n${body}${footer}`;
  }, [parties]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedKomparisi);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#DCE4EF] bg-white p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]">
            <UserCheck className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#0B2545]">
              Generator Komparisi Otomatis (7 Jenis Penghadap)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              Susun susunan komparisi baku sesuai Pasal 38 UUJN secara cepat untuk
              perorangan, persetujuan pasangan, pisah harta, Direksi PT, CV, Yayasan,
              maupun Penerima Kuasa.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadSample}
            className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
          >
            Muat Contoh 2 Pihak
          </button>
          <button
            type="button"
            onClick={addParty}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
            Tambah Penghadap
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Party Builders */}
        <div className="space-y-4 lg:col-span-6">
          {parties.map((p, idx) => (
            <div
              key={p.id}
              className="space-y-3 rounded-xl border border-[#DCE4EF] bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#DCE4EF] pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#0B2545] text-xs font-semibold text-white">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={p.pihakLabel}
                    onChange={(e) =>
                      updateParty(p.id, { pihakLabel: e.target.value })
                    }
                    className="rounded border border-transparent px-1.5 py-0.5 text-xs font-semibold text-[#0B2545] hover:border-[#DCE4EF] focus:border-[#1D4ED8] focus:outline-none"
                    placeholder="PIHAK PERTAMA"
                  />
                </div>
                {parties.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeParty(p.id)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[#BE123C] hover:bg-[#FFF1F2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Hapus
                  </button>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                  Kapasitas / Jenis Penghadap
                </label>
                <select
                  value={p.jenis}
                  onChange={(e) =>
                    updateParty(p.id, {
                      jenis: e.target.value as PenghadapType,
                    })
                  }
                  className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                >
                  {JENIS_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  {JENIS_OPTIONS.find((o) => o.id === p.jenis)?.hint}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                    Nama Lengkap Penghadap
                  </label>
                  <input
                    type="text"
                    value={p.nama}
                    onChange={(e) => updateParty(p.id, { nama: e.target.value })}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                    NIK (16 Digit)
                  </label>
                  <input
                    type="text"
                    value={p.nik}
                    onChange={(e) => updateParty(p.id, { nik: e.target.value })}
                    placeholder="3578xxxxxxxxxxxx"
                    className="w-full rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                    Tempat Lahir
                  </label>
                  <input
                    type="text"
                    value={p.tempatLahir}
                    onChange={(e) =>
                      updateParty(p.id, { tempatLahir: e.target.value })
                    }
                    placeholder="Surabaya"
                    className="w-full rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                    Tanggal Lahir
                  </label>
                  <input
                    type="text"
                    value={p.tanggalLahir}
                    onChange={(e) =>
                      updateParty(p.id, { tanggalLahir: e.target.value })
                    }
                    placeholder="14 Mei 1978"
                    className="w-full rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                    Pekerjaan
                  </label>
                  <input
                    type="text"
                    value={p.pekerjaan}
                    onChange={(e) =>
                      updateParty(p.id, { pekerjaan: e.target.value })
                    }
                    placeholder="Wiraswasta / Direktur"
                    className="w-full rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                    Alamat KTP
                  </label>
                  <input
                    type="text"
                    value={p.alamat}
                    onChange={(e) =>
                      updateParty(p.id, { alamat: e.target.value })
                    }
                    placeholder="Jalan ..., Kota ..."
                    className="w-full rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              {/* Conditional Fields */}
              {p.jenis === "perorangan_kawin_persetujuan" && (
                <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                      Nama Suami / Istri (Pemberi Persetujuan)
                    </label>
                    <input
                      type="text"
                      value={p.namaPasangan}
                      onChange={(e) =>
                        updateParty(p.id, { namaPasangan: e.target.value })
                      }
                      placeholder="Nama pasangan"
                      className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                      NIK Suami / Istri
                    </label>
                    <input
                      type="text"
                      value={p.nikPasangan}
                      onChange={(e) =>
                        updateParty(p.id, { nikPasangan: e.target.value })
                      }
                      placeholder="NIK pasangan"
                      className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {p.jenis === "perorangan_pisah_harta" && (
                <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3">
                  <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                    Nomor, Tanggal &amp; Notaris Akta Perjanjian Kawin (Pisah Harta)
                  </label>
                  <input
                    type="text"
                    value={p.infoPisahHarta}
                    onChange={(e) =>
                      updateParty(p.id, { infoPisahHarta: e.target.value })
                    }
                    placeholder="Nomor 05 tanggal 10 Maret 2019, Notaris ..., tercatat di Dukcapil"
                    className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              )}

              {(p.jenis === "direksi_pt" ||
                p.jenis === "sekutu_cv" ||
                p.jenis === "pengurus_yayasan") && (
                <div className="space-y-2.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                        Nama Badan Hukum / Usaha
                      </label>
                      <input
                        type="text"
                        value={p.namaBadan}
                        onChange={(e) =>
                          updateParty(p.id, { namaBadan: e.target.value })
                        }
                        placeholder="PT / CV / Yayasan ..."
                        className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                        Kota Kedudukan
                      </label>
                      <input
                        type="text"
                        value={p.kedudukanBadan}
                        onChange={(e) =>
                          updateParty(p.id, { kedudukanBadan: e.target.value })
                        }
                        placeholder="Jakarta Selatan"
                        className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                        Jabatan Penghadap
                      </label>
                      <input
                        type="text"
                        value={p.jabatan}
                        onChange={(e) =>
                          updateParty(p.id, { jabatan: e.target.value })
                        }
                        placeholder="Direktur Utama / Sekutu Pengurus / Ketua"
                        className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    {p.jenis === "direksi_pt" && (
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                          Persetujuan Organ PT
                        </label>
                        <select
                          value={p.persetujuanOrgan}
                          onChange={(e) =>
                            updateParty(p.id, {
                              persetujuanOrgan: e.target.value as
                                | "tanpa"
                                | "komisaris"
                                | "rups",
                            })
                          }
                          className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                        >
                          <option value="tanpa">Kewenangan Langsung Direksi</option>
                          <option value="komisaris">
                            Dengan Persetujuan Dewan Komisaris
                          </option>
                          <option value="rups">
                            Dengan Persetujuan RUPS (Pasal 102 UU PT)
                          </option>
                        </select>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                      Rujukan Akta Pendirian/Perubahan &amp; SK AHU
                    </label>
                    <input
                      type="text"
                      value={p.infoAktaBadan}
                      onChange={(e) =>
                        updateParty(p.id, { infoAktaBadan: e.target.value })
                      }
                      placeholder="Akta No. ... tanggal ..., Notaris ..., SK Kemenkum AHU-..."
                      className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {p.jenis === "penerima_kuasa" && (
                <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                      Nama Pemberi Kuasa
                    </label>
                    <input
                      type="text"
                      value={p.namaPemberiKuasa}
                      onChange={(e) =>
                        updateParty(p.id, { namaPemberiKuasa: e.target.value })
                      }
                      placeholder="Nama Pemberi Kuasa"
                      className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#1D4ED8]">
                      Rujukan Akta / Surat Kuasa
                    </label>
                    <input
                      type="text"
                      value={p.infoAktaKuasa}
                      onChange={(e) =>
                        updateParty(p.id, { infoAktaKuasa: e.target.value })
                      }
                      placeholder="Akta Kuasa No. ... tanggal ..."
                      className="w-full rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right: Live Newsreader Serif Preview */}
        <div className="lg:col-span-6">
          <div className="sticky top-20 space-y-3 rounded-xl border border-[#DCE4EF] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE4EF] pb-3">
              <div className="flex items-center gap-2">
                <FileSignature
                  className="h-4 w-4 text-[#1D4ED8]"
                  strokeWidth={1.75}
                />
                <h3 className="text-sm font-semibold text-[#0B2545]">
                  Pratinjau Komparisi Akta
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#047857]" strokeWidth={2} />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Salin Komparisi
                    </>
                  )}
                </button>
                {onSendToDraft && (
                  <button
                    type="button"
                    onClick={() => onSendToDraft(generatedKomparisi)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Gunakan di Studio Draf
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[#E5E5E3] bg-[#FDFDFC] p-5">
              <pre className="font-legal-serif whitespace-pre-wrap text-[14px] leading-relaxed text-[#18181B]">
                {generatedKomparisi}
              </pre>
            </div>

            <p className="text-[11px] leading-relaxed text-[#64748B]">
              Catatan: Pastikan identitas asli (KTP, Akta Nikah/Pisah Harta, Anggaran
              Dasar terbaru, dan SK Kemenkum AHU) telah diverifikasi langsung oleh
              Notaris/PPAT sebelum pembacaan dan penandatanganan minuta akta.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
