import type { StorageLike } from "./diagnosisStorage";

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
  synced: false;
};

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
    return value.filter((item): item is RecommendationFeedback => (
      Boolean(item) && typeof item === "object" && (item as RecommendationFeedback).version === 1
      && typeof (item as RecommendationFeedback).mangaId === "string"
      && typeof (item as RecommendationFeedback).kind === "string"
    ));
  } catch {
    return [];
  }
}

export function saveRecommendationFeedback(
  input: Omit<RecommendationFeedback, "version" | "id" | "createdAt" | "synced">,
  storage?: StorageLike,
  now = Date.now(),
): RecommendationFeedback | null {
  const target = targetStorage(storage);
  if (!target || !input.mangaId) return null;
  const record: RecommendationFeedback = {
    version: 1,
    id: `feedback-${now}-${input.mangaId}`,
    createdAt: new Date(now).toISOString(),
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

export function personalFeedbackAdjustment(records: RecommendationFeedback[], mangaId: string): number {
  const relevant = records.filter((record) => record.mangaId === mangaId);
  const positive = relevant.filter((record) => ["want_to_read", "looks_interesting", "read_liked"].includes(record.kind)).length;
  const negative = relevant.filter((record) => ["read_not_fit", "hide"].includes(record.kind)).length;
  if (positive + negative < 2) return 0;
  return Math.max(-0.05, Math.min(0.05, (positive - negative) * 0.015));
}
