import assert from "node:assert/strict";
import test from "node:test";

import {
  EXPANDED_MATCHING_PROFILE_IDS,
  isExpandedMatchingProfilesEnabled,
  MATCHING_V2_MANGA_FEATURES,
} from "../expandedProfiles";

test("expanded matching candidates contain fifty unique curated database titles", () => {
  assert.equal(EXPANDED_MATCHING_PROFILE_IDS.length, 50);
  assert.equal(new Set(EXPANDED_MATCHING_PROFILE_IDS).size, 50);
  assert.equal(MATCHING_V2_MANGA_FEATURES.length, 50);
  assert.equal(new Set(MATCHING_V2_MANGA_FEATURES.map((item) => item.mangaId)).size, 50);
});

test("generated expansion candidates never claim human review or active status", () => {
  const generated = MATCHING_V2_MANGA_FEATURES.filter((item) => item.featureVersion === "curated-db-candidate-1");
  assert.equal(generated.length, 38);
  generated.forEach((profile) => {
    assert.equal(profile.humanReviewed, false);
    assert.equal(profile.status, "needs_review");
    assert.equal(profile.overallConfidence, 0.55);
  });
});

test("expanded profile feature flag is safe-off", () => {
  assert.equal(isExpandedMatchingProfilesEnabled(undefined), false);
  assert.equal(isExpandedMatchingProfilesEnabled("false"), false);
  assert.equal(isExpandedMatchingProfilesEnabled("true"), true);
});

test("generated safety signals cannot satisfy the current block confidence floor", () => {
  const generated = MATCHING_V2_MANGA_FEATURES.filter((item) => item.featureVersion === "curated-db-candidate-1");
  const safetyKeys = ["violence", "gore", "sexualContent", "disturbingContent", "psychologicalStress", "characterDeath"];
  generated.forEach((profile) => {
    safetyKeys.forEach((key) => {
      const evidence = profile.features[key as keyof typeof profile.features];
      if (evidence) assert.ok(evidence.confidence < 0.6);
    });
  });
});
