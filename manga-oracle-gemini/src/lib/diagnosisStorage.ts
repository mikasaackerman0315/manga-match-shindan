export const DIAGNOSIS_STORAGE_KEY = "manga-match:diagnosis:v1";
export const DIAGNOSIS_STORAGE_VERSION = 1;
export const DIAGNOSIS_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type StoredDiagnosis = {
  version: 1;
  id: string;
  savedAt: string;
  expiresAt: string;
  diagnosisType: "simple" | "detailed";
  answers: Record<string, unknown>;
  freeText: string;
  result: Record<string, unknown> & { recommendations: unknown[] };
};

function storageOrNull(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  return window.localStorage;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isStoredDiagnosis(value: unknown, now = Date.now()): value is StoredDiagnosis {
  if (!isRecord(value) || value.version !== DIAGNOSIS_STORAGE_VERSION) return false;
  if (typeof value.id !== "string" || typeof value.savedAt !== "string" || typeof value.expiresAt !== "string") return false;
  if (value.diagnosisType !== "simple" && value.diagnosisType !== "detailed") return false;
  if (!isRecord(value.answers) || typeof value.freeText !== "string" || !isRecord(value.result)) return false;
  if (!Object.values(value.answers).every((answer) => Array.isArray(answer) && answer.every((item) => typeof item === "string"))) return false;
  if (!Array.isArray(value.result.recommendations)) return false;
  if (!value.result.recommendations.every((item) => isRecord(item) && typeof item.id === "string" && item.id.length > 0)) return false;
  const savedAt = Date.parse(value.savedAt);
  const expiresAt = Date.parse(value.expiresAt);
  return Number.isFinite(savedAt) && Number.isFinite(expiresAt) && expiresAt > savedAt && expiresAt > now;
}

export function saveDiagnosisSnapshot(input: {
  diagnosisType: "simple" | "detailed";
  answers: Record<string, unknown>;
  freeText?: string;
  result: Record<string, unknown> & { recommendations: unknown[] };
}, storage?: StorageLike, now = Date.now()): StoredDiagnosis | null {
  const target = storageOrNull(storage);
  if (!target) return null;
  const snapshot: StoredDiagnosis = {
    version: DIAGNOSIS_STORAGE_VERSION,
    id: `diagnosis-${now}`,
    savedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + DIAGNOSIS_TTL_MS).toISOString(),
    diagnosisType: input.diagnosisType,
    answers: input.answers,
    freeText: input.freeText || "",
    result: input.result,
  };
  try {
    target.setItem(DIAGNOSIS_STORAGE_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch {
    return null;
  }
}

export function loadDiagnosisSnapshot(storage?: StorageLike, now = Date.now()): StoredDiagnosis | null {
  const target = storageOrNull(storage);
  if (!target) return null;
  try {
    const raw = target.getItem(DIAGNOSIS_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isStoredDiagnosis(parsed, now)) return parsed;
    target.removeItem(DIAGNOSIS_STORAGE_KEY);
  } catch {
    try { target.removeItem(DIAGNOSIS_STORAGE_KEY); } catch { /* storage may be unavailable */ }
  }
  return null;
}

export function clearDiagnosisSnapshot(storage?: StorageLike): void {
  const target = storageOrNull(storage);
  if (!target) return;
  try { target.removeItem(DIAGNOSIS_STORAGE_KEY); } catch { /* storage may be unavailable */ }
}
