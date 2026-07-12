export const MAX_EXCLUDED_MANGA_IDS = 300;
export const MAX_MANGA_ID_LENGTH = 128;

const MANGA_ID_PATTERN = /^[a-z0-9_]+$/;

type RecommendationLike = { id?: unknown };
type CandidateLike = { id?: unknown; manga?: { id?: unknown } };

export function sanitizeExcludedMangaIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const unique = new Set<string>();
  for (const candidate of value) {
    if (typeof candidate !== "string") continue;
    const mangaId = candidate.trim();
    if (!mangaId || mangaId.length > MAX_MANGA_ID_LENGTH || !MANGA_ID_PATTERN.test(mangaId)) continue;
    unique.add(mangaId);
    if (unique.size >= MAX_EXCLUDED_MANGA_IDS) break;
  }
  return [...unique];
}

export function filterExcludedRecommendations<T extends RecommendationLike>(
  recommendations: T[],
  excludedMangaIds: unknown,
): T[] {
  const excluded = new Set(sanitizeExcludedMangaIds(excludedMangaIds));
  if (excluded.size === 0) return recommendations;
  return recommendations.filter((recommendation) => (
    typeof recommendation?.id !== "string" || !excluded.has(recommendation.id)
  ));
}

export function filterExcludedCandidatePool<T extends CandidateLike>(
  candidates: T[],
  excludedMangaIds: unknown,
): T[] {
  const excluded = new Set(sanitizeExcludedMangaIds(excludedMangaIds));
  if (excluded.size === 0) return candidates;
  return candidates.filter((candidate) => {
    const mangaId = candidate?.manga?.id ?? candidate?.id;
    return typeof mangaId !== "string" || !excluded.has(mangaId);
  });
}

export function filterExcludedPayload<T extends Record<string, unknown>>(
  payload: T,
  excludedMangaIds: unknown,
): T {
  const recommendations = Array.isArray(payload?.recommendations)
    ? filterExcludedRecommendations(payload.recommendations as RecommendationLike[], excludedMangaIds)
    : [];
  return { ...payload, recommendations } as T;
}
