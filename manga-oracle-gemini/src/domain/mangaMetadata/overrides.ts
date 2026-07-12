import type { MangaMetadataOverride } from "./types";

// Static DB remains the source of truth. Only reviewed corrections belong here.
export const MANGA_METADATA_OVERRIDES: Record<string, MangaMetadataOverride> = {};

export function getMangaMetadataOverride(mangaId: string): MangaMetadataOverride | undefined {
  return MANGA_METADATA_OVERRIDES[mangaId];
}
