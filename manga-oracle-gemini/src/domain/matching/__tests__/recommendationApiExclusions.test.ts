import assert from "node:assert/strict";
import test from "node:test";
import { QUESTIONS_SIMPLE } from "../../../data/questions";
import { POST as recommend } from "../../../app/api/recommend/route";
import { POST as restore } from "../../../app/api/recommend/restore/route";
import { filterExcludedPayload } from "../recommendationExclusions";
import { sanitizeRecommendationsForRestore } from "../restoreRecommendations";
import { MATCHING_V2_MANGA_FEATURES } from "../expandedProfiles";

const answers = { setting: ["fantasy"], elements: ["battle"], tone: ["serious"] };

test("normal, preview, and fallback payload shapes share the same final exclusion defense", () => {
  const payloads = [
    { source: "gemini", recommendations: [{ id: "one_piece" }, { id: "jjk" }] },
    { preview: true, recommendations: [{ id: "one_piece" }, { id: "jjk" }] },
    { fallback: true, recommendations: [{ id: "one_piece" }, { id: "jjk" }] },
  ];
  payloads.forEach((payload) => {
    const filtered = filterExcludedPayload(payload, ["one_piece"]);
    assert.deepEqual((filtered.recommendations as any[]).map((item) => item.id), ["jjk"]);
  });
});

test("preview API accepts malformed exclusions safely and excludes valid ids", async () => {
  const baselineResponse = await recommend(new Request("http://localhost/api/recommend", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "persistence-test-1" },
    body: JSON.stringify({ answers, questions: QUESTIONS_SIMPLE, language: "ja", diagnosisType: "simple", excludedMangaIds: [null, "../bad"] }),
  }));
  assert.equal(baselineResponse.status, 200);
  const baseline = await baselineResponse.json();
  const excludedId = baseline.recommendations[0].id;

  const excludedResponse = await recommend(new Request("http://localhost/api/recommend", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "persistence-test-2" },
    body: JSON.stringify({ answers, questions: QUESTIONS_SIMPLE, language: "ja", diagnosisType: "simple", excludedMangaIds: [excludedId, excludedId, 4] }),
  }));
  assert.equal(excludedResponse.status, 200);
  const excluded = await excludedResponse.json();
  assert.equal(excluded.recommendations.some((item: any) => item.id === excludedId), false);
});

test("restore drops missing, blocked, and hidden manga and does not trust stored scores", async () => {
  const raw = [
    { id: "one_piece", matchScore: 99, matchVersion: "forged" },
    { id: "jjk", matchScore: 98, excludedReasons: ["blocked"] },
    { id: "missing_title", matchScore: 97 },
  ];
  assert.deepEqual(sanitizeRecommendationsForRestore(raw, ["one_piece"]), []);

  const response = await restore(new Request("http://localhost/api/recommend/restore", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ diagnosisType: "simple", answers, recommendations: raw, excludedMangaIds: [] }),
  }));
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.deepEqual(payload.recommendations.map((item: any) => item.id), ["one_piece"]);
  assert.equal(payload.recommendations[0].matchScore, null);
  assert.equal(payload.recommendations[0].matchVersion, null);
});

test("restore rechecks current pilot eligibility and leaves review-only titles unscored", async () => {
  const prior = {
    enabled: process.env.MATCHING_V2_ENABLED,
    pilot: process.env.MATCHING_V2_PILOT_PROFILES_ENABLED,
    expanded: process.env.MATCHING_V2_EXPANDED_PROFILES_ENABLED,
  };
  process.env.MATCHING_V2_ENABLED = "true";
  process.env.MATCHING_V2_PILOT_PROFILES_ENABLED = "true";
  process.env.MATCHING_V2_EXPANDED_PROFILES_ENABLED = "true";
  try {
    const reviewOnly = MATCHING_V2_MANGA_FEATURES.find((profile) => profile.eligibility === "review_only");
    assert.ok(reviewOnly);
    const response = await restore(new Request("http://localhost/api/recommend/restore", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        diagnosisType: "simple",
        answers,
        recommendations: [
          { id: "one_piece", matchScore: 12, matchVersion: "old" },
          { id: reviewOnly.mangaId, matchScore: 99, matchVersion: "forged" },
        ],
      }),
    }));
    const payload = await response.json();
    const pilot = payload.recommendations.find((item: any) => item.id === "one_piece");
    const review = payload.recommendations.find((item: any) => item.id === reviewOnly.mangaId);
    assert.equal(typeof pilot.matchScore, "number");
    assert.equal(pilot.matchVersion, "v2-calibrated-1");
    assert.equal(review.matchScore, null);
    assert.equal(review.matchVersion, null);
  } finally {
    if (prior.enabled === undefined) delete process.env.MATCHING_V2_ENABLED;
    else process.env.MATCHING_V2_ENABLED = prior.enabled;
    if (prior.pilot === undefined) delete process.env.MATCHING_V2_PILOT_PROFILES_ENABLED;
    else process.env.MATCHING_V2_PILOT_PROFILES_ENABLED = prior.pilot;
    if (prior.expanded === undefined) delete process.env.MATCHING_V2_EXPANDED_PROFILES_ENABLED;
    else process.env.MATCHING_V2_EXPANDED_PROFILES_ENABLED = prior.expanded;
  }
});
