"use client";

import React, { useMemo, useState } from "react";
import { Calendar, Check, Download, Plus, Trash2 } from "lucide-react";
import { NotarisDeadlinePresets } from "@/components/NotarisDeadlinePresets";
import { getInstitutionProfile } from "@/lib/document-catalog";
import { exportDeadlinesIcs } from "@/lib/exporters";
import type {
  DeadlineCategory,
  InstitutionType,
  LegalDeadlineItem,
} from "@/types/legal";

interface DeadlineCalendarProps {
  institution: InstitutionType;
  deadlines: LegalDeadlineItem[];
  onAddDeadline: (item: Omit<LegalDeadlineItem, "id" | "createdAt">) => void;
  onToggleComplete: (id: string) => void;
  onDeleteDeadline: (id: string) => void;
}

const CATEGORIES: DeadlineCategory[] = [
  "Perizinan & OSS",
  "Masa Kontrak",
  "Batas Upaya Hukum",
  "Kepatuhan Regulasi",
];

function daysRemaining(dueDateIso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDateIso}T00:00:00`);
  return Math.ceil((due.getTime() - today.getTime()) / 86400000);
}

export function DeadlineCalendar({
  institution,
  deadlines,
  onAddDeadline,
  onToggleComplete,
  onDeleteDeadline,
}: DeadlineCalendarProps) {
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | DeadlineCategory>(
    "ALL"
  );
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "DONE">(
    "ALL"
  );

  // Add Form State
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DeadlineCategory>("Masa Kontrak");
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [reminderDays, setReminderDays] = useState(7);
  const [notes, setNotes] = useState("");

  const kpis = useMemo(() => {
    let critical = 0;
    let soon = 0;
    let scheduled = 0;
    let done = 0;
    for (const d of deadlines) {
      if (d.completed) {
        done += 1;
        continue;
      }
      const rem = daysRemaining(d.dueDate);
      if (rem <= 7) critical += 1;
      else if (rem <= 30) soon += 1;
      else scheduled += 1;
    }
    return { critical, soon, scheduled, done };
  }, [deadlines]);

  const filtered = useMemo(() => {
    return [...deadlines]
      .filter((d) => {
        if (categoryFilter !== "ALL" && d.category !== categoryFilter) {
          return false;
        }
        if (statusFilter === "ACTIVE" && d.completed) return false;
        if (statusFilter === "DONE" && !d.completed) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [deadlines, categoryFilter, statusFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    onAddDeadline({
      title: title.trim(),
      category,
      institution,
      dueDate,
      reminderDaysBefore: reminderDays,
      notes: notes.trim(),
      completed: false,
    });
    setTitle("");
    setNotes("");
  };

  const [icsStatus, setIcsStatus] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleExportIcs = async () => {
    setIcsStatus(null);
    try {
      await exportDeadlinesIcs(deadlines);
      setIcsStatus({
        type: "success",
        text: "Berkas kalender (.ics) siap diunduh.",
      });
    } catch (err) {
      console.error("[LexaNusa Export ICS]", err);
      setIcsStatus({
        type: "error",
        text: "Berkas kalender belum dapat diunduh. Silakan coba kembali.",
      });
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#18181B]">
            Kalender Tenggat Hukum
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Pantau jatuh tempo izin OSS, masa kontrak, batas upaya hukum
            (banding/PTUN), serta tenggat kepatuhan regulasi RI.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportIcs}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3.5 py-2 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8]"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
          Ekspor Jadwal (.ics)
        </button>
      </div>

      {icsStatus && (
        <div
          role={icsStatus.type === "error" ? "alert" : "status"}
          className={`rounded-lg border px-4 py-2 text-xs ${
            icsStatus.type === "error"
              ? "border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]"
              : "border-[#A7F3D0] bg-[#ECFDF5] font-medium text-[#047857]"
          }`}
        >
          {icsStatus.text}
        </div>
      )}

      {institution === "notaris_ppat" && (
        <NotarisDeadlinePresets onAddDeadline={onAddDeadline} />
      )}

      {/* Clean KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-4">
          <p className="text-xs font-medium text-[#991B1B]">
            Kritis (&le; 7 Hari)
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#991B1B]">
            {kpis.critical}
          </p>
        </div>
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/60 p-4">
          <p className="text-xs font-medium text-[#92400E]">
            Segera (&le; 30 Hari)
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#92400E]">
            {kpis.soon}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E5E3] bg-white p-4">
          <p className="text-xs font-medium text-[#52525B]">Terjadwal</p>
          <p className="mt-1 text-2xl font-semibold text-[#18181B]">
            {kpis.scheduled}
          </p>
        </div>
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-4">
          <p className="text-xs font-medium text-[#065F46]">Selesai</p>
          <p className="mt-1 text-2xl font-semibold text-[#065F46]">
            {kpis.done}
          </p>
        </div>
      </div>

      {/* Inline Add New Deadline Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[#E5E5E3] bg-white p-5"
      >
        <p className="text-xs font-semibold text-[#18181B]">
          Tambah Tenggat Baru
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-12">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul tenggat (mis. Batas Perpanjangan Sewa Gudang)"
            className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none sm:col-span-5"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as DeadlineCategory)}
            className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none sm:col-span-3"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none sm:col-span-2"
          />
          <select
            value={reminderDays}
            onChange={(e) => setReminderDays(Number(e.target.value))}
            className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-2 text-xs text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none sm:col-span-2"
          >
            <option value={3}>Pengingat H-3</option>
            <option value={7}>Pengingat H-7</option>
            <option value={14}>Pengingat H-14</option>
            <option value={30}>Pengingat H-30</option>
          </select>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan tindakan yang diperlukan sebelum tanggal tenggat..."
            className="flex-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white hover:bg-[#1F2937]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Tambah Tenggat
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("ALL")}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
              categoryFilter === "ALL"
                ? "border-[#111827] bg-[#111827] text-white"
                : "border-[#E5E5E3] bg-white text-[#52525B]"
            }`}
          >
            Semua Kategori
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategoryFilter(c)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                categoryFilter === c
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#E5E5E3] bg-white text-[#52525B]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5">
          {(
            [
              { id: "ALL", label: "Semua" },
              { id: "ACTIVE", label: "Aktif" },
              { id: "DONE", label: "Selesai" },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                statusFilter === st.id
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#E5E5E3] bg-white text-[#52525B]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Deadlines List */}
      <div className="divide-y divide-[#E5E5E3] rounded-xl border border-[#E5E5E3] bg-white">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#71717A]">
            Tidak ada tenggat pada filter yang dipilih.
          </div>
        ) : (
          filtered.map((item) => {
            const rem = daysRemaining(item.dueDate);
            const urgencyPill = item.completed
              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
              : rem < 0
                ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                : rem <= 7
                  ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                  : rem <= 30
                    ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                    : "border-[#E5E5E3] bg-[#F8F8F7] text-[#52525B]";

            const urgencyLabel = item.completed
              ? "Selesai"
              : rem < 0
                ? `Terlewat ${Math.abs(rem)} hari`
                : rem === 0
                  ? "Hari Ini"
                  : `H-${rem}`;

            return (
              <div
                key={item.id}
                className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between ${
                  item.completed ? "opacity-60" : ""
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${urgencyPill}`}
                    >
                      {urgencyLabel}
                    </span>
                    <span className="rounded bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium text-[#52525B]">
                      {item.category}
                    </span>
                    <span className="text-[11px] text-[#71717A]">
                      {getInstitutionProfile(item.institution).shortLabel}
                    </span>
                  </div>
                  <p
                    className={`text-sm font-semibold text-[#18181B] ${
                      item.completed ? "line-through" : ""
                    }`}
                  >
                    {item.title}
                  </p>
                  {item.notes && (
                    <p className="text-xs leading-relaxed text-[#52525B]">
                      {item.notes}
                    </p>
                  )}
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-[#71717A]">
                    <Calendar className="h-3 w-3" strokeWidth={1.75} />
                    Jatuh tempo:{" "}
                    {new Date(`${item.dueDate}T00:00:00`).toLocaleDateString(
                      "id-ID",
                      { dateStyle: "long" }
                    )}{" "}
                    (Pengingat H-{item.reminderDaysBefore})
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleComplete(item.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                      item.completed
                        ? "border-[#E5E5E3] bg-white text-[#52525B]"
                        : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] hover:bg-[#D1FAE5]"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {item.completed ? "Buka Kembali" : "Tandai Selesai"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDeadline(item.id)}
                    className="rounded-lg p-1.5 text-[#71717A] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                    aria-label={`Hapus ${item.title}`}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
