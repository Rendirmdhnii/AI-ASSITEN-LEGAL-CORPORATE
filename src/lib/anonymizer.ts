export interface PiiReplacement {
  token: string;
  original: string;
  category:
    | "NIK"
    | "NPWP"
    | "Telepon"
    | "Email"
    | "Rekening"
    | "Alamat"
    | "Nama / Pihak";
}

export interface PiiAnonymizeResult {
  maskedText: string;
  replacements: PiiReplacement[];
  count: number;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Deterministic, zero-dependency, client-side PII masking utility
 * aligned with UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.
 * Runs strictly in the browser BEFORE text is transmitted to AI endpoints.
 */
export function anonymizeIndonesianPii(
  inputText: string,
  customTerms: string[] = []
): PiiAnonymizeResult {
  if (!inputText) {
    return { maskedText: "", replacements: [], count: 0 };
  }

  let masked = inputText;
  const replacements: PiiReplacement[] = [];
  const counters: Record<string, number> = {
    NIK: 0,
    NPWP: 0,
    TELP: 0,
    EMAIL: 0,
    REKENING: 0,
    ALAMAT: 0,
    NAMA: 0,
  };

  const valueToToken = new Map<string, string>();

  const registerMask = (
    original: string,
    prefix: keyof typeof counters,
    category: PiiReplacement["category"]
  ): string => {
    const trimmed = original.trim();
    if (!trimmed) return original;
    const key = `${prefix}::${trimmed.toLowerCase()}`;
    const existing = valueToToken.get(key);
    if (existing) return existing;

    counters[prefix] += 1;
    const token = `[${prefix}_${counters[prefix]}]`;
    valueToToken.set(key, token);
    replacements.push({ token, original: trimmed, category });
    return token;
  };

  // 1. Custom user-specified sensitive names/terms first
  const cleanedCustom = customTerms
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .sort((a, b) => b.length - a.length);

  for (const term of cleanedCustom) {
    const re = new RegExp(escapeRegExp(term), "gi");
    masked = masked.replace(re, (match) =>
      registerMask(match, "NAMA", "Nama / Pihak")
    );
  }

  // 2. Email addresses
  masked = masked.replace(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    (match) => registerMask(match, "EMAIL", "Email")
  );

  // 3. NPWP (15-digit formatted XX.XXX.XXX.X-XXX.XXX or 16-digit with NPWP label)
  masked = masked.replace(
    /\b\d{2}\.\d{3}\.\d{3}\.\d-\d{3}\.\d{3}\b/g,
    (match) => registerMask(match, "NPWP", "NPWP")
  );
  masked = masked.replace(
    /(NPWP\s*[:#]?\s*)(\d[\d.\-\s]{13,20}\d)/gi,
    (_m, label: string, num: string) =>
      `${label}${registerMask(num, "NPWP", "NPWP")}`
  );

  // 4. NIK (16-digit Indonesian national ID)
  masked = masked.replace(/\b\d{16}\b/g, (match) =>
    registerMask(match, "NIK", "NIK")
  );

  // 5. Bank Account Numbers (labeled Rekening / No. Rek / Acc)
  masked = masked.replace(
    /((?:No\.?\s*Rek(?:ening)?|Rekening|Account)\s*[:#]?\s*)(\d[\d\-\s]{7,18}\d)/gi,
    (_m, label: string, num: string) =>
      `${label}${registerMask(num, "REKENING", "Rekening")}`
  );

  // 6. Indonesian Phone / Mobile numbers (+62, 628..., 08..., or landline 021-...)
  masked = masked.replace(
    /(?:\+62|62|0)(?:8\d{1,2}|2[1-9]|3[1-9]|6[1-9])[\s\-]?\d{3,4}[\s\-]?\d{3,5}\b/g,
    (match) => registerMask(match, "TELP", "Telepon")
  );

  // 7. Indonesian Street Addresses (Jl. / Jalan ... up to newline or sentence break)
  masked = masked.replace(
    /\b(?:Jl\.|Jalan)\s+[A-Za-z0-9.,/\-\s]{6,90}(?=(?:\n|;|$))/gi,
    (match) => registerMask(match, "ALAMAT", "Alamat")
  );
  masked = masked.replace(
    /\bRT\.?\s*\d{1,3}\s*\/?\s*RW\.?\s*\d{1,3}(?:[,\s]+(?:Kel\.|Kelurahan|Desa|Kec\.|Kecamatan)\s+[A-Za-z\s]{2,35})*/gi,
    (match) => registerMask(match, "ALAMAT", "Alamat")
  );

  // 8. Heuristic Person Names preceded by Indonesian honorifics (Bpk./Bapak/Ibu/Sdr./Sdri./Tn./Ny.)
  masked = masked.replace(
    /\b(Bpk\.|Bapak|Ibu|Sdr\.|Sdri\.|Tn\.|Ny\.)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\b/g,
    (_m, title: string, name: string) =>
      `${title} ${registerMask(name, "NAMA", "Nama / Pihak")}`
  );

  return {
    maskedText: masked,
    replacements,
    count: replacements.length,
  };
}

/**
 * Reversible Pre-Inference PII Vault Tokenizer (UU No. 27 Tahun 2022).
 * Masks NIK, NPWP, Phone, Email, Bank Account, Address, and explicit `[Rahasia: ...]`
 * tags into deterministic tokens BEFORE sending text to AI endpoints.
 */
export function tokenizeSensitiveData(
  inputText: string,
  customTerms: string[] = []
): PiiAnonymizeResult {
  // Extract any explicit [Rahasia: ...] terms so they are also tokenized
  const explicitTerms: string[] = [...customTerms];
  const cleanedInput = (inputText || "").replace(
    /\[Rahasia:\s*([^\]]+)\]/gi,
    (_m, inner: string) => {
      const val = inner.trim();
      if (val) explicitTerms.push(val);
      return val;
    }
  );
  return anonymizeIndonesianPii(cleanedInput, explicitTerms);
}

/**
 * Re-hydrates masked PII tokens (`[NIK_1]`, `[EMAIL_1]`, etc.) back to their
 * original values locally in the browser for preview and final PDF/DOCX export.
 */
export function rehydrateSensitiveData(
  maskedText: string,
  replacements: PiiReplacement[]
): string {
  if (!maskedText || !replacements || replacements.length === 0) {
    return maskedText;
  }
  let restored = maskedText;
  for (const r of replacements) {
    const rx = new RegExp(escapeRegExp(r.token), "g");
    restored = restored.replace(rx, r.original);
  }
  return restored;
}

/**
 * Deeply re-hydrates any JSON-serializable object (such as `LegalDocumentAST`)
 * locally without ever transmitting real PII back over the network.
 */
export function rehydrateDocumentAST<T>(
  ast: T,
  replacements: PiiReplacement[]
): T {
  if (!replacements || replacements.length === 0) return ast;
  try {
    const raw = JSON.stringify(ast);
    const restored = rehydrateSensitiveData(raw, replacements);
    return JSON.parse(restored) as T;
  } catch {
    return ast;
  }
}
