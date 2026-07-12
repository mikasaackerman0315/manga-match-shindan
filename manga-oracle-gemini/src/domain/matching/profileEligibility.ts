import type { MangaFeatureKey, MangaFeatureProfile, ProfileEligibility } from "./types";

export type ProfileUsage = "score" | "ranking" | "block";

export function getProfileEligibility(profile: MangaFeatureProfile): ProfileEligibility {
  return profile.eligibility || "review_only";
}

export function isPilotProfilesEnabled(
  value = process.env.MATCHING_V2_PILOT_PROFILES_ENABLED,
): boolean {
  return `${value || ""}`.trim().toLowerCase() === "true";
}

export function isProfileEligibleForUsage(
  profile: MangaFeatureProfile,
  _usage: ProfileUsage,
  pilotEnabled = isPilotProfilesEnabled(),
): boolean {
  const eligibility = getProfileEligibility(profile);
  if (eligibility === "production") return true;
  return eligibility === "pilot" && pilotEnabled;
}

export function isFeatureEligibleForBlock(
  profile: MangaFeatureProfile,
  feature: MangaFeatureKey,
  pilotEnabled = isPilotProfilesEnabled(),
): boolean {
  if (!isProfileEligibleForUsage(profile, "block", pilotEnabled)) return false;
  const evidence = profile.features[feature];
  if (!evidence || evidence.evidence.length === 0 || evidence.sourceUrls.length === 0) return false;
  const eligibility = getProfileEligibility(profile);
  if (eligibility === "production") return profile.humanReviewed;
  return eligibility === "pilot" && evidence.evidence.some((item) => item.startsWith("calibration:"));
}

export function profileEligibilityAudit(profile: MangaFeatureProfile, pilotEnabled = false) {
  const eligibility = getProfileEligibility(profile);
  const sourceType = profile.featureVersion.startsWith("curated-db-candidate")
    ? "curated_db_tags"
    : profile.featureVersion.includes("calibration")
      ? "pilot_with_calibration_sidecar"
      : "pilot_fixture";
  return {
    mangaId: profile.mangaId,
    reviewStatus: profile.status,
    humanReviewed: profile.humanReviewed,
    sourceType,
    eligibility,
    productionScoreEligible: isProfileEligibleForUsage(profile, "score", pilotEnabled),
    productionRankingEligible: isProfileEligibleForUsage(profile, "ranking", pilotEnabled),
    blockEligible: isProfileEligibleForUsage(profile, "block", pilotEnabled),
  };
}
