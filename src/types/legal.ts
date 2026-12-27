export type RiskLevel = "Critical" | "High" | "Moderate" | "Low";

export type ComplianceStatus = "Patuh" | "Perlu Perhatian" | "Tidak Patuh";

export type RedlineDecisionStatus = "pending" | "approved" | "rejected" | "edited";

export type RedlineCategory =
  | "Kewajiban & Ganti Rugi"
  | "Pemutusan Sepihak"
  | "Kerahasiaan & Data"
  | "Pembayaran"
  | "HKI"
  | "Force Majeure"
  | "Formil & Kewenangan"
  | "Pembuktian & Prosedur"
  | "Lainnya";

export type InstitutionType =
  | "perusahaan"
  | "lawfirm"
  | "lbh"
  | "audit"
  | "pemerintahan";

export type DocumentFormSchemaType =
  | "contract"
  | "corporate_governance"
  | "litigation"
  | "audit"
  | "government_reg"
  | "advocacy_admin";

export interface CatalogDocumentItem {
  id: string;
  institution: InstitutionType;
  category: string;
  name: string;
  shortDesc: string;
  formSchemaType: DocumentFormSchemaType;
  structureGuide: string;
}

export type LegalDivision =
  | "Legal Corporate"
  | "Legal Operation"
  | "Legal Litigasi"
  | "Chief Legal Counsel";

export type LitigationSubMode =
  | "Perdata"
  | "Pidana Korporasi"
  | "Non-Litigasi";

export type CitationVerificationStatus =
  | "Terverifikasi Pustaka"
  | "Perlu Verifikasi Manual";

export interface VerifiedCitation {
  source_id: string | null;
  regulasi: string;
  status_verifikasi: CitationVerificationStatus;
  kutipan_relevan: string;
  url_resmi?: string;
}

export interface StatuteCorpusEntry {
  source_id: string;
  regulasi: string;
  pasal: string;
  judul: string;
  kategori: string;
  teks_substansi: string;
  url_resmi: string;
  kata_kunci: string[];
  penulis?: string;
  isCustom?: boolean;
  createdAt?: string;
}

export interface LiveCitationVerification {
  query: string;
  report: string;
  sources: { title: string; url: string }[];
  verifiedAt: string;
}

export interface CounselLensInsight {
  judul: string;
  ringkasan: string;
  poin_kritis: string[];
  rekomendasi: string;
}

export interface FourPerspectiveAnalysis {
  doktrin_regulasi: CounselLensInsight;
  strategi_komersial: CounselLensInsight;
  pembuktian_acara: CounselLensInsight;
  skenario_krisis: CounselLensInsight;
}

export interface ContractMetadata {
  jenis_kontrak: string;
  para_pihak: string[];
  tanggal_efektif: string;
  nilai_kontrak: string;
  yurisdiksi: string;
}

export interface ExecutiveSummary {
  ringkasan_eksekutif: string;
  kewajiban_utama: string[];
  tanggal_kritis: string[];
}

export interface ComplianceCheck {
  regulasi: string;
  status: ComplianceStatus;
  pasal_rujukan: string;
  catatan: string;
  source_id?: string | null;
}

export interface RedlineFinding {
  id: string;
  pasal_referensi: string;
  judul_temuan: string;
  tingkat_risiko: RiskLevel;
  kategori: RedlineCategory | string;
  teks_asli: string;
  analisis_risiko: string;
  dasar_hukum: string;
  usulan_revisi: string;
  sitasi?: VerifiedCitation[];
}

export interface ContractAnalysisResult {
  metadata: ContractMetadata;
  overall_risk_score: number;
  risk_level: RiskLevel;
  institution?: InstitutionType;
  divisi_legal?: LegalDivision;
  executive_summary: ExecutiveSummary;
  compliance_checks: ComplianceCheck[];
  redline_findings: RedlineFinding[];
  perspektif_empat_counsel?: FourPerspectiveAnalysis;
  daftar_sitasi?: VerifiedCitation[];
  extracted_text?: string;
}

export interface RedlineDecision {
  findingId: string;
  status: RedlineDecisionStatus;
  finalText: string;
  updatedAt: string;
  note?: string;
}

export interface PlaybookRule {
  id: string;
  title: string;
  category: string;
  description: string;
  severity: RiskLevel;
  enabled: boolean;
  isDefault?: boolean;
  createdAt: string;
}

export type AuditActionType =
  | "DOCUMENT_ANALYZED"
  | "REDLINE_APPROVED"
  | "REDLINE_REJECTED"
  | "REDLINE_EDITED"
  | "CONTRACT_DRAFTED"
  | "MEMO_GENERATED"
  | "CITATION_VERIFIED"
  | "PLAYBOOK_UPDATED"
  | "CORPUS_UPDATED"
  | "REPORT_EXPORTED"
  | "DOCX_EXPORTED"
  | "QA_CONSULTATION";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: AuditActionType;
  documentName: string;
  actor: string;
  details: string;
}

export type ContractTemplateType =
  | "NDA"
  | "MOU"
  | "VENDOR_MSA"
  | "PKWT"
  | "PKS_KOMERSIAL";

export type NegotiationPosture =
  | "Lindungi Perusahaan"
  | "Seimbang"
  | "Standar Umum";

export interface DraftContractInput {
  templateType: ContractTemplateType;
  pihakPertama: string;
  pihakKedua: string;
  objekPerjanjian: string;
  nilaiDanTermin: string;
  jangkaWaktu: string;
  domisiliHukum: string;
  posisiNegosiasi: NegotiationPosture;
  catatanTambahan: string;
}

export interface StudioDraftPayload {
  documentId: string;
  documentName: string;
  institution: InstitutionType;
  category: string;
  formSchemaType: DocumentFormSchemaType;
  structureGuide: string;
  fields: Record<string, string>;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface ActiveWorkspaceSession {
  id: string;
  documentName: string;
  sourceType: "upload" | "sample";
  institution?: InstitutionType;
  division: LegalDivision;
  litigationSubMode?: LitigationSubMode;
  fileSizeBytes?: number;
  analyzedAt: string;
  analysis: ContractAnalysisResult;
  rawText: string;
  decisions: Record<string, RedlineDecision>;
  chatMessages: ChatMessage[];
}

export type LegalMemoDecision =
  | "Lanjutkan"
  | "Lanjutkan dengan Syarat"
  | "Tunda / Tolak";

export interface MitigationMatrixRow {
  risiko: string;
  tingkat_dampak: RiskLevel;
  langkah_mitigasi: string;
  penanggung_jawab: string;
  target_waktu: string;
}

export interface LegalMemoInput {
  institution?: InstitutionType;
  divisi: LegalDivision;
  litigationSubMode?: LitigationSubMode;
  perihal: string;
  posisiKlien: string;
  kronologiFakta: string;
  dokumenPendukungNama?: string;
}

export interface LegalMemoResult {
  kepada: string;
  dari: string;
  tanggal: string;
  divisi: LegalDivision;
  perihal: string;
  rekomendasi_keputusan: LegalMemoDecision;
  ringkasan_eksekutif: string;
  irac: {
    issue: string[];
    rule: string;
    application: string;
    conclusion: string;
  };
  perspektif_empat_counsel: FourPerspectiveAnalysis;
  matriks_mitigasi: MitigationMatrixRow[];
  daftar_sitasi: VerifiedCitation[];
}

export interface LegalMemoSession {
  id: string;
  createdAt: string;
  input: LegalMemoInput;
  memo: LegalMemoResult;
}

export type ActiveNavView =
  | "review"
  | "memo"
  | "drafting"
  | "playbook"
  | "history";
