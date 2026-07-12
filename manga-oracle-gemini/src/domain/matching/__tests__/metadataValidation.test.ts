import assert from "node:assert/strict";
import test from "node:test";
import { isExcludedEditionTitle, validateMetadataCandidate } from "../../mangaMetadata/candidateValidator";
import { mergeMangaMetadata } from "../../mangaMetadata/merge";
import type { MangaSourceCandidate, SourceEvidence } from "../../mangaMetadata/types";

const candidate: MangaSourceCandidate = {
  sourceId: "isbn", title: "ONE PIECE 108", authors: ["尾田栄一郎"], publisher: "集英社",
  productUrl: "https://example.com/book", imageUrl: null, isbn10: null, isbn13: "9780000000001",
  volumeNumber: 108, releaseDate: "2024-01-01", editionType: "standard", sourceType: "test", sourceUrl: "https://example.com/source",
};
const evidence: SourceEvidence[] = ["official", "openbd"].map((sourceType) => ({ sourceType, sourceUrl: `https://example.com/${sourceType}`, fetchedAt: "2026-01-01T00:00:00.000Z", confidence: 0.9, data: {} }));

test("non-standard editions are rejected from automatic updates", () => {
  assert.equal(isExcludedEditionTitle("作品名 完全版 1"), true);
  const result = validateMetadataCandidate({ mangaId: "one_piece", title: "ONE PIECE", authors: ["尾田栄一郎"], currentVolumes: 108, currentStatus: "ongoing", candidate: { ...candidate, title: "ONE PIECE 完全版", editionType: "complete" }, evidence });
  assert.equal(result.decision, "needs_review");
  assert.ok(result.conflicts.includes("non_standard_edition"));
});

test("a lower volume count is never auto-approved", () => {
  const result = validateMetadataCandidate({ mangaId: "one_piece", title: "ONE PIECE", authors: ["尾田栄一郎"], currentVolumes: 108, currentStatus: "ongoing", candidate: { ...candidate, volumeNumber: 107 }, evidence });
  assert.equal(result.decision, "needs_review");
  assert.ok(result.conflicts.includes("volume_decrease"));
});

test("unverified metadata never overwrites the static database", () => {
  const manga = { id: "one_piece", volumes: 108, status: "ongoing" };
  const merged = mergeMangaMetadata(manga, { mangaId: "one_piece", volumes: 109, publicationStatus: "ongoing", latestReleaseDate: null, publisher: null, officialUrl: null, verifiedAt: null, reviewStatus: "unverified" });
  assert.equal(merged.volumes, 108);
});
