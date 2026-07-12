import type { MangaSourceCandidate, MangaUpdateCandidate, PublicationStatus, SourceEvidence } from "./types";

const EXCLUDED_EDITION_PATTERN = /(文庫|完全版|新装版|合本|愛蔵版|廉価版|特装版|限定版|セット|全巻|公式ガイド|ファンブック|画集|外伝|スピンオフ)/i;

function normalize(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
}

function titleScore(expected: string, actual: string): number {
  const a = normalize(expected);
  const b = normalize(actual);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.82;
  return 0;
}

function authorScore(expected: string[], actual: string[]): number {
  if (!expected.length || !actual.length) return 0.45;
  const actualNormalized = actual.map(normalize);
  return expected.some((author) => actualNormalized.some((item) => item.includes(normalize(author)) || normalize(author).includes(item))) ? 1 : 0;
}

export function validateMetadataCandidate(input: {
  mangaId: string;
  title: string;
  authors: string[];
  currentVolumes: number | null;
  currentStatus: PublicationStatus;
  candidate: MangaSourceCandidate;
  evidence: SourceEvidence[];
  now?: string;
}): MangaUpdateCandidate {
  const conflicts: string[] = [];
  const titleMatch = titleScore(input.title, input.candidate.title);
  const authorMatch = authorScore(input.authors, input.candidate.authors);
  if (titleMatch < 0.8) conflicts.push("title_mismatch");
  if (authorMatch < 0.8) conflicts.push("author_mismatch");
  if (EXCLUDED_EDITION_PATTERN.test(input.candidate.title) || input.candidate.editionType !== "standard") conflicts.push("non_standard_edition");
  if (input.currentVolumes && input.candidate.volumeNumber && input.candidate.volumeNumber < input.currentVolumes) conflicts.push("volume_decrease");
  if (input.candidate.releaseDate && Date.parse(input.candidate.releaseDate) > Date.now() + 24 * 60 * 60 * 1000) conflicts.push("future_release_date");

  const publisherScore = input.candidate.publisher ? 1 : 0.5;
  const sourceScore = input.evidence.some((item) => item.sourceType.includes("official")) ? 1 : 0.75;
  const confidence = Number((titleMatch * 0.42 + authorMatch * 0.32 + publisherScore * 0.08 + sourceScore * 0.18).toFixed(3));
  const safeForAutoApproval = confidence >= 0.88 && conflicts.length === 0 && input.evidence.length >= 2;

  return {
    id: `${input.mangaId}-${normalize(input.candidate.sourceId).slice(0, 40)}`,
    mangaId: input.mangaId,
    proposedVolumes: input.candidate.volumeNumber,
    proposedReleaseDate: input.candidate.releaseDate,
    proposedStatus: input.currentStatus,
    confidence,
    evidence: input.evidence,
    conflicts,
    decision: safeForAutoApproval ? "auto_approved" : "needs_review",
    createdAt: input.now || new Date().toISOString(),
  };
}

export function isExcludedEditionTitle(title: string): boolean {
  return EXCLUDED_EDITION_PATTERN.test(title);
}
