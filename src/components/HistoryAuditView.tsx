"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Clock,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { RiskPill } from "@/components/LegalBadges";
import type {
  ActiveWorkspaceSession,
  AuditActionType,
  AuditLogEntry,
  LegalMemoSession,
} from "@/types/legal";

interface HistoryAuditViewProps {
  sessions: ActiveWorkspaceSession[];
  memoSessions: LegalMemoSession[];
  auditLogs: AuditLogEntry[];
  onReopenSession: (sessionId: string) => void;
  onReopenMemo: (memoId: string) => void;
  onClearHistory: () => void;
}

const ACTION_LABELS: Record<AuditActionType, string> = {
  DOCUMENT_ANALYZED: "Pemeriksaan Berkas",
  DOCUMENT_COMPARED: "Perbandingan Dokumen",
  MEETING_DOC_GENERATED: "Dokumen Rapat & Suara",
  COMPLETENESS_CHECKED: "Cek Kelengkapan Berkas",
  REDLINE_APPROVED: "Revisi Disetujui",
  REDLINE_REJECTED: "Revisi Diabaikan",
  REDLINE_EDITED: "Revisi Disunting",
  CONTRACT_DRAFTED: "Draf Disusun",
  MEMO_GENERATED: "Legal Memo Disusun",
  LEGAL_AUDIT_GENERATED: "Audit Hukum (LHA)",
  LBH_CASE_PROCESSED: "Ringkasan Perkara LBH",
  DEADLINE_UPDATED: "Kalender Tenggat",
  CITATION_VERIFIED: "Verifikasi Live JDIH",
  PLAYBOOK_UPDATED: "Standar Legal Diperbarui",
  CORPUS_UPDATED: "Pustaka Internal Diperbarui",
  REPORT_EXPORTED: "Laporan PDF Diunduh",
  DOCX_EXPORTED: "Dokumen DOCX Diunduh",
  QA_CONSULTATION: "Tanya Dokumen",
};

export function HistoryAuditView({
  sessions,
  memoSessions,
  auditLogs,
  onReopenSession,
  onReopenMemo,
  onClearHistory,
}: HistoryAuditViewProps) {
  const [auditOpen, setAuditOpen] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);

  const hasAnyData =
    sessions.length > 0 || memoSessions.length > 0 || auditLogs.length > 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#18181B]">
            Riwayat &amp; Audit
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Daftar pemeriksaan kontrak, memorandum hukum, serta jejak aktivitas
            audit berstempel waktu.
          </p>
        </div>

        {hasAnyData &&
          (!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B] sm:self-auto"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Bersihkan Riwayat Lokal
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs text-[#991B1B]">
              <span>Hapus semua riwayat?</span>
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="rounded bg-[#991B1B] px-2 py-0.5 font-medium text-white"
              >
                Ya
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded border border-[#FECACA] bg-white px-2 py-0.5 text-[#18181B]"
              >
                Batal
              </button>
            </div>
          ))}
      </div>

      {/* Contract Review History Table */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5E3] bg-white">
        <div className="border-b border-[#E5E5E3] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#18181B]">
            Riwayat Pemeriksaan Kontrak ({sessions.length})
          </h2>
        </div>

        {sessions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#71717A]">
            Belum ada dokumen kontrak yang diperiksa pada perangkat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E5E3] bg-[#F8F8F7] text-xs font-medium text-[#71717A]">
                  <th className="px-5 py-3">Tanggal</th>
                  <th className="px-5 py-3">Nama Dokumen</th>
                  <th className="px-5 py-3">Skor Risiko</th>
                  <th className="px-5 py-3">Revisi Disetujui</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E3]">
                {sessions.map((session) => {
                  const approvedCount = Object.values(session.decisions).filter(
                    (d) => d.status === "approved" || d.status === "edited"
                  ).length;
                  const totalFindings =
                    session.analysis.redline_findings.length;

                  return (
                    <tr
                      key={session.id}
                      className="transition hover:bg-[#F8F8F7]/60"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#52525B]">
                        {new Date(session.analyzedAt).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#18181B] break-words">
                          {session.documentName}
                        </p>
                        <p className="text-xs text-[#71717A]">
                          {session.analysis.metadata.jenis_kontrak} —{" "}
                          {session.division || "Legal Corporate"}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#18181B]">
                            {session.analysis.overall_risk_score}/100
                          </span>
                          <RiskPill level={session.analysis.risk_level} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#52525B]">
                        {approvedCount} dari {totalFindings} temuan
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onReopenSession(session.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#111827] hover:bg-[#111827] hover:text-white"
                        >
                          Buka Lagi
                          <ArrowUpRight
                            className="h-3.5 w-3.5"
                            strokeWidth={1.75}
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Legal Memorandum History Table */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5E3] bg-white">
        <div className="border-b border-[#E5E5E3] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#18181B]">
            Riwayat Legal Memorandum ({memoSessions.length})
          </h2>
        </div>

        {memoSessions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#71717A]">
            Belum ada Legal Memorandum yang disusun.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E5E3] bg-[#F8F8F7] text-xs font-medium text-[#71717A]">
                  <th className="px-5 py-3">Tanggal</th>
                  <th className="px-5 py-3">Perihal</th>
                  <th className="px-5 py-3">Divisi</th>
                  <th className="px-5 py-3">Rekomendasi</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E3]">
                {memoSessions.map((m) => (
                  <tr key={m.id} className="transition hover:bg-[#F8F8F7]/60">
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#52525B]">
                      {new Date(m.createdAt).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#18181B] break-words">
                        {m.memo.perihal}
                      </p>
                      <p className="text-xs text-[#71717A]">
                        {m.input.posisiKlien}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#52525B]">
                      {m.memo.divisi}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-[#18181B]">
                      {m.memo.rekomendasi_keputusan}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onReopenMemo(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#111827] hover:bg-[#111827] hover:text-white"
                      >
                        Buka Lagi
                        <ArrowUpRight
                          className="h-3.5 w-3.5"
                          strokeWidth={1.75}
                        />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Collapsible Audit Activity Log */}
      <section className="overflow-hidden rounded-xl border border-[#E5E5E3] bg-white">
        <button
          type="button"
          onClick={() => setAuditOpen((prev) => !prev)}
          className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-[#F8F8F7]"
        >
          <div className="flex items-center gap-2">
            {auditOpen ? (
              <ChevronDown
                className="h-4 w-4 text-[#71717A]"
                strokeWidth={1.75}
              />
            ) : (
              <ChevronRight
                className="h-4 w-4 text-[#71717A]"
                strokeWidth={1.75}
              />
            )}
            <Clock className="h-4 w-4 text-[#52525B]" strokeWidth={1.75} />
            <span className="text-sm font-semibold text-[#18181B]">
              Log Aktivitas Audit ({auditLogs.length})
            </span>
          </div>
          <span className="text-xs text-[#71717A]">
            {auditOpen ? "Sembunyikan" : "Tampilkan"}
          </span>
        </button>

        {auditOpen && (
          <div className="border-t border-[#E5E5E3]">
            {auditLogs.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#71717A]">
                Belum ada catatan aktivitas yang direkam.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E5E3]">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col gap-1.5 px-5 py-3.5 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium text-[#18181B]">
                          {ACTION_LABELS[log.action]}
                        </span>
                        <span className="text-xs font-medium text-[#18181B] break-words">
                          {log.documentName}
                        </span>
                      </div>
                      <p className="text-xs text-[#52525B]">{log.details}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-[#71717A]">
                      {new Date(log.timestamp).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "medium",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Zero-Retention Privacy Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#E5E5E3] bg-white p-5">
        <ShieldCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-[#065F46]"
          strokeWidth={1.75}
        />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#18181B]">
            Privasi &amp; Zero-Retention
          </p>
          <p className="text-xs leading-relaxed text-[#52525B]">
            Zero-Retention: dokumen diproses langsung secara stateless dan tidak
            disimpan di server eksternal. Riwayat pemeriksaan, Legal Memo,
            Pustaka SOP internal, serta Log Audit tersimpan lokal di perangkat
            Anda.
          </p>
        </div>
      </div>
    </div>
  );
}
