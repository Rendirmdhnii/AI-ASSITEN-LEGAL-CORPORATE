"use client";

import React, { useState } from "react";
import { Check, ChevronDown, ChevronRight, PenLine, Users } from "lucide-react";
import type { DocumentBlock, LegalDocumentAST } from "@/types/document-ast";

function replaceInString(
  raw: string,
  replacements: Record<string, string>
): string {
  let out = raw;
  for (const [key, val] of Object.entries(replacements)) {
    const trimmed = val.trim();
    if (!trimmed) continue;
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`\\[${escaped}\\]`, "g"), trimmed);
  }
  return out;
}

function replaceInBlocks(
  blocks: DocumentBlock[],
  replacements: Record<string, string>
): DocumentBlock[] {
  return blocks.map((block) => {
    switch (block.type) {
      case "paragraph":
        return {
          ...block,
          boldLead: block.boldLead
            ? replaceInString(block.boldLead, replacements)
            : undefined,
          text: replaceInString(block.text, replacements),
        };
      case "heading_pasal":
        return {
          ...block,
          numberLabel: replaceInString(block.numberLabel, replacements),
          title: replaceInString(block.title, replacements),
        };
      case "heading_section":
        return { ...block, text: replaceInString(block.text, replacements) };
      case "numbered_list":
        return {
          ...block,
          items: block.items.map((it) => ({
            ...it,
            text: replaceInString(it.text, replacements),
            subItems: it.subItems?.map((s) => replaceInString(s, replacements)),
          })),
        };
      case "definition_list":
        return {
          ...block,
          items: block.items.map((it) => ({
            term: replaceInString(it.term, replacements),
            definition: replaceInString(it.definition, replacements),
          })),
        };
      case "parties_block":
        return {
          ...block,
          parties: block.parties.map((p) => ({
            role: replaceInString(p.role, replacements),
            name: replaceInString(p.name, replacements),
            details: replaceInString(p.details, replacements),
            capacity: replaceInString(p.capacity, replacements),
          })),
        };
      case "table":
        return {
          ...block,
          caption: block.caption
            ? replaceInString(block.caption, replacements)
            : undefined,
          headers: block.headers.map((h) => replaceInString(h, replacements)),
          rows: block.rows.map((r) =>
            r.map((c) => replaceInString(c, replacements))
          ),
        };
      case "callout":
        return {
          ...block,
          title: block.title
            ? replaceInString(block.title, replacements)
            : undefined,
          text: replaceInString(block.text, replacements),
        };
      case "diktum":
        return {
          ...block,
          label: replaceInString(block.label, replacements),
          text: replaceInString(block.text, replacements),
        };
      default:
        return block;
    }
  });
}

function applyReplacementsToAst(
  ast: LegalDocumentAST,
  replacements: Record<string, string>
): LegalDocumentAST {
  const filledKeys = new Set(
    Object.entries(replacements)
      .filter(([, v]) => v.trim().length > 0)
      .map(([k]) => k)
  );

  return {
    ...ast,
    title: replaceInString(ast.title, replacements),
    subtitle: ast.subtitle
      ? replaceInString(ast.subtitle, replacements)
      : undefined,
    documentNumber: ast.documentNumber
      ? replaceInString(ast.documentNumber, replacements)
      : undefined,
    datePlaceLine: ast.datePlaceLine
      ? replaceInString(ast.datePlaceLine, replacements)
      : undefined,
    institutionHeader: ast.institutionHeader
      ? {
          orgName: replaceInString(ast.institutionHeader.orgName, replacements),
          subLine: ast.institutionHeader.subLine
            ? replaceInString(ast.institutionHeader.subLine, replacements)
            : undefined,
          addressLine: ast.institutionHeader.addressLine
            ? replaceInString(ast.institutionHeader.addressLine, replacements)
            : undefined,
        }
      : undefined,
    metadataTable: ast.metadataTable?.map((m) => ({
      label: replaceInString(m.label, replacements),
      value: replaceInString(m.value, replacements),
    })),
    konsiderans: ast.konsiderans
      ? {
          menimbang: ast.konsiderans.menimbang?.map((m) =>
            replaceInString(m, replacements)
          ),
          mengingat: ast.konsiderans.mengingat?.map((m) =>
            replaceInString(m, replacements)
          ),
        }
      : undefined,
    legalBasis: ast.legalBasis?.map((lb) => ({
      regulation: replaceInString(lb.regulation, replacements),
      article: lb.article
        ? replaceInString(lb.article, replacements)
        : undefined,
      relevance: lb.relevance
        ? replaceInString(lb.relevance, replacements)
        : undefined,
    })),
    prefaceBlocks: ast.prefaceBlocks
      ? replaceInBlocks(ast.prefaceBlocks, replacements)
      : undefined,
    prefaceSignature: ast.prefaceSignature
      ? {
          ...ast.prefaceSignature,
          roleLabel: replaceInString(
            ast.prefaceSignature.roleLabel,
            replacements
          ),
          name: replaceInString(ast.prefaceSignature.name, replacements),
          title: replaceInString(ast.prefaceSignature.title, replacements),
        }
      : undefined,
    blocks: replaceInBlocks(ast.blocks, replacements),
    bibliographyBlocks: ast.bibliographyBlocks
      ? replaceInBlocks(ast.bibliographyBlocks, replacements)
      : undefined,
    closingText: ast.closingText
      ? replaceInString(ast.closingText, replacements)
      : undefined,
    signaturePlaceDate: ast.signaturePlaceDate
      ? replaceInString(ast.signaturePlaceDate, replacements)
      : undefined,
    signatures: ast.signatures.map((s) => ({
      ...s,
      roleLabel: replaceInString(s.roleLabel, replacements),
      organization: s.organization
        ? replaceInString(s.organization, replacements)
        : undefined,
      name: replaceInString(s.name, replacements),
      title: replaceInString(s.title, replacements),
    })),
    witnesses: ast.witnesses?.map((w) => ({
      roleLabel: replaceInString(w.roleLabel, replacements),
      name: replaceInString(w.name, replacements),
    })),
    tembusan: ast.tembusan?.map((t) => replaceInString(t, replacements)),
    appendices: ast.appendices?.map((a) => ({
      title: replaceInString(a.title, replacements),
      blocks: replaceInBlocks(a.blocks, replacements),
    })),
    missingPlaceholders: ast.missingPlaceholders.filter(
      (p) => !filledKeys.has(p)
    ),
  };
}

interface QuickFillPanelProps {
  ast: LegalDocumentAST;
  onChangeAst: (next: LegalDocumentAST) => void;
}

export function QuickFillPanel({ ast, onChangeAst }: QuickFillPanelProps) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [appliedNotice, setAppliedNotice] = useState(false);

  const placeholders = ast.missingPlaceholders;
  if (!placeholders || placeholders.length === 0) return null;

  const filledCount = Object.values(values).filter((v) => v.trim()).length;

  const handleApplyAll = (e: React.FormEvent) => {
    e.preventDefault();
    if (filledCount === 0) return;
    const nextAst = applyReplacementsToAst(ast, values);
    onChangeAst(nextAst);
    setValues({});
    setAppliedNotice(true);
    setTimeout(() => setAppliedNotice(false), 2500);
  };

  const handleAutoFillFromTeam = () => {
    try {
      const rawTeam = window.localStorage.getItem("lexanusa_team_roster_v1");
      const activePicId = window.localStorage.getItem("lexanusa_active_pic_v1");
      if (!rawTeam) return;
      const list = JSON.parse(rawTeam) as Array<{
        id: string;
        name: string;
        role: string;
      }>;
      if (!Array.isArray(list) || list.length === 0) return;
      const pic = list.find((m) => m.id === activePicId) ?? list[0];
      const next = { ...values };
      for (const p of placeholders) {
        const lower = p.toLowerCase();
        if (
          lower.includes("nama lengkap") ||
          lower.includes("nama pimpinan") ||
          lower.includes("nama advokat") ||
          lower.includes("nama notaris")
        ) {
          next[p] = pic.name;
        } else if (lower.includes("jabatan")) {
          next[p] = pic.role;
        }
      }
      setValues(next);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="no-print rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2 font-semibold text-[#92400E]">
          <PenLine className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          <span>
            Lengkapi Data Kosong ({placeholders.length} bagian) — Otomatis
            Terisi ke Seluruh Halaman &amp; PDF
          </span>
        </div>
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#92400E]" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-[#92400E]" />
        )}
      </button>

      {!open && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {placeholders.slice(0, 8).map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setOpen(true)}
              className="rounded border border-[#FDE68A] bg-white px-2 py-0.5 text-[11px] font-medium text-[#92400E] hover:border-[#B45309]"
            >
              [{p}]
            </button>
          ))}
          {placeholders.length > 8 && (
            <span className="self-center text-[11px] text-[#B45309]">
              +{placeholders.length - 8} lainnya
            </span>
          )}
        </div>
      )}

      {open && (
        <form onSubmit={handleApplyAll} className="mt-3 space-y-3 border-t border-[#FDE68A] pt-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {placeholders.map((p) => (
              <div key={p}>
                <label className="mb-1 block text-[11px] font-semibold text-[#92400E]">
                  {p}
                </label>
                <input
                  type="text"
                  value={values[p] ?? ""}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [p]: e.target.value }))
                  }
                  placeholder={`Isi ${p}...`}
                  className="w-full rounded-lg border border-[#FDE68A] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleAutoFillFromTeam}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FDE68A] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
            >
              <Users className="h-3.5 w-3.5" strokeWidth={1.8} />
              Isi Nama/Jabatan dari Profil Tim
            </button>

            <div className="flex items-center gap-2">
              {appliedNotice && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857]">
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  Terisi ke seluruh dokumen
                </span>
              )}
              <button
                type="submit"
                disabled={filledCount === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                Terapkan ({filledCount}) ke Dokumen &amp; PDF
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
