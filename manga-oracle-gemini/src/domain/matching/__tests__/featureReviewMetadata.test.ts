import assert from "node:assert/strict";
import test from "node:test";

import {
  CALIBRATION_FEATURE_REVIEWS,
  mergeFeatureReviewMetadata,
} from "../featureReviewMetadata";
import { LEGACY_PILOT_MANGA_FEATURES, PILOT_MANGA_FEATURES } from "../pilotFixtures";
import { calculateMatch } from "../scoreMatch";
import type {
  MangaFeatureProfile,
  SafetyFeatureKey,
  UserPreferenceProfile,
} from "../types";

function safetyUser(
  feature: SafetyFeatureKey,
  threshold: number,
  sensitivity?: "avoid_moderate_and_above" | "avoid_strong_and_above" | "avoid_extreme_only",
): UserPreferenceProfile {
  return {
    diagnosisType: "detailed",
    features: {},
    avoidances: { [feature]: { mode: "block", threshold, sensitivity } },
    answeredQuestionIds: ["avoidances"],
    unmappedAnswerIds: [],
    contradictionCount: 0,
    freeTextOnly: false,
  };
}

function safetyManga(value: number, confidence: number): MangaFeatureProfile {
  return {
    mangaId: "test",
    title: "test",
    features: {
      violence: {
        key: "violence",
        value,
        confidence,
        evidence: ["test"],
        sourceUrls: ["https://example.com"],
      },
    },
    overallConfidence: 0.78,
    status: "pending",
    humanReviewed: false,
    featureVersion: "test",
    lastVerifiedAt: null,
  };
}

test("calibration sidecar contains 30 decisions and applies only 27 approved entries", () => {
  assert.equal(CALIBRATION_FEATURE_REVIEWS.length, 30);
  assert.equal(CALIBRATION_FEATURE_REVIEWS.filter((item) => item.reviewStatus === "approved").length, 19);
  assert.equal(
    CALIBRATION_FEATURE_REVIEWS.filter((item) => item.reviewStatus === "approved_provisionally").length,
    8,
  );
  assert.equal(CALIBRATION_FEATURE_REVIEWS.filter((item) => item.reviewStatus === "hold").length, 3);
});

test("approved zero is known while hold remains unregistered", () => {
  const legacy = LEGACY_PILOT_MANGA_FEATURES.find((item) => item.mangaId === "yotsuba")!;
  const merged = mergeFeatureReviewMetadata(legacy);
  assert.equal(legacy.features.sexualContent, undefined);
  assert.equal(merged.features.sexualContent?.value, 0);
  assert.equal(merged.features.sexualContent?.confidence, 0.88);
  assert.equal(merged.features.action, undefined);
});

test("partial review does not claim whole-work human review or activation", () => {
  const merged = PILOT_MANGA_FEATURES.find((item) => item.mangaId === "berserk")!;
  assert.equal(merged.humanReviewed, false);
  assert.equal(merged.status, "pending");
  assert.equal(merged.overallConfidence, 0.78);
  assert.match(merged.featureVersion, /calibration-approval-1/);
});

test("calibrated block policy requires migrated feature confidence", () => {
  const previous = process.env.MATCHING_V2_CALIBRATED_BLOCK_ENABLED;
  process.env.MATCHING_V2_CALIBRATED_BLOCK_ENABLED = "true";
  try {
    assert.equal(calculateMatch(safetyUser("violence", 0.3), safetyManga(0.9, 0.78)).excluded, false);
    assert.equal(calculateMatch(safetyUser("violence", 0.3), safetyManga(0.9, 0.8)).excluded, true);
  } finally {
    if (previous === undefined) delete process.env.MATCHING_V2_CALIBRATED_BLOCK_ENABLED;
    else process.env.MATCHING_V2_CALIBRATED_BLOCK_ENABLED = previous;
  }
});

test("calibrated policy uses feature thresholds and optional sensitivity", () => {
  const previous = process.env.MATCHING_V2_CALIBRATED_BLOCK_ENABLED;
  process.env.MATCHING_V2_CALIBRATED_BLOCK_ENABLED = "true";
  try {
    const manga = safetyManga(0.7, 0.9);
    assert.equal(calculateMatch(safetyUser("violence", 0.95), manga).excluded, true);
    assert.equal(calculateMatch(safetyUser("violence", 0.95, "avoid_extreme_only"), manga).excluded, false);
    assert.equal(calculateMatch(safetyUser("violence", 0.95, "avoid_moderate_and_above"), manga).excluded, true);
  } finally {
    if (previous === undefined) delete process.env.MATCHING_V2_CALIBRATED_BLOCK_ENABLED;
    else process.env.MATCHING_V2_CALIBRATED_BLOCK_ENABLED = previous;
  }
});
