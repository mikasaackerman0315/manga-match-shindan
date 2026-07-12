import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ALL_MANGA } from "../src/data/mangaCatalog";
import { validateMetadataCandidate } from "../src/domain/mangaMetadata/candidateValidator";
import { GoogleBooksProvider, OpenBdProvider, RakutenBooksProvider } from "../src/domain/mangaMetadata/providers";
import type { MangaSourceCandidate, SourceEvidence } from "../src/domain/mangaMetadata/types";

const TARGET_IDS = ["one_piece", "jjk", "blue_lock"];
const REPORT_DIR = path.join(process.cwd(), "reports", "manga-metadata");

type ProviderCheck = {
  provider: string;
  status: "success" | "key_missing" | "network_error" | "api_error" | "implementation_error" | "no_result";
  httpStatus: number | null;
  durationMs: number;
  candidates: MangaSourceCandidate[];
  error: string | null;
};

function classifyError(error: unknown): Pick<ProviderCheck, "status" | "httpStatus" | "error"> {
  const message = error instanceof Error ? error.message : String(error);
  const statusMatch = message.match(/metadata_provider_(\d{3})/);
  if (statusMatch) return { status: "api_error", httpStatus: Number(statusMatch[1]), error: message };
  if (/fetch failed|ENOTFOUND|ECONN|ETIMEDOUT|timeout|network/i.test(message)) {
    return { status: "network_error", httpStatus: null, error: message };
  }
  return { status: "implementation_error", httpStatus: null, error: message };
}

async function searchProvider(
  provider: GoogleBooksProvider | RakutenBooksProvider,
  manga: { title_ja: string; author?: string },
): Promise<ProviderCheck> {
  const startedAt = Date.now();
  try {
    const candidates = await provider.searchSeries({
      title: manga.title_ja,
      authorNames: manga.author ? manga.author.split(/[／/]/).filter(Boolean) : [],
    });
    return {
      provider: provider.name,
      status: candidates.length ? "success" : "no_result",
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
      candidates: candidates.slice(0, 3),
      error: null,
    };
  } catch (error) {
    return {
      provider: provider.name,
      ...classifyError(error),
      durationMs: Date.now() - startedAt,
      candidates: [],
    };
  }
}

async function checkOpenBd(candidate: MangaSourceCandidate | undefined): Promise<ProviderCheck> {
  const startedAt = Date.now();
  if (!candidate?.isbn13) {
    return { provider: "openbd", status: "no_result", httpStatus: null, durationMs: 0, candidates: [], error: "isbn13_not_available" };
  }
  try {
    const found = await new OpenBdProvider().fetchByIsbn(candidate.isbn13);
    return {
      provider: "openbd",
      status: found ? "success" : "no_result",
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
      candidates: found ? [found] : [],
      error: null,
    };
  } catch (error) {
    return { provider: "openbd", ...classifyError(error), durationMs: Date.now() - startedAt, candidates: [] };
  }
}

function evidenceFor(candidate: MangaSourceCandidate): SourceEvidence[] {
  return [{
    sourceType: candidate.sourceType,
    sourceUrl: candidate.sourceUrl,
    fetchedAt: new Date().toISOString(),
    confidence: candidate.sourceType === "openbd" ? 0.82 : candidate.sourceType === "rakuten_books" ? 0.78 : 0.72,
    data: candidate,
  }];
}

async function main(): Promise<void> {
  const generatedAt = new Date().toISOString();
  const rakutenConfigured = Boolean(process.env.RAKUTEN_APP_ID);
  const googleKeyConfigured = Boolean(process.env.GOOGLE_BOOKS_API_KEY);
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const google = new GoogleBooksProvider();
  const rakuten = new RakutenBooksProvider();
  const works = [];

  for (const mangaId of TARGET_IDS) {
    const manga = ALL_MANGA.find((item) => item.id === mangaId);
    if (!manga) throw new Error(`target_not_found:${mangaId}`);
    const googleResult = await searchProvider(google, manga);
    const rakutenResult: ProviderCheck = rakutenConfigured
      ? await searchProvider(rakuten, manga)
      : { provider: "rakuten_books", status: "key_missing", httpStatus: null, durationMs: 0, candidates: [], error: "RAKUTEN_APP_ID is not configured" };
    const primary = rakutenResult.candidates[0] || googleResult.candidates[0];
    const openBdResult = await checkOpenBd(primary);
    const allCandidates = [...rakutenResult.candidates, ...googleResult.candidates];
    const decisions = allCandidates.map((candidate) => validateMetadataCandidate({
      mangaId,
      title: manga.title_ja,
      authors: manga.author ? manga.author.split(/[／/]/).filter(Boolean) : [],
      currentVolumes: manga.volumes || null,
      currentStatus: ["ongoing", "completed", "hiatus"].includes(manga.status) ? manga.status : "unknown",
      candidate,
      evidence: [
        ...evidenceFor(candidate),
        ...openBdResult.candidates.filter((item) => item.isbn13 === candidate.isbn13).flatMap(evidenceFor),
      ],
      now: generatedAt,
    }));
    works.push({
      mangaId,
      title: manga.title_ja,
      author: manga.author,
      current: { volumes: manga.volumes, status: manga.status, year: manga.year },
      providerResults: [rakutenResult, googleResult, openBdResult],
      decisions,
      autoUpdateAllowed: decisions.some((decision) => decision.decision === "auto_approved"),
    });
  }

  const report = {
    generatedAt,
    mode: "dry-run",
    wroteDatabase: false,
    environment: {
      rakuten: { configured: rakutenConfigured, secretValueIncluded: false },
      googleBooks: { apiKeyConfigured: googleKeyConfigured, publicApiCanRunWithoutKey: true, secretValueIncluded: false },
      openbd: { configured: true, requiresKey: false },
      gemini: { configured: geminiConfigured, tested: false, reason: geminiConfigured ? "outside_metadata_dry_run_scope" : "key_missing" },
    },
    works,
  };
  await mkdir(REPORT_DIR, { recursive: true });
  await writeFile(path.join(REPORT_DIR, "live-provider-dry-run.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");

  const lines = [
    "# Live metadata provider dry-run",
    "",
    `- Generated: ${generatedAt}`,
    "- Mode: dry-run (no database or static manga data writes)",
    `- Rakuten: ${rakutenConfigured ? "configured and tested" : "not tested: RAKUTEN_APP_ID is missing"}`,
    `- Google Books: tested through ${googleKeyConfigured ? "configured key" : "public no-key access"}`,
    "- openBD: tested through ISBNs returned by the primary search provider",
    `- Gemini: ${geminiConfigured ? "configured but outside this metadata dry-run" : "not tested: GEMINI_API_KEY is missing"}`,
    "",
    ...works.flatMap((work) => [
      `## ${work.title} (${work.mangaId})`,
      "",
      `- Current: ${work.current.volumes} volumes / ${work.current.status} / ${work.current.year}`,
      `- Automatic update allowed: ${work.autoUpdateAllowed ? "yes" : "no"}`,
      ...work.providerResults.map((provider) => `- ${provider.provider}: ${provider.status}, HTTP ${provider.httpStatus ?? "n/a"}, ${provider.durationMs} ms, ${provider.candidates.length} candidate(s)${provider.error ? `, error=${provider.error}` : ""}`),
      ...work.decisions.map((decision) => `- Candidate ${decision.id}: ${decision.decision}, confidence=${decision.confidence}, conflicts=${decision.conflicts.join(",") || "none"}`),
      "",
    ]),
    "## Interpretation",
    "",
    "A successful HTTP response is not treated as an approved metadata update. Title/author/edition checks and multi-source evidence still determine the decision. Missing keys and provider failures are reported separately.",
    "",
  ];
  await writeFile(path.join(REPORT_DIR, "live-provider-dry-run.md"), lines.join("\n"), "utf8");
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
