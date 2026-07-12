import assert from "node:assert/strict";
import test from "node:test";
import { PILOT_MANGA_FEATURES } from "../pilotFixtures";
import {
  getProfileEligibility,
  isFeatureEligibleForBlock,
  isPilotProfilesEnabled,
  isProfileEligibleForUsage,
} from "../profileEligibility";
import { attachMatchingV2, attachMatchingV2AndFilter } from "../recommendationAdapter";
import type { MangaFeatureProfile, MatchResult } from "../types";

const pilot = PILOT_MANGA_FEATURES.find((profile) => profile.mangaId === "jjk") as MangaFeatureProfile;
const reviewOnly: MangaFeatureProfile = { ...pilot, mangaId: "review-only", eligibility: "review_only", status: "needs_review", humanReviewed: false };
const production: MangaFeatureProfile = {
  ...pilot,
  mangaId: "production",
  eligibility: "production",
  status: "active",
  humanReviewed: true,
};

function result(mangaId: string, overrides: Partial<MatchResult> = {}): MatchResult {
  return {
    mangaId, rawScore: 0.8, displayScore: 85, rankingScore: 85, confidenceScore: 0.8,
    confidenceLabel: "high", excluded: false, matchedTraits: [], cautionTraits: [], excludedReasons: [],
    evaluatedFeatureCount: 6, coverage: { requestedWeight: 6, evaluatedWeight: 6, ratio: 1 }, reason: "test",
    ...overrides,
  };
}

test("profile eligibility defaults to review_only and pilot flag is safe-off", () => {
  assert.equal(getProfileEligibility({ ...pilot, eligibility: undefined }), "review_only");
  assert.equal(isPilotProfilesEnabled(undefined), false);
  assert.equal(isPilotProfilesEnabled("true"), true);
});

test("review_only profiles are ineligible for score, ranking, and block", () => {
  for (const usage of ["score", "ranking", "block"] as const) {
    assert.equal(isProfileEligibleForUsage(reviewOnly, usage, true), false);
  }
  assert.equal(isFeatureEligibleForBlock(reviewOnly, "violence", true), false);
});

test("pilot profiles require the pilot flag while production profiles do not", () => {
  assert.equal(isProfileEligibleForUsage(pilot, "score", false), false);
  assert.equal(isProfileEligibleForUsage(pilot, "score", true), true);
  assert.equal(isProfileEligibleForUsage(production, "score", false), true);
});

test("pilot block requires approved calibration evidence", () => {
  assert.equal(isFeatureEligibleForBlock(pilot, "violence", false), false);
  assert.equal(isFeatureEligibleForBlock(pilot, "violence", true), true);
  assert.equal(isFeatureEligibleForBlock(pilot, "depressingContent", true), false);
});

test("review_only recommendations remain visible and unscored", () => {
  let calculations = 0;
  const response = attachMatchingV2AndFilter({ recommendations: [{ id: reviewOnly.mangaId, rank: 1 }] }, {
    enabled: true, expandedProfilesEnabled: true, rankingEnabled: true, pilotProfilesEnabled: true,
    profilesById: new Map([[reviewOnly.mangaId, reviewOnly]]), answers: { setting: ["fantasy"] },
    calculateMatchFn: () => { calculations += 1; return result(reviewOnly.mangaId, { excluded: true, excludedReasons: ["must not run"] }); },
  });
  assert.equal(calculations, 0);
  assert.equal(response.recommendations?.length, 1);
  assert.equal(response.recommendations?.[0].matchScore, null);
  assert.deepEqual(response.recommendations?.[0].excludedReasons, []);
});

test("pilot scoring is null when disabled and available when enabled", () => {
  const payload = { recommendations: [{ id: pilot.mangaId, rank: 1 }] };
  const disabled = attachMatchingV2(payload, {
    enabled: true, pilotProfilesEnabled: false, profilesById: new Map([[pilot.mangaId, pilot]]),
    answers: { setting: ["fantasy"] }, calculateMatchFn: () => result(pilot.mangaId),
  });
  const enabled = attachMatchingV2(payload, {
    enabled: true, pilotProfilesEnabled: true, profilesById: new Map([[pilot.mangaId, pilot]]),
    answers: { setting: ["fantasy"] }, calculateMatchFn: () => result(pilot.mangaId),
  });
  assert.equal(disabled.recommendations?.[0].matchScore, null);
  assert.equal(enabled.recommendations?.[0].matchScore, 85);
});

test("production profiles can score and participate in ranking", () => {
  const response = attachMatchingV2({ recommendations: [{ id: pilot.mangaId, rank: 1 }, { id: production.mangaId, rank: 2 }] }, {
    enabled: true, rankingEnabled: true, pilotProfilesEnabled: false,
    profilesById: new Map([[pilot.mangaId, pilot], [production.mangaId, production]]),
    answers: { setting: ["fantasy"] }, calculateMatchFn: (_user, manga) => result(manga.mangaId, { displayScore: 91 }),
  });
  assert.equal(response.recommendations?.[0].matchScore, null);
  assert.equal(response.recommendations?.[1].matchScore, 91);
});
