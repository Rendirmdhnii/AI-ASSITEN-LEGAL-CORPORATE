export type DocumentStylePreset =
  | "klasik_hukum"
  | "korporat_modern"
  | "naskah_dinas";

export type DocumentLayoutMode =
  | "contract_agreement"
  | "notarial_deed"
  | "formal_letter"
  | "court_pleading"
  | "government_decree"
  | "government_regulation"
  | "academic_book"
  | "memo_opinion_audit"
  | "minutes_pkpu"
  | "standard_legal";

export type DocumentCategoryAST =
  | "contract"
  | "memo"
  | "litigation"
  | "audit"
  | "government"
  | "naskah_akademik"
  | "letter"
  | "lbh";

export type DocumentBlock =
  | {
      type: "paragraph";
      text: string;
      align?: "justify" | "left" | "center";
      boldLead?: string;
      indent?: boolean;
    }
  | {
      type: "heading_pasal";
      numberLabel: string; // e.g. "PASAL 1"
      title: string; // e.g. "KETENTUAN UMUM DAN DEFINISI"
    }
  | {
      type: "heading_section";
      text: string; // e.g. "BAB I", "A. Latar Belakang", "1. Isu Hukum"
      level?: 1 | 2 | 3;
    }
  | {
      type: "numbered_list";
      style: "arabic" | "parens_arabic" | "alpha_lower" | "roman_lower" | "bullet";
      items: { label?: string; text: string; subItems?: string[] }[];
    }
  | {
      type: "definition_list";
      items: { term: string; definition: string }[];
    }
  | {
      type: "parties_block";
      parties: {
        role: string;
        name: string;
        details: string;
        capacity: string;
      }[];
    }
  | {
      type: "table";
      caption?: string;
      headers: string[];
      rows: string[][];
      columnWidthsPercent?: number[];
    }
  | {
      type: "callout";
      title?: string;
      text: string;
      tone?: "neutral" | "risk" | "info";
    }
  | {
      type: "diktum";
      label: string; // e.g. "KESATU", "KEDUA"
      text: string;
    }
  | { type: "divider" }
  | { type: "page_break" };

export interface SignatureParty {
  roleLabel: string; // e.g. "PIHAK PERTAMA"
  organization?: string; // e.g. "PT Nusantara Teknologi"
  showMaterai?: boolean; // renders clean "[Materai Rp10.000]" box
  name: string; // e.g. "[Nama Lengkap Direktur]"
  title: string; // e.g. "Direktur Utama"
}

export interface LegalBasisItem {
  regulation: string;
  article?: string;
  relevance?: string;
}

export interface LegalDocumentAST {
  stylePreset: DocumentStylePreset;
  documentLayout?: DocumentLayoutMode;
  category: DocumentCategoryAST;
  includeCover?: boolean;
  includeToc?: boolean;
  coverYear?: string;
  institutionHeader?: {
    orgName: string;
    subLine?: string;
    addressLine?: string;
  };
  title: string;
  subtitle?: string;
  documentNumber?: string;
  metadataTable?: { label: string; value: string }[];
  datePlaceLine?: string;
  konsiderans?: {
    menimbang?: string[];
    mengingat?: string[];
  };
  legalBasis?: LegalBasisItem[];
  prefaceBlocks?: DocumentBlock[];
  prefaceSignature?: SignatureParty;
  blocks: DocumentBlock[];
  bibliographyBlocks?: DocumentBlock[];
  closingText?: string;
  signaturePlaceDate?: string;
  signatures: SignatureParty[];
  witnesses?: { roleLabel: string; name: string }[];
  tembusan?: string[];
  appendices?: { title: string; blocks: DocumentBlock[] }[];
  missingPlaceholders: string[];
  citationSummary?: {
    regulasi: string;
    status_verifikasi: string;
    status_berlaku: string;
    url_resmi?: string;
  }[];
}

export const DOCUMENT_STYLE_PRESETS: {
  id: DocumentStylePreset;
  label: string;
  shortDesc: string;
}[] = [
  {
    id: "klasik_hukum",
    label: "Klasik Hukum",
    shortDesc: "Serif formal, rata kanan-kiri, garis ganda, ideal untuk Kontrak & Litigasi.",
  },
  {
    id: "korporat_modern",
    label: "Korporat Modern",
    shortDesc: "Sans bersih, aksen navy, tabel zebra, ideal untuk Legal Memo & Audit.",
  },
  {
    id: "naskah_dinas",
    label: "Naskah Dinas",
    shortDesc: "Tipografi resmi UU 12/2011 untuk SK, SE, Nota Dinas, & Raperda.",
  },
];

export function defaultStylePresetForCategory(
  category: DocumentCategoryAST
): DocumentStylePreset {
  if (category === "memo" || category === "audit") return "korporat_modern";
  if (category === "government" || category === "naskah_akademik") {
    return "naskah_dinas";
  }
  return "klasik_hukum";
}
