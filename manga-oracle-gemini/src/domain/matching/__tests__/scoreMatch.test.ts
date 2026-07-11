import assert from "node:assert/strict";
import test from "node:test";
import { buildUserPreferenceFromAnswers } from "../buildUserPreference";
import { PILOT_MANGA_FEATURES, PILOT_USERS } from "../pilotFixtures";
import { calculateMatch, normalizeMatchScore, rankMatches, similarity } from "../scoreMatch";
import type {
  FeatureVector,
  MangaFeatureEvidence,
  MangaFeatureKey,
  MangaFeatureProfile,
  UserPreferenceProfile,
} from "../types";

function mangaProfile(
  mangaId: string,
  values: FeatureVector,
  confidence = 0.95,
): MangaFeatureProfile {
  const features: Partial<Record<MangaFeatureKey, MangaFeatureEvidence>> = {};
  (Object.entries(values) as Array<[MangaFeatureKey, number | null]>).forEach(([key, value]) => {
    features[key] = {
      key,
      value,
      confidence,
      evidence: ["unit test evidence"],
      sourceUrls: [`https://official.example/${mangaId}`],
    };
  });
  return {
    mangaId,
    title: mangaId,
    features,
    overallConfidence: confidence,
    status: "active",
    humanReviewed: true,
    featureVersion: "test-1",
    lastVerifiedAt: "2026-07-11",
  };
}

function userProfile(
  values: FeatureVector,
  diagnosisType: UserPreferenceProfile["diagnosisType"] = "detailed",
): UserPreferenceProfile {
  const features: UserPreferenceProfile["features"] = {};
  (Object.entries(values) as Array<[MangaFeatureKey, number | null]>).forEach(([key, value]) => {
    if (typeof value !== "number") return;
    features[key] = { target: value, importance: 1, sourceAnswerIds: [`test:${key}`] };
  });
  return {
    diagnosisType,
    features,
    avoidances: {},
    answeredQuestionIds: diagnosisType === "simple"
      ? ["1", "2", "3", "4", "5", "6"]
      : ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15"],
    unmappedAnswerIds: [],
    contradictionCount: 0,
    freeTextOnly: false,
  };
}

test("similarity and normalization stay within their contracts", () => {
  assert.equal(similarity(0.9, 0.9), 1);
  assert.equal(similarity(0, 1), 0);
  assert.ok(normalizeMatchScore(0) >= 10);
  assert.ok(normalizeMatchScore(1) <= 97);
});

test("the same input always returns the same match result", () => {
  const user = PILOT_USERS[0].profile;
  const manga = PILOT_MANGA_FEATURES[0];
  assert.deepEqual(calculateMatch(user, manga), calculateMatch(user, manga));
});

test("a near-complete feature match ranks above a mismatch", () => {
  const user = userProfile({ action: 0.95, storySpeed: 0.85, tension: 0.9, catharsis: 0.9 });
  const close = calculateMatch(user, mangaProfile("close", { action: 0.9, storySpeed: 0.8, tension: 0.9, catharsis: 0.85 }));
  const far = calculateMatch(user, mangaProfile("far", { action: 0.1, storySpeed: 0.2, tension: 0.15, catharsis: 0.2 }));
  assert.equal(rankMatches([far, close])[0].mangaId, "close");
  assert.ok((close.displayScore || 0) > (far.displayScore || 0));
});

test("unknown manga features are excluded from evaluation instead of filled", () => {
  const user = userProfile({ action: 0.9, tension: 0.8, catharsis: 0.8, storySpeed: 0.8 });
  const result = calculateMatch(user, mangaProfile("unknown", { action: null, tension: null }));
  assert.equal(result.evaluatedFeatureCount, 0);
  assert.equal(result.displayScore, null);
});

test("answer rules merge competing answers by weighted average", () => {
  const user = buildUserPreferenceFromAnswers({
    diagnosisType: "simple",
    answers: { tone: ["dark", "healing"] },
  });
  assert.ok(user.features.darkness);
  assert.ok((user.features.darkness?.target || 0) > 0.35);
  assert.ok((user.features.darkness?.target || 1) < 0.7);
});

test("dislike lowers the score without excluding the manga", () => {
  const baseUser = userProfile({ action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 });
  const manga = mangaProfile("violent", { action: 0.9, tension: 0.85, storySpeed: 0.8, catharsis: 0.8, violence: 0.9 });
  const base = calculateMatch(baseUser, manga);
  const dislike = calculateMatch({
    ...baseUser,
    avoidances: { violence: { mode: "dislike", threshold: 0.3 } },
  }, manga);
  assert.equal(dislike.excluded, false);
  assert.ok(dislike.rawScore < base.rawScore);
  assert.ok(dislike.cautionTraits.some((item) => item.key === "violence"));
});

test("block excludes a reliably identified safety violation", () => {
  const user = userProfile({ romance: 0.9, characterFocus: 0.9, emotionalWeight: 0.8, drama: 0.7 });
  user.avoidances = { violence: { mode: "block", threshold: 0.4 } };
  const result = calculateMatch(user, mangaProfile("blocked", {
    romance: 0.9, characterFocus: 0.9, emotionalWeight: 0.8, drama: 0.7, violence: 0.8,
  }));
  assert.equal(result.excluded, true);
  assert.equal(result.displayScore, null);
  assert.match(result.excludedReasons.join(" "), /暴力描写/);
});

test("low-confidence manga evidence lowers diagnosis confidence", () => {
  const user = userProfile({ action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 });
  const high = calculateMatch(user, mangaProfile("high", { action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 }, 0.95));
  const low = calculateMatch(user, mangaProfile("low", { action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 }, 0.3));
  assert.ok(high.confidenceScore > low.confidenceScore);
});

test("simple diagnosis confidence never becomes high", () => {
  const user = userProfile({ action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 }, "simple");
  const result = calculateMatch(user, mangaProfile("simple", { action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 }));
  assert.notEqual(result.confidenceLabel, "high");
  assert.ok(result.confidenceScore <= 0.79);
});

test("an undiagnosed user never receives a displayed personal percentage", () => {
  const user = userProfile({ action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 }, "none");
  const result = calculateMatch(user, mangaProfile("none", { action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 }));
  assert.equal(result.displayScore, null);
});

test("pilot distribution does not make every title a 90+ match", () => {
  const scores = PILOT_USERS.flatMap((user) => PILOT_MANGA_FEATURES.map((manga) => calculateMatch(user.profile, manga)))
    .filter((result) => result.displayScore !== null && !result.excluded);
  const aboveNinety = scores.filter((result) => (result.displayScore || 0) >= 90).length;
  assert.ok(scores.length > 0);
  assert.ok(aboveNinety / scores.length <= 0.25);
});

test("stable tie-breaking uses manga id", () => {
  const user = userProfile({ action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 });
  const values = { action: 0.9, tension: 0.8, storySpeed: 0.8, catharsis: 0.8 };
  const beta = calculateMatch(user, mangaProfile("beta", values));
  const alpha = calculateMatch(user, mangaProfile("alpha", values));
  assert.deepEqual(rankMatches([beta, alpha]).map((item) => item.mangaId), ["alpha", "beta"]);
});

