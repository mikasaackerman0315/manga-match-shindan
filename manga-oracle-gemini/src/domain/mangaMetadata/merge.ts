import type { MangaMetadataOverride } from "./types";

type StaticManga = Record<string, unknown> & { id: string; volumes?: number; status?: string };

export function mergeMangaMetadata<T extends StaticManga>(manga: T, override?: MangaMetadataOverride): T {
  if (!override || override.reviewStatus === "unverified") return manga;
  return {
    ...manga,
    volumes: override.volumes ?? manga.volumes,
    status: override.publicationStatus === "unknown" ? manga.status : override.publicationStatus,
    latestReleaseDate: override.latestReleaseDate,
    publisher: override.publisher,
    officialUrl: override.officialUrl,
    metadataReviewStatus: override.reviewStatus,
  } as T;
}
