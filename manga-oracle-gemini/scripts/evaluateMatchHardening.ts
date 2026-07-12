import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { HARDENING_ADDITIONAL_USERS } from "../src/domain/matching/evaluationFixtures";
import { MATCHING_V2_MANGA_FEATURES } from "../src/domain/matching/expandedProfiles";
import { PILOT_MANGA_FEATURES, PILOT_USERS } from "../src/domain/matching/pilotFixtures";
import { getProfileEligibility, isFeatureEligibleForBlock } from "../src/domain/matching/profileEligibility";
import { calculateMatch } from "../src/domain/matching/scoreMatch";
import type { MangaFeatureProfile } from "../src/domain/matching/types";

const users = [...PILOT_USERS, ...HARDENING_ADDITIONAL_USERS];
const reviewOnly = MATCHING_V2_MANGA_FEATURES.filter((profile) => getProfileEligibility(profile) === "review_only");

function evaluate(label: string, profiles: MangaFeatureProfile[], pilotEnabled: boolean, productionMeaning: string) {
  const results = users.flatMap((user) => profiles.map((profile) => calculateMatch(user.profile, profile, {
    blockFeatureEligible: (feature) => isFeatureEligibleForBlock(profile, feature, pilotEnabled),
  })));
  const visible = results.filter((result) => result.displayScore !== null && !result.excluded);
  const scores = visible.map((result) => result.displayScore as number).sort((a, b) => a - b);
  const middle = Math.floor(scores.length / 2);
  const median = scores.length === 0 ? null : scores.length % 2 ? scores[middle] : (scores[middle - 1] + scores[middle]) / 2;
  return {
    label, productionMeaning, profileCount: profiles.length, userCount: users.length,
    combinations: profiles.length * users.length, evaluated: visible.length,
    nullScores: results.filter((result) => result.displayScore === null).length,
    excluded: results.filter((result) => result.excluded).length,
    confidence: {
      low: results.filter((result) => result.confidenceLabel === "low").length,
      medium: results.filter((result) => result.confidenceLabel === "medium").length,
      high: results.filter((result) => result.confidenceLabel === "high").length,
    },
    scores: scores.length ? {
      minimum: scores[0], maximum: scores[scores.length - 1],
      average: Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2)),
      median, above80: scores.filter((score) => score >= 80).length, above90: scores.filter((score) => score >= 90).length,
    } : null,
  };
}

const report = {
  generatedAt: new Date().toISOString(),
  calibratedPilot: evaluate("calibrated_pilot", PILOT_MANGA_FEATURES, true, "Pilot-only production-equivalent evaluation when pilot flag is explicitly enabled"),
  reviewOnlyResearch: evaluate("review_only_research", reviewOnly, false, "Research only; never production eligible"),
  allFiftyReference: evaluate("all_fifty_reference", MATCHING_V2_MANGA_FEATURES, true, "Development reference only; not evidence that 50 profiles are production ready"),
};
const jsonPath = resolve("reports/matching-v2/hardening-evaluation.json");
const mdPath = resolve("reports/matching-v2/hardening-evaluation.md");
mkdirSync(dirname(jsonPath), { recursive: true });
writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
writeFileSync(mdPath, `# Matching V2 hardening evaluation\n\nGenerated: ${report.generatedAt}\n\n## Calibrated pilot (12)\n\n\`\`\`json\n${JSON.stringify(report.calibratedPilot, null, 2)}\n\`\`\`\n\n## Review-only research (38)\n\nThis section is not a production-readiness metric.\n\n\`\`\`json\n${JSON.stringify(report.reviewOnlyResearch, null, 2)}\n\`\`\`\n\n## All 50 reference\n\nThis is a development reference only.\n\n\`\`\`json\n${JSON.stringify(report.allFiftyReference, null, 2)}\n\`\`\`\n`, "utf8");
console.log(JSON.stringify(report, null, 2));
