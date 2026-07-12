import { validateMetadataCandidate } from "./candidateValidator";
import { OpenBdProvider } from "./providers";
import type { MangaMetadataProvider, MangaUpdateCandidate, PublicationStatus, SourceEvidence } from "./types";

type RefreshManga = { id: string; title_ja?: string; title_en?: string; author?: string; volumes?: number; status?: string };
type RefreshOptions = { providers: MangaMetadataProvider[]; delayMs?: number; onError?: (message: string) => void };

function status(value: string | undefined): PublicationStatus {
  return ["ongoing", "completed", "hiatus", "cancelled"].includes(value || "") ? value as PublicationStatus : "unknown";
}

function wait(ms: number): Promise<void> { return new Promise((resolve) => setTimeout(resolve, ms)); }

export async function refreshMetadataCandidates(manga: RefreshManga, options: RefreshOptions): Promise<MangaUpdateCandidate[]> {
  const title = manga.title_ja || manga.title_en || manga.id;
  const authors = manga.author ? [manga.author] : [];
  const candidates: MangaUpdateCandidate[] = [];
  for (const provider of options.providers) {
    if (provider instanceof OpenBdProvider) continue;
    try {
      const found = await provider.searchSeries({ title, authorNames: authors });
      for (const sourceCandidate of found.slice(0, 5)) {
        const result = await provider.fetchSeriesDetails(sourceCandidate);
        const evidence: SourceEvidence[] = [...result.evidence];
        const openBd = options.providers.find((item): item is OpenBdProvider => item instanceof OpenBdProvider);
        if (openBd && sourceCandidate.isbn13) {
          try {
            const openBdCandidate = await openBd.fetchByIsbn(sourceCandidate.isbn13);
            if (openBdCandidate) evidence.push(...(await openBd.fetchSeriesDetails(openBdCandidate)).evidence);
          } catch (error) {
            options.onError?.(`${manga.id}:openbd:${error instanceof Error ? error.message : "unknown"}`);
          }
        }
        candidates.push(validateMetadataCandidate({
          mangaId: manga.id, title, authors, currentVolumes: manga.volumes || null,
          currentStatus: status(manga.status), candidate: sourceCandidate, evidence,
        }));
      }
    } catch (error) {
      options.onError?.(`${manga.id}:${provider.name}:${error instanceof Error ? error.message : "unknown"}`);
    }
    if (options.delayMs) await wait(options.delayMs);
  }
  return candidates.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
}

export async function refreshMetadataBatch(mangaList: RefreshManga[], options: RefreshOptions & { limit?: number }): Promise<{
  candidates: MangaUpdateCandidate[];
  errors: string[];
}> {
  const errors: string[] = [];
  const candidates: MangaUpdateCandidate[] = [];
  for (const manga of mangaList.slice(0, options.limit || 20)) {
    candidates.push(...await refreshMetadataCandidates(manga, { ...options, onError: (message) => { errors.push(message); options.onError?.(message); } }));
  }
  return { candidates, errors };
}
