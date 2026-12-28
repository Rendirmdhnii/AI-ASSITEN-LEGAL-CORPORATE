"use client";

import React, { useEffect, useState } from "react";
import {
  Calendar,
  Check,
  Download,
  Plus,
  Receipt,
  Trash2,
  Users,
} from "lucide-react";
import { LegalInvoiceBuilder } from "@/components/LegalInvoiceBuilder";
import { SlidingPillTabs } from "@/components/motion/SlidingPillTabs";
import { exportDeadlinesIcs } from "@/lib/exporters";
import type { InstitutionType, LegalDeadlineItem } from "@/types/legal";

export interface TeamPractitioner {
  id: string;
  name: string;
  role: string;
  licenseNumber: string;
  email: string;
  initials: string;
}

export interface PracticeAgendaItem {
  id: string;
  type:
    | "Sidang Pengadilan"
    | "Rapat Kreditur"
    | "Mediasi"
    | "Rapat Internal"
    | "Tenggat Permohonan";
  date: string;
  time: string;
  location: string;
  matter: string;
  picName: string;
  notes: string;
}

const TEAM_STORAGE_KEY = "lexanusa_team_roster_v1";
const ACTIVE_PIC_KEY = "lexanusa_active_pic_v1";
const AGENDA_STORAGE_KEY = "lexanusa_practice_agenda_v1";

const ROLE_OPTIONS = [
  "Managing Partner",
  "Advokat Senior",
  "Notaris / PPAT",
  "Notaris Pengganti",
  "Staf Minuta",
  "Staf AHU / OSS",
  "Staf Lapangan BPN",
  "Admin Keuangan",
  "Kurator",
  "Pengurus PKPU",
  "Associate",
  "Staf Paralegal",
];

const AGENDA_TYPES: PracticeAgendaItem["type"][] = [
  "Sidang Pengadilan",
  "Rapat Kreditur",
  "Mediasi",
  "Rapat Internal",
  "Tenggat Permohonan",
];

function computeInitials(name: string): string {
  const parts = name
    .replace(/,.*$/, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "LN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface PracticeOpsPanelProps {
  institution: InstitutionType;
}

export function PracticeOpsPanel({ institution }: PracticeOpsPanelProps) {
  const [tab, setTab] = useState<"team" | "agenda" | "invoice">("team");

  // Team Roster State (6+ practitioners)
  const [team, setTeam] = useState<TeamPractitioner[]>([]);
  const [activePicId, setActivePicId] = useState<string>("");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState(
    institution === "kurator_pkpu"
      ? "Kurator"
      : institution === "notaris_ppat"
        ? "Notaris / PPAT"
        : "Advokat Senior"
  );
  const [newLicense, setNewLicense] = useState("");
  const [newEmail, setNewEmail] = useState("");

  // Agenda State
  const [agendas, setAgendas] = useState<PracticeAgendaItem[]>([]);
  const [agType, setAgType] =
    useState<PracticeAgendaItem["type"]>("Sidang Pengadilan");
  const [agDate, setAgDate] = useState(new Date().toISOString().slice(0, 10));
  const [agTime, setAgTime] = useState("09:30");
  const [agLocation, setAgLocation] = useState("");
  const [agMatter, setAgMatter] = useState("");
  const [agPic, setAgPic] = useState("");
  const [agNotes, setAgNotes] = useState("");
  const [icsMsg, setIcsMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const rawTeam = window.localStorage.getItem(TEAM_STORAGE_KEY);
      if (rawTeam) {
        const parsed = JSON.parse(rawTeam) as TeamPractitioner[];
        setTeam(parsed);
        const savedPic = window.localStorage.getItem(ACTIVE_PIC_KEY);
        if (savedPic && parsed.some((p) => p.id === savedPic)) {
          setActivePicId(savedPic);
        } else if (parsed[0]) {
          setActivePicId(parsed[0].id);
        }
      }
      const rawAgenda = window.localStorage.getItem(AGENDA_STORAGE_KEY);
      if (rawAgenda) setAgendas(JSON.parse(rawAgenda) as PracticeAgendaItem[]);
    } catch {
      // ignore
    }
  }, []);

  const persistTeam = (next: TeamPractitioner[], nextActiveId?: string) => {
    setTeam(next);
    const resolvedActive = nextActiveId ?? activePicId;
    setActivePicId(resolvedActive);
    try {
      window.localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(next));
      window.localStorage.setItem(ACTIVE_PIC_KEY, resolvedActive);
    } catch {
      // ignore
    }
  };

  const persistAgendas = (next: PracticeAgendaItem[]) => {
    setAgendas(next);
    try {
      window.localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const activePic = team.find((t) => t.id === activePicId) ?? team[0];

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const member: TeamPractitioner = {
      id: `TM-${Date.now()}`,
      name: newName.trim(),
      role: newRole,
      licenseNumber: newLicense.trim(),
      email: newEmail.trim(),
      initials: computeInitials(newName),
    };
    const next = [...team, member];
    persistTeam(next, activePicId || member.id);
    setNewName("");
    setNewLicense("");
    setNewEmail("");
  };

  const handleAddAgenda = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agMatter.trim()) return;
    const item: PracticeAgendaItem = {
      id: `AG-${Date.now()}`,
      type: agType,
      date: agDate,
      time: agTime,
      location: agLocation.trim() || "Pengadilan / Ruang Rapat",
      matter: agMatter.trim(),
      picName: agPic.trim() || activePic?.name || "Tim Praktisi",
      notes: agNotes.trim(),
    };
    persistAgendas([item, ...agendas]);
    setAgMatter("");
    setAgLocation("");
    setAgNotes("");
  };

  const handleExportAgendaIcs = async () => {
    setIcsMsg(null);
    try {
      const converted: LegalDeadlineItem[] = agendas.map((a) => ({
        id: a.id,
        title: `${a.type}: ${a.matter} (${a.time} — ${a.location})`,
        category: "Batas Upaya Hukum",
        institution,
        dueDate: a.date,
        reminderDaysBefore: 1,
        notes: `Penanggung Jawab: ${a.picName}. ${a.notes}`,
        completed: false,
        createdAt: new Date().toISOString(),
      }));
      await exportDeadlinesIcs(converted);
      setIcsMsg("Jadwal agenda (.ics) siap diunduh ke Google Calendar / Outlook.");
    } catch (err) {
      console.error("[LexaNusa Agenda ICS]", err);
      setIcsMsg("Berkas kalender belum dapat diunduh. Silakan coba kembali.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B2545]">
            Operasional Kantor Hukum &amp; Tim
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola tim multi-advokat &amp; pengurus, jadwal sidang atau rapat
            kreditur, serta pembuat invoice resmi jasa hukum.
          </p>
        </div>

        <SlidingPillTabs
          layoutId="practice-ops-tabs"
          value={tab}
          onChange={setTab}
          options={[
            { id: "team", label: `Tim Praktisi (${team.length})`, icon: Users },
            { id: "agenda", label: `Agenda (${agendas.length})`, icon: Calendar },
            { id: "invoice", label: "Invoice & Tagihan", icon: Receipt },
          ]}
        />
      </div>

      {/* TAB 1: TEAM ROSTER */}
      {tab === "team" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddMember}
            className="rounded-xl border border-[#DCE4EF] bg-white p-5 space-y-3"
          >
            <p className="text-sm font-semibold text-[#0B2545]">
              Tambah Anggota Tim (Advokat / Kurator / Pengurus / Paralegal)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nama Lengkap & Gelar (mis. Ahmad Pratama, S.H., M.H.)"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="rounded-lg border border-[#DCE4EF] bg-white px-3 py-2 text-xs text-[#0B2545]"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newLicense}
                onChange={(e) => setNewLicense(e.target.value)}
                placeholder="No. Izin / Berita Acara (Opsional)"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email (Opsional)"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Tambahkan ke Tim
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {team.length === 0 ? (
              <div className="col-span-full rounded-xl border border-[#DCE4EF] bg-white p-6 text-center text-xs text-[#64748B]">
                Belum ada anggota tim tercatat. Tambahkan praktisi untuk
                mengaktifkan pilihan Penanggung Jawab Aktif pada dokumen,
                agenda, dan invoice.
              </div>
            ) : (
              team.map((m) => {
                const isActive = m.id === activePic?.id;
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border bg-white p-4 space-y-3 transition ${
                      isActive
                        ? "border-[#1D4ED8] bg-[#EFF6FF]/40 ring-1 ring-[#BFDBFE]"
                        : "border-[#DCE4EF]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B2545] text-xs font-bold text-white">
                          {m.initials}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#0B2545]">
                            {m.name}
                          </p>
                          <p className="text-[11px] font-medium text-[#1D4ED8]">
                            {m.role}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          persistTeam(
                            team.filter((x) => x.id !== m.id),
                            isActive ? team.find((x) => x.id !== m.id)?.id ?? "" : activePicId
                          )
                        }
                        className="rounded p-1 text-[#64748B] hover:text-[#BE123C]"
                        aria-label="Hapus anggota"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>

                    {(m.licenseNumber || m.email) && (
                      <div className="space-y-0.5 text-[11px] text-[#475569]">
                        {m.licenseNumber && <p>Izin/Reg: {m.licenseNumber}</p>}
                        {m.email && <p>{m.email}</p>}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => persistTeam(team, m.id)}
                      className={`inline-flex w-full items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        isActive
                          ? "bg-[#1D4ED8] text-white"
                          : "border border-[#DCE4EF] bg-[#F4F7FB] text-[#0B2545] hover:border-[#1D4ED8]"
                      }`}
                    >
                      {isActive && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                      {isActive
                        ? "Penanggung Jawab Aktif"
                        : "Jadikan Penanggung Jawab"}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AGENDA SIDANG & RAPAT */}
      {tab === "agenda" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddAgenda}
            className="rounded-xl border border-[#DCE4EF] bg-white p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#0B2545]">
                Catat Agenda Sidang, Rapat Kreditur, atau Mediasi
              </p>
              {agendas.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportAgendaIcs}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8]"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Ekspor Kalender (.ics)
                </button>
              )}
            </div>

            {icsMsg && (
              <p className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#047857]">
                {icsMsg}
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={agType}
                onChange={(e) =>
                  setAgType(e.target.value as PracticeAgendaItem["type"])
                }
                className="rounded-lg border border-[#DCE4EF] bg-white px-3 py-2 text-xs text-[#0B2545]"
              >
                {AGENDA_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={agDate}
                onChange={(e) => setAgDate(e.target.value)}
                className="rounded-lg border border-[#DCE4EF] bg-white px-3 py-2 text-xs text-[#0B2545]"
              />
              <input
                type="time"
                value={agTime}
                onChange={(e) => setAgTime(e.target.value)}
                className="rounded-lg border border-[#DCE4EF] bg-white px-3 py-2 text-xs text-[#0B2545]"
              />
              <input
                type="text"
                required
                value={agMatter}
                onChange={(e) => setAgMatter(e.target.value)}
                placeholder="Nama Perkara / Agenda"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545]"
              />
              <input
                type="text"
                value={agLocation}
                onChange={(e) => setAgLocation(e.target.value)}
                placeholder="Lokasi / Ruang Sidang (mis. PN Niaga Jakarta Pusat)"
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545]"
              />
              <input
                type="text"
                value={agPic}
                onChange={(e) => setAgPic(e.target.value)}
                placeholder={activePic ? `PIC: ${activePic.name}` : "Anggota Tim Ditugaskan"}
                className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545]"
              />
            </div>
            <input
              type="text"
              value={agNotes}
              onChange={(e) => setAgNotes(e.target.value)}
              placeholder="Catatan persiapan sidang / berkas yang wajib dibawa (opsional)"
              className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545]"
            />
            <button
              type="submit"
              className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Simpan Agenda
            </button>
          </form>

          <div className="divide-y divide-[#DCE4EF] rounded-xl border border-[#DCE4EF] bg-white">
            {agendas.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748B]">
                Belum ada agenda sidang atau rapat tercatat.
              </div>
            ) : (
              agendas.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-start justify-between gap-3 p-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                        {a.type}
                      </span>
                      <span className="font-semibold text-[#0B2545]">
                        {a.matter}
                      </span>
                    </div>
                    <p className="text-[#475569]">
                      {a.date} pukul {a.time} · {a.location} · PIC:{" "}
                      <strong>{a.picName}</strong>
                    </p>
                    {a.notes && (
                      <p className="text-[11px] text-[#64748B]">{a.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      persistAgendas(agendas.filter((x) => x.id !== a.id))
                    }
                    className="rounded p-1 text-[#64748B] hover:text-[#BE123C]"
                    aria-label="Hapus agenda"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: INVOICE BUILDER */}
      {tab === "invoice" && (
        <LegalInvoiceBuilder
          activePicName={activePic?.name}
          activePicRole={activePic?.role}
        />
      )}
    </div>
  );
}
