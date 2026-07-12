import type { StorageLike } from "./diagnosisStorage";
import { sanitizeExcludedMangaIds } from "../domain/matching/recommendationExclusions";

export const RECOMMENDATION_FEEDBACK_KEY = "manga-match:feedback:v1";
export type FeedbackKind = "want_to_read" | "looks_interesting" | "read_liked" | "read_not_fit" | "hide";
export type FeedbackReason = "too_dark" | "too_gory" | "too_romantic" | "too_complex" | "too_slow" | "too_long" | "characters" | "art" | "other";

export type RecommendationFeedback = {
  version: 1;
  id: string;
  diagnosisId: string | null;
  mangaId: string;
  title: string;
  kind: FeedbackKind;
  reason: FeedbackReason | null;
  createdAt: string;
  updatedAt: string;
  synced: false;
};

const FEEDBACK_KINDS = new Set<FeedbackKind>([
  "want_to_read", "looks_interesting", "read_liked", "read_not_fit", "hide",
]);
const FEEDBACK_REASONS = new Set<FeedbackReason>([
  "too_dark", "too_gory", "too_romantic", "too_complex", "too_slow", "too_long", "characters", "art", "other",
]);

function targetStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  return window.localStorage;
}

export function loadRecommendationFeedback(storage?: StorageLike): RecommendationFeedback[] {
  const target = targetStorage(storage);
  if (!target) return [];
  try {
    const value: unknown = JSON.parse(target.getItem(RECOMMENDATION_FEEDBACK_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const candidate = item as Partial<RecommendationFeedback>;
      if (candidate.version !== 1 || typeof candidate.mangaId !== "string" || !FEEDBACK_KINDS.has(candidate.kind as FeedbackKind)) return [];
      if (candidate.reason !== null && candidate.reason !== undefined && !FEEDBACK_REASONS.has(candidate.reason as FeedbackReason)) return [];
      if (typeof candidate.createdAt !== "string" || !Number.isFinite(Date.parse(candidate.createdAt))) return [];
      return [{
        version: 1 as const,
        id: typeof candidate.id === "string" ? candidate.id : `feedback-${candidate.createdAt}-${candidate.mangaId}`,
        diagnosisId: typeof candidate.diagnosisId === "string" ? candidate.diagnosisId : null,
        mangaId: candidate.mangaId,
        title: typeof candidate.title === "string" ? candidate.title : "",
        kind: candidate.kind as FeedbackKind,
        reason: candidate.reason ? candidate.reason as FeedbackReason : null,
        createdAt: candidate.createdAt,
        updatedAt: typeof candidate.updatedAt === "string" && Number.isFinite(Date.parse(candidate.updatedAt))
          ? candidate.updatedAt
          : candidate.createdAt,
        synced: false as const,
      }];
    });
  } catch {
    return [];
  }
}

export function saveRecommendationFeedback(
  input: Omit<RecommendationFeedback, "version" | "id" | "createdAt" | "updatedAt" | "synced">,
  storage?: StorageLike,
  now = Date.now(),
): RecommendationFeedback | null {
  const target = targetStorage(storage);
  if (!target || !input.mangaId) return null;
  const record: RecommendationFeedback = {
    version: 1,
    id: `feedback-${now}-${input.mangaId}`,
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    synced: false,
    ...input,
  };
  const current = loadRecommendationFeedback(target)
    .filter((item) => !(item.mangaId === record.mangaId && item.diagnosisId === record.diagnosisId));
  try {
    target.setItem(RECOMMENDATION_FEEDBACK_KEY, JSON.stringify([...current, record].slice(-500)));
    return record;
  } catch {
    return null;
  }
}

export function getLatestRecommendationFeedback(
  records: RecommendationFeedback[],
  mangaId: string,
): RecommendationFeedback | null {
  let latest: RecommendationFeedback | null = null;
  let latestIndex = -1;
  records.forEach((record, index) => {
    if (record.mangaId !== mangaId) return;
    const recordTime = Date.parse(record.updatedAt || record.createdAt);
    const latestTime = latest ? Date.parse(latest.updatedAt || latest.createdAt) : Number.NEGATIVE_INFINITY;
    if (recordTime > latestTime || (recordTime === latestTime && index > latestIndex)) {
      latest = record;
      latestIndex = index;
    }
  });
  return latest;
}

export function getHiddenMangaIds(storage?: StorageLike): string[] {
  const records = loadRecommendationFeedback(storage);
  const latestByManga = new Map<string, RecommendationFeedback>();
  records.forEach((record) => {
    const current = latestByManga.get(record.mangaId);
    if (!current || Date.parse(record.updatedAt) >= Date.parse(current.updatedAt)) latestByManga.set(record.mangaId, record);
  });
  return sanitizeExcludedMangaIds(
    [...latestByManga.values()].filter((record) => record.kind === "hide").map((record) => record.mangaId),
  );
}

export function clearRecommendationHide(mangaId: string, storage?: StorageLike): boolean {
  const target = targetStorage(storage);
  if (!target || !mangaId) return false;
  const remaining = loadRecommendationFeedback(target).filter((record) => !(record.mangaId === mangaId && record.kind === "hide"));
  try {
    target.setItem(RECOMMENDATION_FEEDBACK_KEY, JSON.stringify(remaining));
    return true;
  } catch {
    return false;
  }
}

export function personalFeedbackAdjustment(records: RecommendationFeedback[], mangaId: string): number {
  const relevant = records.filter((record) => record.mangaId === mangaId);
  const positive = relevant.filter((record) => ["want_to_read", "looks_interesting", "read_liked"].includes(record.kind)).length;
  const negative = relevant.filter((record) => ["read_not_fit", "hide"].includes(record.kind)).length;
  if (positive + negative < 2) return 0;
  return Math.max(-0.05, Math.min(0.05, (positive - negative) * 0.015));
}
