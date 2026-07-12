import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { getCuratedMangaForProfile, MATCHING_V2_MANGA_FEATURES } from "../src/domain/matching/expandedProfiles";
import { MANGA_FEATURE_KEYS, type MangaFeatureKey } from "../src/domain/matching/types";
import { getProfileEligibility, profileEligibilityAudit } from "../src/domain/matching/profileEligibility";

const SAFETY_THRESHOLDS: Partial<Record<MangaFeatureKey, number>> = {
  gore: 0.65, sexualContent: 0.5, characterDeath: 0.65, violence: 0.65,
  disturbingContent: 0.65, psychologicalStress: 0.65,
};

const audit = MATCHING_V2_MANGA_FEATURES.map((profile) => {
  const manga = getCuratedMangaForProfile(profile.mangaId);
  const featureEntries = Object.values(profile.features).filter(Boolean);
  const contradictions: string[] = [];
  if (manga) {
    if (profile.mangaId === "shingeki_kyojin" && !/Attack on Titan/i.test(manga.title_en || "")) contradictions.push("profile_id_title_mismatch");
    if (manga.status === "ongoing" && profile.features.completed?.value === 1) contradictions.push("ongoing_but_completed_1");
    if (manga.volumes <= 12 && (profile.features.longSeries?.value || 0) >= 0.75) contradictions.push("short_but_long_series_high");
    if (manga.tags.includes("horror") && (profile.features.horror?.value || 0) < 0.65) contradictions.push("horror_tag_but_horror_low");
    if (manga.tags.includes("slice_of_life") && (profile.features.action?.value || 0) >= 0.8) contradictions.push("slice_of_life_but_action_high");
  }
  const unsafeWithoutSources = Object.entries(SAFETY_THRESHOLDS).filter(([key, threshold]) => {
    const feature = profile.features[key as MangaFeatureKey];
    return typeof feature?.value === "number" && feature.value >= (threshold || 1) && feature.sourceUrls.length === 0;
  }).map(([key]) => key);
  contradictions.push(...unsafeWithoutSources.map((key) => `high_${key}_without_source_url`));
  const sourceUrls = new Set(featureEntries.flatMap((feature) => feature?.sourceUrls || []));
  const eligibility = getProfileEligibility(profile);
  const classification = eligibility !== "review_only"
    ? "NOT_REVIEW_ONLY"
    : contradictions.length > 0
      ? "INVALID_CANDIDATE"
      : sourceUrls.size === 0
        ? "NEEDS_EVIDENCE"
        : "READY_FOR_REVIEW";
  return {
    ...profileEligibilityAudit(profile, false),
    title: profile.title,
    originalTags: manga?.tags || [],
    registeredFeatureCount: featureEntries.length,
    explicitZeroCount: featureEntries.filter((feature) => feature?.value === 0).length,
    unknownCount: MANGA_FEATURE_KEYS.length - featureEntries.length,
    overallConfidence: profile.overallConfidence,
    featureConfidences: [...new Set(featureEntries.map((feature) => feature?.confidence))],
    blockCandidateFeatures: Object.keys(SAFETY_THRESHOLDS).filter((key) => {
      const feature = profile.features[key as MangaFeatureKey];
      return typeof feature?.value === "number" && feature.value >= (SAFETY_THRESHOLDS[key as MangaFeatureKey] || 1);
    }),
    evidenceUrlCount: sourceUrls.size,
    contradictions,
    classification,
  };
});

const reviewOnly = audit.filter((item) => item.eligibility === "review_only");
const summary = {
  total: audit.length,
  production: audit.filter((item) => item.eligibility === "production").length,
  pilot: audit.filter((item) => item.eligibility === "pilot").length,
  reviewOnly: reviewOnly.length,
  classifications: reviewOnly.reduce<Record<string, number>>((counts, item) => {
    counts[item.classification] = (counts[item.classification] || 0) + 1;
    return counts;
  }, {}),
  sameOverallConfidence: new Set(reviewOnly.map((item) => item.overallConfidence)).size === 1,
};

const output = { generatedAt: new Date().toISOString(), summary, profiles: audit };
const jsonPath = resolve("reports/matching-v2/review-only-profile-audit.json");
const mdPath = resolve("reports/matching-v2/review-only-profile-audit.md");
mkdirSync(dirname(jsonPath), { recursive: true });
writeFileSync(jsonPath, `${JSON.stringify(output, null, 2)}\n`, "utf8");
const rows = reviewOnly.map((item) => `| ${item.mangaId} | ${item.registeredFeatureCount} | ${item.explicitZeroCount} | ${item.unknownCount} | ${item.evidenceUrlCount} | ${item.classification} | ${item.contradictions.join(", ") || "-"} |`).join("\n");
writeFileSync(mdPath, `# Review-only profile audit\n\nGenerated: ${output.generatedAt}\n\n- Production: ${summary.production}\n- Pilot: ${summary.pilot}\n- Review-only: ${summary.reviewOnly}\n- Same overall confidence across review-only: ${summary.sameOverallConfidence}\n\n| Manga ID | Features | Explicit 0 | Unknown | URLs | Classification | Contradictions |\n|---|---:|---:|---:|---:|---|---|\n${rows}\n`, "utf8");
console.log(JSON.stringify(summary, null, 2));
