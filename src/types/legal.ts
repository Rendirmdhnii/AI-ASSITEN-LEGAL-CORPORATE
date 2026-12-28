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
  | "pemerintahan"
  | "kurator_pkpu"
  | "notaris_ppat";

export type DocumentHandlingMode = "manage_and_check_only" | "draft_and_check";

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
  mode: DocumentHandlingMode;
  formSchemaType: DocumentFormSchemaType;
  structureGuide: string;
}

export type CompletenessDocStatus = "Lengkap" | "Belum Ada" | "Perlu Pembaruan";

export interface CaseBundlePreset {
  id: string;
  institution: InstitutionType;
  title: string;
  description: string;
  requiredDocIds: string[];
}

export interface CompletenessItemState {
  docId: string;
  name: string;
  category: string;
  mode: DocumentHandlingMode;
  status: CompletenessDocStatus;
  note: string;
}

export interface CompletenessAnalysisResult {
  ringkasan_kesiapan: string;
  skor_kesiapan: number;
  risiko_kekurangan: {
    dokumen: string;
    tingkat_risiko: RiskLevel;
    dampak: string;
    tindakan_disarankan: string;
  }[];
  langkah_berikutnya: string[];
  daftar_sitasi: VerifiedCitation[];
}

export type VoiceCommandMode =
  | "auto"
  | "draft"
  | "revise"
  | "lbh"
  | "memo"
  | "chat";

export interface VoiceCommandResult {
  transkrip_asli: string;
  instruksi_rapi: string;
  intent: "draft" | "revise" | "memo" | "lbh" | "chat";
  jenis_dokumen_terdeteksi: string | null;
  rekomendasi_instansi: InstitutionType | null;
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

export type StatuteValidityStatus =
  | "Berlaku"
  | "Berlaku Sebagian / Diubah"
  | "Perlu Verifikasi Transisi"
  | "Perlu Verifikasi Nomor & Pasal di JDIH"
  | "Dicabut / Digantikan";

export interface VerifiedCitation {
  source_id: string | null;
  regulasi: string;
  status_verifikasi: CitationVerificationStatus;
  status_berlaku?: StatuteValidityStatus;
  keterangan_status?: string;
  kutipan_relevan: string;
  url_resmi?: string;
}

export interface StatuteCorpusEntry {
  source_id: string;
  regulasi: string;
  pasal: string;
  judul: string;
  kategori: string;
  status_berlaku: StatuteValidityStatus;
  keterangan_status: string;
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

// Contract Comparator (V1 vs V2)
export interface ContractDiffItem {
  id: string;
  pasal: string;
  tipe_perubahan: "Diubah" | "Ditambah" | "Dihapus";
  teks_v1: string;
  teks_v2: string;
  tingkat_risiko: RiskLevel;
  dampak_hukum: string;
  dasar_hukum: string;
  rekomendasi_tindakan: "Terima" | "Tolak" | "Negosiasi Ulang";
  usulan_klausul_balik?: string;
  sitasi?: VerifiedCitation[];
}

export interface ContractCompareResult {
  ringkasan_perubahan: string;
  pergeseran_risiko: "Lebih Aman" | "Netral" | "Lebih Berisiko bagi Kita";
  perubahan_antarversi: ContractDiffItem[];
  daftar_sitasi: VerifiedCitation[];
}

// Legal Audit Studio
export type ActionPlanStatus = "Belum Dimulai" | "Proses" | "Selesai";

export interface AuditFindingItem {
  id: string;
  objek_pemeriksaan: string;
  judul_temuan: string;
  tingkat_risiko: RiskLevel;
  kondisi: string;
  kriteria_hukum: string;
  dampak: string;
  sitasi?: VerifiedCitation[];
}

export interface AuditActionPlanRow {
  id: string;
  temuan: string;
  langkah_perbaikan: string;
  penanggung_jawab: string;
  target_tenggat: string;
  status: ActionPlanStatus;
}

export interface LegalAuditResult {
  nama_entitas: string;
  periode_audit: string;
  ringkasan_eksekutif: string;
  skor_kepatuhan: number;
  daftar_temuan: AuditFindingItem[];
  rencana_tindak_lanjut: AuditActionPlanRow[];
  draf_management_letter: string;
  daftar_sitasi: VerifiedCitation[];
}

export interface LegalAuditSession {
  id: string;
  createdAt: string;
  audit: LegalAuditResult;
}

// LBH Mode
export interface LbhIntakeInput {
  siapaMengalami: string;
  ceritaKejadian: string;
  pihakBermasalah: string;
  buktiDimiliki: string;
  harapanBantuan: string;
}

export interface LbhIntakeResult {
  judul_kasus: string;
  klasifikasi_perkara: string;
  ringkasan_kronologi: {
    urutan: string;
    waktu: string;
    peristiwa: string;
  }[];
  hak_hukum_warga: string[];
  penjelasan_sederhana: string;
  checklist_berkas_lbh: {
    dokumen: string;
    wajib: boolean;
    catatan: string;
  }[];
  langkah_awal_pendampingan: {
    jalur_non_litigasi: string[];
    jalur_litigasi: string[];
  };
  daftar_sitasi: VerifiedCitation[];
}

// Deadline Calendar
export type DeadlineCategory =
  | "Perizinan & OSS"
  | "Masa Kontrak"
  | "Batas Upaya Hukum"
  | "Kepatuhan Regulasi";

export interface LegalDeadlineItem {
  id: string;
  title: string;
  category: DeadlineCategory;
  institution: InstitutionType;
  dueDate: string; // YYYY-MM-DD
  reminderDaysBefore: number;
  notes: string;
  completed: boolean;
  createdAt: string;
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
  | "DOCUMENT_COMPARED"
  | "MEETING_DOC_GENERATED"
  | "COMPLETENESS_CHECKED"
  | "REDLINE_APPROVED"
  | "REDLINE_REJECTED"
  | "REDLINE_EDITED"
  | "CONTRACT_DRAFTED"
  | "MEMO_GENERATED"
  | "LEGAL_AUDIT_GENERATED"
  | "LBH_CASE_PROCESSED"
  | "DEADLINE_UPDATED"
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

export type LegalMemoFormat = "memo_internal" | "legal_opinion";

export interface LegalMemoInput {
  institution?: InstitutionType;
  subContext?: string;
  chiefCounselReview?: boolean;
  memoFormat?: LegalMemoFormat;
  includeFourPerspectives?: boolean;
  strictInputOnly?: boolean;
  divisi: LegalDivision;
  litigationSubMode?: LitigationSubMode;
  perihal: string;
  posisiKlien: string;
  kronologiFakta: string;
  dokumenPendukungNama?: string;
}

export interface LegalMemoResult {
  memo_format?: LegalMemoFormat;
  kepada: string;
  dari: string;
  tanggal: string;
  divisi: LegalDivision;
  perihal: string;
  rekomendasi_keputusan: LegalMemoDecision;
  ringkasan_eksekutif: string;
  poin_utama?: string[];
  arti_bagi_keputusan?: string;
  langkah_berikutnya?: string[];
  irac: {
    issue: string[];
    rule: string;
    application: string;
    conclusion: string;
  };
  perspektif_empat_counsel?: FourPerspectiveAnalysis | null;
  matriks_mitigasi: MitigationMatrixRow[];
  daftar_sitasi: VerifiedCitation[];
}

export interface LegalMemoSession {
  id: string;
  createdAt: string;
  input: LegalMemoInput;
  memo: LegalMemoResult;
}

export type ModuleDocStatus = "Belum Ada" | "Tersedia" | "Perlu Diperbarui";

export interface ModuleDocRecord {
  docId: string;
  status: ModuleDocStatus;
  fileName?: string;
  note?: string;
  expiryDate?: string; // YYYY-MM-DD optional
  updatedAt: string;
}

export interface InstitutionModuleDef {
  id: string;
  institution: InstitutionType;
  category: string;
  label: string;
  description: string;
  shortcut?: "compare" | "lbh_intake" | "audit_lha" | "legal_memo";
}

export type ActiveNavView =
  | "module"
  | "practice_ops"
  | "calendar"
  | "library"
  | "history";

// =========================================================================
// MEETING & VN RECORDER -> STRUCTURED LEGAL DOCUMENT
// =========================================================================
export type MeetingOutputType =
  | "legal_memo"
  | "notulen_keputusan"
  | "risalah_rapat"
  | "draf_berkas"
  | "kronologi_lbh"
  | "notulen_audit"
  | "nota_dinas";

export interface MeetingSegmentTranscript {
  segmentIndex: number;
  transkrip: string;
  ringkasan_segmen: string;
}

export interface MeetingActionItem {
  tindakan: string;
  pic: string;
  target_tenggat: string;
  prioritas: "Tinggi" | "Sedang" | "Rendah";
}

export interface MeetingToDocResult {
  judul_dokumen: string;
  output_type: MeetingOutputType;
  metadata: {
    instansi: string;
    modul: string;
    tanggal: string;
    peserta: string;
    dasar_instruksi: string;
  };
  ringkasan_eksekutif: string;
  poin_pembahasan: string[];
  isi_dokumen_lengkap: string;
  daftar_keputusan_dan_tindak_lanjut: MeetingActionItem[];
  risiko_dan_catatan_kritis: string[];
  sitasi_terverifikasi: VerifiedCitation[];
}

// =========================================================================
// UNIVERSAL DOKUMEN 1 VS DOKUMEN 2 COMPARATOR
// =========================================================================
export type UniversalCompareMode =
  | "revisi_versi"
  | "uji_kesesuaian"
  | "analisis_berlawanan"
  | "verifikasi_fakta";

export type UniversalFindingKind =
  | "Diubah"
  | "Ditambah"
  | "Dihapus"
  | "Bertentangan"
  | "Sesuai"
  | "Kurang Lengkap";

export type UniversalImpactLevel = "Kritis" | "Tinggi" | "Sedang" | "Rendah";

export interface UniversalCompareItem {
  id: string;
  bagian_atau_pasal: string;
  jenis_temuan: UniversalFindingKind;
  ringkasan_dok_1: string;
  ringkasan_dok_2: string;
  tingkat_dampak: UniversalImpactLevel;
  analisis_dan_masukan: string;
  rekomendasi_konkret: string;
  sitasi: VerifiedCitation[];
}

export interface UniversalCompareResult {
  mode_perbandingan: UniversalCompareMode;
  judul_analisis: string;
  label_dok_1: string;
  label_dok_2: string;
  ringkasan_eksekutif: string;
  penilaian_utama: string;
  kekuatan_dokumen_1: string[];
  kekuatan_dokumen_2: string[];
  celah_yang_belum_diatur: string[];
  perbandingan_detail: UniversalCompareItem[];
  masukan_strategis: string[];
  rekomendasi_tindak_lanjut: {
    tindakan: string;
    pic: string;
    target_tenggat: string;
  }[];
  daftar_sitasi: VerifiedCitation[];
}
