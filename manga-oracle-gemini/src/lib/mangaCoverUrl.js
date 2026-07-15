const HTTPS_UPGRADE_HOSTS = new Set([
  "books.google.com",
  "books.googleusercontent.com",
  "books.google.co.jp",
  "thumbnail.image.rakuten.co.jp",
  "cdn.myanimelist.net",
  "s4.anilist.co",
]);

export function normalizeMangaCoverUrl(value) {
  if (typeof value !== "string") return "";

  const trimmed = value.replaceAll("&amp;", "&").trim();
  if (!trimmed || trimmed === "undefined" || trimmed === "null") return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.protocol === "https:") return url.toString();
    if (url.protocol === "http:" && HTTPS_UPGRADE_HOSTS.has(url.hostname)) {
      url.protocol = "https:";
      return url.toString();
    }
  } catch {
    return "";
  }

  return "";
}

export function resolveMangaCoverUrl(manga) {
  if (!manga) return "";

  const candidates = [
    manga.coverImageUrl,
    manga.coverUrl,
    manga.cover,
    manga.imageUrl,
    manga.image,
    manga.thumbnailUrl,
    manga.thumbnail,
    manga.largeImageUrl,
    manga.mediumImageUrl,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeMangaCoverUrl(candidate);
    if (normalized) return normalized;
  }

  return "";
}

export async function searchMangaCoverProviderSafely(search, params) {
  try {
    return await search(params);
  } catch {
    return [];
  }
}
