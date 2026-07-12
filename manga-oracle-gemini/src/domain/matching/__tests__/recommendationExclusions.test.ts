import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_EXCLUDED_MANGA_IDS,
  filterExcludedCandidatePool,
  filterExcludedPayload,
  filterExcludedRecommendations,
  sanitizeExcludedMangaIds,
} from "../recommendationExclusions";

test("excluded manga ids are validated, deduplicated, and capped", () => {
  const many = Array.from({ length: MAX_EXCLUDED_MANGA_IDS + 20 }, (_, index) => `manga_${index}`);
  const sanitized = sanitizeExcludedMangaIds(["one_piece", "one_piece", "../bad", 4, ...many]);
  assert.equal(sanitized[0], "one_piece");
  assert.equal(sanitized.filter((id) => id === "one_piece").length, 1);
  assert.equal(sanitized.includes("../bad"), false);
  assert.equal(sanitized.length, MAX_EXCLUDED_MANGA_IDS);
});

test("all exclusion helpers preserve the order of remaining recommendations", () => {
  const recommendations = [{ id: "alpha" }, { id: "beta" }, { id: "gamma" }];
  assert.deepEqual(filterExcludedRecommendations(recommendations, ["beta"]).map((item) => item.id), ["alpha", "gamma"]);
  assert.deepEqual(filterExcludedCandidatePool(recommendations.map((manga) => ({ manga })), ["beta"]).map((item) => item.manga.id), ["alpha", "gamma"]);
  assert.deepEqual((filterExcludedPayload({ recommendations }, ["beta"]) as any).recommendations.map((item: any) => item.id), ["alpha", "gamma"]);
});
