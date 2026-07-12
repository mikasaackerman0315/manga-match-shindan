import { MANGA_BY_ID } from "../../data/mangaCatalog";
import { sanitizeExcludedMangaIds } from "./recommendationExclusions";

const MAX_RESTORE_RECOMMENDATIONS = 50;

type StoredRecommendation = Record<string, unknown> & {
  id?: unknown;
  excludedReasons?: unknown;
};

export function sanitizeRecommendationsForRestore(value: unknown, excludedMangaIds: unknown = []): StoredRecommendation[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const excluded = new Set(sanitizeExcludedMangaIds(excludedMangaIds));
  const recommendations: StoredRecommendation[] = [];

  for (const item of value as StoredRecommendation[]) {
    if (!item || typeof item !== "object" || typeof item.id !== "string") continue;
    if (seen.has(item.id) || excluded.has(item.id)) continue;
    if (Array.isArray(item.excludedReasons) && item.excludedReasons.length > 0) continue;
    const manga = MANGA_BY_ID.get(item.id);
    if (!manga) continue;
    seen.add(item.id);
    recommendations.push({
      ...item,
      ...manga,
      id: manga.id,
      excludedReasons: [],
    });
    if (recommendations.length >= MAX_RESTORE_RECOMMENDATIONS) break;
  }
  return recommendations;
}
