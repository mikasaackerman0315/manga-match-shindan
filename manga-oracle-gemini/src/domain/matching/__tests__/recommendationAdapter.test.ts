import assert from "node:assert/strict";
import test from "node:test";
import { getMatchPresentation } from "../presentation";
import {
  attachMatchingV2,
  buildFreeTextAvoidances,
  isMatchingV2Enabled,
  MATCHING_V2_RESPONSE_VERSION,
} from "../recommendationAdapter";

const diagnosisAnswers = {
  setting: ["fantasy"],
  elements: ["adventure", "battle"],
  tone: ["burning"],
  protagonist: ["underdog_growth"],
};

test("the feature flag is safe-off unless explicitly true", () => {
  assert.equal(isMatchingV2Enabled(undefined), false);
  assert.equal(isMatchingV2Enabled("false"), false);
  assert.equal(isMatchingV2Enabled("TRUE"), true);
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
  }, { enabled: true, answers: diagnosisAnswers, diagnosisType: "detailed" });
  const second = attachMatchingV2({
    recommendations: [{ id: "one_piece", rank: 17, reason: "completely different wording" }],
  }, { enabled: true, answers: diagnosisAnswers, diagnosisType: "detailed" });

  assert.equal(first.recommendations?.[0].matchScore, second.recommendations?.[0].matchScore);
  assert.equal(first.recommendations?.[0].matchConfidence?.score, second.recommendations?.[0].matchConfidence?.score);
});

test("fallback payloads still receive the same pilot enrichment", () => {
  const result = attachMatchingV2({
    fallback: true,
    recommendations: [{ id: "blue_lock", rank: 1 }],
  }, { enabled: true, answers: { elements: ["sports"] }, diagnosisType: "simple" });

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
  }, { enabled: true, answers: diagnosisAnswers, diagnosisType: "detailed" });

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
