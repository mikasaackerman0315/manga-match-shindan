import { isExcludedEditionTitle } from "./candidateValidator";
import type { EditionType, MangaMetadataProvider, MangaSourceCandidate, MangaSourceResult } from "./types";

function editionType(title: string): EditionType {
  if (/文庫/.test(title)) return "bunko";
  if (/完全版/.test(title)) return "complete";
  if (/新装版/.test(title)) return "new_edition";
  if (/合本|総集編|オムニバス/.test(title)) return "omnibus";
  if (/外伝|スピンオフ/.test(title)) return "spin_off";
  return "standard";
}

export function normalizeIsbn13(value: unknown): string | null {
  const normalized = `${value || ""}`.replace(/\D/g, "");
  return normalized.length === 13 ? normalized : null;
}

export function extractVolumeNumber(title: string): number | null {
  const normalized = title.normalize("NFKC");
  const match = normalized.match(/(?:第\s*)?(\d{1,3})\s*(?:巻|巻目|$)/) || normalized.match(/(?:vol(?:ume)?\.?\s*)(\d{1,3})/i);
  const value = match ? Number(match[1]) : NaN;
  return Number.isInteger(value) && value > 0 && value < 500 ? value : null;
}

const RESPONSE_CACHE = new Map<string, { expiresAt: number; value: unknown }>();

async function fetchJson(url: string, init: RequestInit | undefined, fetchFn: typeof fetch): Promise<unknown> {
  const cached = RESPONSE_CACHE.get(url);
  if (!init?.method && cached && cached.expiresAt > Date.now()) return cached.value;
  const response = await fetchFn(url, { ...init, signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`metadata_provider_${response.status}`);
  const value: unknown = await response.json();
  if (!init?.method) RESPONSE_CACHE.set(url, { expiresAt: Date.now() + 5 * 60 * 1000, value });
  return value;
}

export class GoogleBooksProvider implements MangaMetadataProvider {
  name = "google_books";
  constructor(private apiKey = process.env.GOOGLE_BOOKS_API_KEY || "", private fetchFn: typeof fetch = fetch) {}
  async searchSeries(input: { title: string; authorNames: string[] }): Promise<MangaSourceCandidate[]> {
    const query = encodeURIComponent(`intitle:${input.title}${input.authorNames[0] ? ` inauthor:${input.authorNames[0]}` : ""}`);
    const key = this.apiKey ? `&key=${encodeURIComponent(this.apiKey)}` : "";
    const data = await fetchJson(`https://www.googleapis.com/books/v1/volumes?q=${query}&maxResults=10&printType=books${key}`, undefined, this.fetchFn) as { items?: Array<{ id: string; selfLink?: string; volumeInfo?: Record<string, unknown> }> };
    return (data.items || []).map((item) => {
      const info = item.volumeInfo || {};
      const title = `${info.title || ""}${info.subtitle ? ` ${info.subtitle}` : ""}`;
      const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers as Array<{ type?: string; identifier?: string }> : [];
      return {
        sourceId: item.id,
        title,
        authors: Array.isArray(info.authors) ? info.authors.map(String) : [],
        publisher: typeof info.publisher === "string" ? info.publisher : null,
        productUrl: typeof info.infoLink === "string" ? info.infoLink : null,
        imageUrl: typeof (info.imageLinks as { thumbnail?: unknown } | undefined)?.thumbnail === "string" ? (info.imageLinks as { thumbnail: string }).thumbnail : null,
        isbn10: identifiers.find((identifier) => identifier.type === "ISBN_10")?.identifier || null,
        isbn13: normalizeIsbn13(identifiers.find((identifier) => identifier.type === "ISBN_13")?.identifier),
        volumeNumber: extractVolumeNumber(title),
        releaseDate: typeof info.publishedDate === "string" ? info.publishedDate : null,
        editionType: editionType(title), sourceType: this.name, sourceUrl: item.selfLink || `https://www.googleapis.com/books/v1/volumes/${item.id}`,
      };
    }).filter((item) => item.title && !isExcludedEditionTitle(item.title));
  }
  async fetchSeriesDetails(candidate: MangaSourceCandidate): Promise<MangaSourceResult> {
    return { candidate, publicationStatus: "unknown", totalVolumes: candidate.volumeNumber, evidence: [{ sourceType: this.name, sourceUrl: candidate.sourceUrl, fetchedAt: new Date().toISOString(), confidence: 0.72, data: candidate }] };
  }
}

export class RakutenBooksProvider implements MangaMetadataProvider {
  name = "rakuten_books";
  constructor(private appId = process.env.RAKUTEN_APP_ID || "", private accessKey = process.env.RAKUTEN_ACCESS_KEY || "", private fetchFn: typeof fetch = fetch) {}
  async searchSeries(input: { title: string; authorNames: string[] }): Promise<MangaSourceCandidate[]> {
    if (!this.appId) return [];
    const params = new URLSearchParams({ title: input.title, booksGenreId: "001001", applicationId: this.appId, hits: "30" });
    if (input.authorNames[0]) params.set("author", input.authorNames[0]);
    const headers = this.accessKey ? { Authorization: `Bearer ${this.accessKey}` } : undefined;
    const data = await fetchJson(`https://app.rakuten.co.jp/services/api/BooksBook/Search/20170404?${params}`, { headers }, this.fetchFn) as { Items?: Array<{ Item?: Record<string, unknown> }> };
    return (data.Items || []).map(({ Item = {} }) => {
      const title = String(Item.title || "");
      return {
        sourceId: String(Item.isbn || Item.itemUrl || title), title,
        authors: String(Item.author || "").split(/[／,/]/).filter(Boolean), publisher: typeof Item.publisherName === "string" ? Item.publisherName : null,
        productUrl: typeof Item.itemUrl === "string" ? Item.itemUrl : null, imageUrl: typeof Item.largeImageUrl === "string" ? Item.largeImageUrl : null,
        isbn10: null, isbn13: normalizeIsbn13(Item.isbn), volumeNumber: extractVolumeNumber(title), releaseDate: typeof Item.salesDate === "string" ? Item.salesDate : null,
        editionType: editionType(title), sourceType: this.name, sourceUrl: typeof Item.itemUrl === "string" ? Item.itemUrl : "https://books.rakuten.co.jp/",
      };
    }).filter((item) => item.title && !isExcludedEditionTitle(item.title));
  }
  async fetchSeriesDetails(candidate: MangaSourceCandidate): Promise<MangaSourceResult> {
    return { candidate, publicationStatus: "unknown", totalVolumes: candidate.volumeNumber, evidence: [{ sourceType: this.name, sourceUrl: candidate.sourceUrl, fetchedAt: new Date().toISOString(), confidence: 0.78, data: candidate }] };
  }
}

export class OpenBdProvider implements MangaMetadataProvider {
  name = "openbd";
  constructor(private fetchFn: typeof fetch = fetch) {}
  async searchSeries(): Promise<MangaSourceCandidate[]> { return []; }
  async fetchByIsbn(isbn: string): Promise<MangaSourceCandidate | null> {
    const data = await fetchJson(`https://api.openbd.jp/v1/get?isbn=${encodeURIComponent(isbn)}`, undefined, this.fetchFn) as Array<Record<string, unknown> | null>;
    const item = data[0];
    if (!item) return null;
    const summary = item.summary as Record<string, unknown> | undefined;
    const title = String(summary?.title || "");
    return {
      sourceId: isbn, title, authors: [String(summary?.author || "")].filter(Boolean), publisher: typeof summary?.publisher === "string" ? summary.publisher : null,
      productUrl: null, imageUrl: typeof summary?.cover === "string" ? summary.cover : null, isbn10: null, isbn13: normalizeIsbn13(summary?.isbn || isbn),
      volumeNumber: extractVolumeNumber(title), releaseDate: typeof summary?.pubdate === "string" ? summary.pubdate : null, editionType: editionType(title),
      sourceType: this.name, sourceUrl: `https://api.openbd.jp/v1/get?isbn=${encodeURIComponent(isbn)}`,
    };
  }
  async fetchSeriesDetails(candidate: MangaSourceCandidate): Promise<MangaSourceResult> {
    return { candidate, publicationStatus: "unknown", totalVolumes: candidate.volumeNumber, evidence: [{ sourceType: this.name, sourceUrl: candidate.sourceUrl, fetchedAt: new Date().toISOString(), confidence: 0.82, data: candidate }] };
  }
}

export function createMetadataProviders(): MangaMetadataProvider[] {
  return [new RakutenBooksProvider(), new GoogleBooksProvider(), new OpenBdProvider()];
}
