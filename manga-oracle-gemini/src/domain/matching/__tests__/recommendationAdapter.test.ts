import assert from "node:assert/strict";
import test from "node:test";
import { filterVisibleRecommendations, getMatchPresentation } from "../presentation";
import {
  attachMatchingV2,
  attachMatchingV2AndFilter,
  buildFreeTextAvoidances,
  filterBlockedRecommendations,
  isBlockedRecommendation,
  isMatchingV2Enabled,
  isMatchingV2RankingEnabled,
  MATCHING_V2_RESPONSE_VERSION,
} from "../recommendationAdapter";
import type { MatchResult } from "../types";

const diagnosisAnswers = {
  setting: ["fantasy"],
  elements: ["adventure", "battle"],
  tone: ["burning"],
  protagonist: ["underdog_growth"],
};

function matchResult(
  mangaId: string,
  overrides: Partial<MatchResult> = {},
): MatchResult {
  return {
    mangaId,
    rawScore: 0.75,
    displayScore: 82,
    rankingScore: 80,
    confidenceScore: 0.7,
    confidenceLabel: "medium",
    excluded: false,
    matchedTraits: [],
    cautionTraits: [],
    excludedReasons: [],
    evaluatedFeatureCount: 6,
    reason: "test result",
    ...overrides,
    coverage: overrides.coverage ?? {
      requestedWeight: 6,
      evaluatedWeight: 6,
      ratio: 1,
    },
  };
}

test("the feature flag is safe-off unless explicitly true", () => {
  assert.equal(isMatchingV2Enabled(undefined), false);
  assert.equal(isMatchingV2Enabled("false"), false);
  assert.equal(isMatchingV2Enabled("TRUE"), true);
  assert.equal(isMatchingV2RankingEnabled(undefined), false);
  assert.equal(isMatchingV2RankingEnabled("false"), false);
  assert.equal(isMatchingV2RankingEnabled("TRUE"), true);
});

test("ranking flag reorders only scored slots and preserves unscored candidates", () => {
  const payload = {
    recommendations: [
      { id: "one_piece", rank: 1 },
      { id: "outside-v2", rank: 2 },
      { id: "jjk", rank: 3 },
    ],
  };
  const result = attachMatchingV2(payload, {
    enabled: true,
    pilotProfilesEnabled: true,
    rankingEnabled: true,
    answers: diagnosisAnswers,
    diagnosisType: "detailed",
    calculateMatchFn: (_user, manga) => matchResult(manga.mangaId, {
      displayScore: manga.mangaId === "jjk" ? 95 : 40,
      confidenceScore: 0.8,
    }),
  });
  assert.deepEqual(result.recommendations?.map((item) => item.id), ["jjk", "outside-v2", "one_piece"]);
});

test("disabled V2 preserves recommendations and returns null V2 fields", () => {
  const payload = {
    source: "gemini",
    recommendations: [{ id: "one_piece", rank: 1, reason: "legacy reason" }],
  };
  const result = attachMatchingV2(payload, { enabled: false });
  const recommendation = result.recommendations?.[0];

  assert.equal(result.source, "gemini");
  assert.equal(recommendation?.id, "one_piece");
  assert.equal(recommendation?.reason, "legacy reason");
  assert.equal(recommendation?.matchScore, null);
  assert.equal(recommendation?.matchConfidence, null);
  assert.equal(recommendation?.matchVersion, null);
});

test("enabled V2 enriches only pilot titles without changing order", () => {
  const payload = {
    recommendations: [
      { id: "non_pilot_title", rank: 1, title_ja: "Non Pilot" },
      { id: "one_piece", rank: 2, title_ja: "ONE PIECE" },
      { id: "frieren", rank: 3, title_ja: "Frieren" },
    ],
  };
  const result = attachMatchingV2(payload, {
    enabled: true,
    pilotProfilesEnabled: true,
    answers: diagnosisAnswers,
    diagnosisType: "detailed",
  });
  const recommendations = result.recommendations || [];

  assert.deepEqual(recommendations.map((item) => item.id), ["non_pilot_title", "one_piece", "frieren"]);
  assert.equal(recommendations[0].matchScore, null);
  assert.equal(recommendations[0].matchVersion, null);
  assert.equal(typeof recommendations[1].matchScore, "number");
  assert.equal(recommendations[1].matchVersion, MATCHING_V2_RESPONSE_VERSION);
  assert.ok(Array.isArray(recommendations[1].matchedTraits));
  assert.equal(typeof recommendations[1].matchConfidence, "object");
});

test("V2 score is independent from Gemini wording and legacy rank", () => {
  const first = attachMatchingV2({
    recommendations: [{ id: "one_piece", rank: 1, reason: "first wording" }],
  }, { enabled: true, pilotProfilesEnabled: true, answers: diagnosisAnswers, diagnosisType: "detailed" });
  const second = attachMatchingV2({
    recommendations: [{ id: "one_piece", rank: 17, reason: "completely different wording" }],
  }, { enabled: true, pilotProfilesEnabled: true, answers: diagnosisAnswers, diagnosisType: "detailed" });

  assert.equal(first.recommendations?.[0].matchScore, second.recommendations?.[0].matchScore);
  assert.equal(first.recommendations?.[0].matchConfidence?.score, second.recommendations?.[0].matchConfidence?.score);
  assert.deepEqual(first.recommendations?.[0].matchedTraits, second.recommendations?.[0].matchedTraits);
  assert.deepEqual(first.recommendations?.[0].cautionTraits, second.recommendations?.[0].cautionTraits);
});

test("blocked pilot titles are removed while remaining recommendation order is preserved", () => {
  const payload = {
    recommendations: [
      { id: "one_piece", rank: 1 },
      { id: "non_pilot_title", rank: 2 },
      { id: "frieren", rank: 3 },
      { id: "blue_lock", rank: 4 },
    ],
  };
  const result = attachMatchingV2AndFilter(payload, {
    enabled: true,
    pilotProfilesEnabled: true,
    answers: diagnosisAnswers,
    diagnosisType: "detailed",
    calculateMatchFn: (_user, manga) => (
      manga.mangaId === "one_piece" || manga.mangaId === "blue_lock"
        ? matchResult(manga.mangaId, {
          displayScore: null,
          rankingScore: -1,
          excluded: true,
          excludedReasons: ["blocked by test"],
        })
        : matchResult(manga.mangaId)
    ),
  });

  assert.deepEqual(result.recommendations?.map((item) => item.id), ["non_pilot_title", "frieren"]);
});

test("dislike cautions remain in the final recommendation array", () => {
  const result = attachMatchingV2AndFilter({
    recommendations: [{ id: "one_piece", rank: 1 }],
  }, {
    enabled: true,
    pilotProfilesEnabled: true,
    answers: diagnosisAnswers,
    diagnosisType: "detailed",
    calculateMatchFn: (_user, manga) => matchResult(manga.mangaId, {
      displayScore: 61,
      cautionTraits: [{
        key: "violence",
        label: "暴力描写",
        userTarget: 0.3,
        mangaValue: 0.8,
        penalty: 20,
      }],
    }),
  });

  assert.equal(result.recommendations?.length, 1);
  assert.equal(result.recommendations?.[0].matchScore, 61);
  assert.equal(result.recommendations?.[0].cautionTraits?.[0].key, "violence");
});

test("unscored non-pilot, disabled, and calculation-error recommendations are retained", (context) => {
  context.mock.method(console, "error", () => {});
  const nonPilot = attachMatchingV2AndFilter({ recommendations: [{ id: "non_pilot_title" }] }, {
    enabled: true,
    pilotProfilesEnabled: true,
    answers: diagnosisAnswers,
  });
  const disabled = attachMatchingV2AndFilter({ recommendations: [{ id: "one_piece" }] }, { enabled: false });
  const failed = attachMatchingV2AndFilter({ recommendations: [{ id: "one_piece" }] }, {
    enabled: true,
    pilotProfilesEnabled: true,
    answers: diagnosisAnswers,
    calculateMatchFn: () => { throw new Error("test calculation failure"); },
  });

  [nonPilot, disabled, failed].forEach((result) => {
    assert.equal(result.recommendations?.length, 1);
    assert.equal(result.recommendations?.[0].matchScore, null);
    assert.deepEqual(result.recommendations?.[0].excludedReasons, []);
  });
});

test("zero blocked recommendations leave the array content unchanged", () => {
  const recommendations = [{ id: "alpha", excludedReasons: [] }, { id: "beta" }];
  assert.equal(filterBlockedRecommendations(recommendations).length, 2);
  assert.deepEqual(filterBlockedRecommendations(recommendations), recommendations);
  assert.equal(isBlockedRecommendation(recommendations[0]), false);
});

test("normal, preview, and fallback payload shapes all remove blocked recommendations", () => {
  const payloads = [
    { source: "gemini", recommendations: [{ id: "one_piece" }, { id: "outside" }] },
    { preview: true, recommendations: [{ id: "one_piece" }, { id: "outside" }] },
    { fallback: true, recommendations: [{ id: "one_piece" }, { id: "outside" }] },
  ];

  payloads.forEach((payload) => {
    const result = attachMatchingV2AndFilter(payload, {
      enabled: true,
      pilotProfilesEnabled: true,
      answers: diagnosisAnswers,
      calculateMatchFn: (_user, manga) => matchResult(manga.mangaId, {
        displayScore: null,
        rankingScore: -1,
        excluded: true,
        excludedReasons: ["blocked by test"],
      }),
    });
    assert.deepEqual(result.recommendations?.map((item) => item.id), ["outside"]);
  });
});

test("fallback payloads still receive the same pilot enrichment", () => {
  const result = attachMatchingV2({
    fallback: true,
    recommendations: [{ id: "blue_lock", rank: 1 }],
  }, { enabled: true, pilotProfilesEnabled: true, answers: { elements: ["sports"] }, diagnosisType: "simple" });

  assert.equal(result.fallback, true);
  assert.equal(result.recommendations?.[0].matchVersion, MATCHING_V2_RESPONSE_VERSION);
  assert.equal(typeof result.recommendations?.[0].matchScore, "number");
});

test("a V2 calculation failure does not drop the recommendation payload", (context) => {
  context.mock.method(console, "error", () => {});
  const result = attachMatchingV2({
    source: "gemini",
    recommendations: [{ id: "one_piece", rank: 1, reason: "keep this" }],
  }, {
    enabled: true,
    pilotProfilesEnabled: true,
    answers: diagnosisAnswers,
    diagnosisType: "detailed",
    calculateMatchFn: () => { throw new Error("test calculation failure"); },
  });

  assert.equal(result.source, "gemini");
  assert.equal(result.recommendations?.[0].reason, "keep this");
  assert.equal(result.recommendations?.[0].matchScore, null);
  assert.equal(result.recommendations?.[0].matchVersion, null);
});

test("V2 can calculate without optional free text", () => {
  const result = attachMatchingV2({
    recommendations: [{ id: "frieren", rank: 1 }],
  }, { enabled: true, pilotProfilesEnabled: true, answers: diagnosisAnswers, diagnosisType: "detailed" });

  assert.equal(typeof result.recommendations?.[0].matchScore, "number");
});

test("clear free-text dislikes become deterministic avoidances", () => {
  const avoidances = buildFreeTextAvoidances("グロい描写と暴力は苦手。キャラが死ぬ作品も避けたい");
  assert.equal(avoidances.gore?.mode, "block");
  assert.equal(avoidances.violence?.mode, "block");
  assert.equal(avoidances.characterDeath?.mode, "dislike");
  assert.deepEqual(buildFreeTextAvoidances("自由な感想です"), {});
});

test("presentation shows scores only when a real V2 score exists", () => {
  const scored = getMatchPresentation({
    matchScore: 87.4,
    matchConfidence: { score: 0.82, label: "high" },
    matchedTraits: [{ key: "action", label: "アクション" }],
  }, "ja");
  const unscored = getMatchPresentation({ matchScore: null }, "ja");

  assert.equal(scored.hasScore, true);
  assert.equal(scored.score, 87);
  assert.equal(scored.confidence, "高");
  assert.equal(scored.matchedTraits.length, 1);
  assert.equal(unscored.hasScore, false);
  assert.equal(unscored.score, null);
  assert.equal(unscored.heading, "おすすめ候補");
});

test("presentation and UI filtering never expose blocked recommendations as candidates", () => {
  const blocked = {
    id: "blocked",
    matchScore: null,
    excludedReasons: ["blocked by test"],
  };
  const unscored = { id: "outside", matchScore: null, excludedReasons: [] };
  const blockedPresentation = getMatchPresentation(blocked, "ja");
  const visible = filterVisibleRecommendations([blocked, unscored]);

  assert.equal(blockedPresentation.hidden, true);
  assert.equal(blockedPresentation.heading, null);
  assert.notEqual(blockedPresentation.heading, "おすすめ候補");
  assert.deepEqual(visible.map((item) => item.id), ["outside"]);
  assert.equal(getMatchPresentation(unscored, "ja").heading, "おすすめ候補");
});

test("presentation score is independent from recommendation rank and index", () => {
  const first = {
    rank: 1,
    index: 0,
    matchScore: 87.4,
    matchConfidence: { score: 0.82, label: "high" as const },
    matchedTraits: [{ key: "action", label: "アクション" }],
    cautionTraits: [{ key: "complexity", label: "複雑さ" }],
  };
  const second = { ...first, rank: 19, index: 18 };

  assert.deepEqual(getMatchPresentation(first, "ja"), getMatchPresentation(second, "ja"));
});
