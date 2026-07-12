import { buildUserPreferenceFromAnswers } from "./buildUserPreference";
import {
  isExpandedMatchingProfilesEnabled,
  MATCHING_V2_FEATURES_BY_ID,
} from "./expandedProfiles";
import { PILOT_MANGA_FEATURES } from "./pilotFixtures";
import { calculateMatch } from "./scoreMatch";
import {
  isPilotProfilesEnabled,
  isFeatureEligibleForBlock,
  isProfileEligibleForUsage,
} from "./profileEligibility";
import type {
  AvoidancePreference,
  DiagnosisAnswers,
  DiagnosisType,
  MatchResult,
  SafetyFeatureKey,
} from "./types";

export const MATCHING_V2_RESPONSE_VERSION = "v2-calibrated-1";

type Recommendation = Record<string, unknown> & {
  id?: string;
  rank?: number;
  matchScore?: number | null;
  matchConfidence?: {
    score: number;
    label: "low" | "medium" | "high";
  } | null;
  matchedTraits?: Array<{
    key: string;
    label: string;
    contribution: number;
  }>;
  cautionTraits?: Array<{
    key: string;
    label: string;
    penalty: number;
  }>;
  excludedReasons?: string[];
  matchCoverage?: MatchResult["coverage"] | null;
  matchVersion?: string | null;
};

type RecommendationPayload = Record<string, unknown> & {
  recommendations?: Recommendation[];
};

type MatchComparison = {
  mangaId: string;
  legacyRank: number;
  legacyScore: number | null;
  v2MatchScore: number | null;
  scoreDifference: number | null;
};

type AttachMatchingOptions = {
  answers?: DiagnosisAnswers;
  diagnosisType?: string;
  freeText?: string;
  enabled?: boolean;
  legacyScores?: Record<string, number>;
  logComparisons?: boolean;
  calculateMatchFn?: typeof calculateMatch;
  expandedProfilesEnabled?: boolean;
  rankingEnabled?: boolean;
  pilotProfilesEnabled?: boolean;
  profilesById?: Map<string, import("./types").MangaFeatureProfile>;
};

export function isBlockedRecommendation(recommendation: Recommendation): boolean {
  return Array.isArray(recommendation.excludedReasons) && recommendation.excludedReasons.length > 0;
}

export function filterBlockedRecommendations<T extends Recommendation>(
  recommendations: T[],
): T[] {
  return recommendations.filter((recommendation) => !isBlockedRecommendation(recommendation));
}

const PILOT_FEATURES_BY_ID = new Map(
  PILOT_MANGA_FEATURES.map((profile) => [profile.mangaId, profile]),
);

const EMPTY_MATCH_FIELDS: Pick<
  Recommendation,
  "matchScore" | "matchConfidence" | "matchedTraits" | "cautionTraits" | "excludedReasons" | "matchCoverage" | "matchVersion"
> = {
  matchScore: null,
  matchConfidence: null,
  matchedTraits: [],
  cautionTraits: [],
  excludedReasons: [],
  matchCoverage: null,
  matchVersion: null,
};

function hasExplicitNegative(text: string, subject: string): boolean {
  const negative = "苦手|嫌い|無理|避けたい|除外|読みたくない|見たくない|なし|無し";
  return new RegExp(`(?:${subject}).{0,12}(?:${negative})|(?:${negative}).{0,12}(?:${subject})`, "i").test(text);
}

export function buildFreeTextAvoidances(
  freeText = "",
): Partial<Record<SafetyFeatureKey, AvoidancePreference>> {
  const text = `${freeText || ""}`.normalize("NFKC").toLowerCase();
  const avoidances: Partial<Record<SafetyFeatureKey, AvoidancePreference>> = {};

  if (hasExplicitNegative(text, "グロ|流血|gore")) avoidances.gore = { mode: "block", threshold: 0.3 };
  if (hasExplicitNegative(text, "暴力|残酷|violence")) avoidances.violence = { mode: "block", threshold: 0.4 };
  if (hasExplicitNegative(text, "性的|性描写|エロ|sexual")) avoidances.sexualContent = { mode: "block", threshold: 0.3 };
  if (hasExplicitNegative(text, "いじめ|bullying")) avoidances.bullying = { mode: "block", threshold: 0.3 };
  if (hasExplicitNegative(text, "虐待|abuse")) avoidances.abuse = { mode: "block", threshold: 0.3 };
  if (hasExplicitNegative(text, "鬱|胸糞|救われない|depress")) avoidances.depressingContent = { mode: "dislike", threshold: 0.35 };
  if (hasExplicitNegative(text, "死亡|人が死ぬ|キャラが死ぬ|character death")) avoidances.characterDeath = { mode: "dislike", threshold: 0.4 };

  return avoidances;
}

export function isMatchingV2Enabled(value = process.env.MATCHING_V2_ENABLED): boolean {
  return `${value || ""}`.trim().toLowerCase() === "true";
}

export function isMatchingV2RankingEnabled(
  value = process.env.MATCHING_V2_RANKING_ENABLED,
): boolean {
  return `${value || ""}`.trim().toLowerCase() === "true";
}

export function resolveDiagnosisType(value: string | undefined, answers: DiagnosisAnswers = {}): DiagnosisType {
  if (value === "simple") return "simple";
  if (value === "detailed" || value === "advanced") return "detailed";
  const detailedOnlyQuestions = new Set([
    "demographic", "status", "media", "scale", "structure", "pacing", "presentation", "art", "ending",
  ]);
  return Object.keys(answers).some((questionId) => detailedOnlyQuestions.has(questionId)) ? "detailed" : "simple";
}

function serializeMatch(result: MatchResult) {
  return {
    matchScore: result.displayScore,
    matchConfidence: {
      score: result.confidenceScore,
      label: result.confidenceLabel,
    },
    matchedTraits: result.matchedTraits.map((trait) => ({
      key: trait.key,
      label: trait.label,
      contribution: Number((trait.contribution / 100).toFixed(4)),
    })),
    cautionTraits: result.cautionTraits.map((trait) => ({
      key: trait.key,
      label: trait.label,
      penalty: Number((trait.penalty / 100).toFixed(4)),
    })),
    excludedReasons: result.excludedReasons,
    matchCoverage: result.coverage,
    matchVersion: MATCHING_V2_RESPONSE_VERSION,
  };
}

export function attachMatchingV2(
  payload: RecommendationPayload,
  options: AttachMatchingOptions = {},
): RecommendationPayload {
  const recommendations = Array.isArray(payload?.recommendations) ? payload.recommendations : [];
  const enabled = options.enabled ?? isMatchingV2Enabled();
  if (!enabled) {
    return {
      ...payload,
      recommendations: recommendations.map((recommendation) => ({ ...recommendation, ...EMPTY_MATCH_FIELDS })),
    };
  }

  let userProfile;
  try {
    const answers = options.answers || {};
    userProfile = buildUserPreferenceFromAnswers({
      answers,
      diagnosisType: resolveDiagnosisType(options.diagnosisType, answers),
      avoidances: buildFreeTextAvoidances(options.freeText),
      freeTextOnly: Object.keys(answers).length === 0 && Boolean(options.freeText?.trim()),
    });
  } catch (error) {
    console.error("Matching V2 user profile failed:", error);
    return {
      ...payload,
      recommendations: recommendations.map((recommendation) => ({ ...recommendation, ...EMPTY_MATCH_FIELDS })),
    };
  }

  const comparisons: MatchComparison[] = [];
  const calculate = options.calculateMatchFn || calculateMatch;
  const expandedProfilesEnabled = options.expandedProfilesEnabled
    ?? isExpandedMatchingProfilesEnabled();
  const featureMap = options.profilesById
    ?? (expandedProfilesEnabled ? MATCHING_V2_FEATURES_BY_ID : PILOT_FEATURES_BY_ID);
  const pilotProfilesEnabled = options.pilotProfilesEnabled ?? isPilotProfilesEnabled();
  const rankingScores = new Map<string, number>();
  const enriched = recommendations.map((recommendation, index) => {
    const mangaId = `${recommendation.id || ""}`;
    const mangaFeatures = featureMap.get(mangaId);
    if (!mangaFeatures) return { ...recommendation, ...EMPTY_MATCH_FIELDS };
    if (!isProfileEligibleForUsage(mangaFeatures, "score", pilotProfilesEnabled)) {
      return { ...recommendation, ...EMPTY_MATCH_FIELDS };
    }

    try {
      const result = calculate(userProfile, mangaFeatures, {
        blockFeatureEligible: (feature) => isFeatureEligibleForBlock(
          mangaFeatures,
          feature,
          pilotProfilesEnabled,
        ),
      });
      const legacyScore = Number.isFinite(options.legacyScores?.[mangaId])
        ? Number(options.legacyScores?.[mangaId])
        : null;
      comparisons.push({
        mangaId,
        legacyRank: Number(recommendation.rank) || index + 1,
        legacyScore,
        v2MatchScore: result.displayScore,
        scoreDifference: legacyScore === null || result.displayScore === null
          ? null
          : Number((result.displayScore - legacyScore).toFixed(2)),
      });
      if (
        !result.excluded
        && result.displayScore !== null
        && isProfileEligibleForUsage(mangaFeatures, "ranking", pilotProfilesEnabled)
      ) {
        const legacyRank = Number(recommendation.rank) || index + 1;
        const legacyComponent = Math.max(0, 100 - (legacyRank - 1) * 4);
        rankingScores.set(
          mangaId,
          Number((result.displayScore * 0.7 + result.confidenceScore * 100 * 0.1 + legacyComponent * 0.2).toFixed(4)),
        );
      }
      return { ...recommendation, ...serializeMatch(result) };
    } catch (error) {
      console.error(`Matching V2 failed for ${mangaId}:`, error);
      return { ...recommendation, ...EMPTY_MATCH_FIELDS };
    }
  });

  if (options.logComparisons && comparisons.length > 0) {
    console.info("Matching V2 pilot comparison:", comparisons);
    comparisons.forEach((comparison) => {
      const contradiction = (
        comparison.v2MatchScore !== null
        && ((comparison.legacyRank <= 5 && comparison.v2MatchScore < 50)
          || (comparison.legacyRank > 8 && comparison.v2MatchScore >= 85))
      );
      if (contradiction) console.warn("Matching V2 rank contradiction:", comparison);
    });
  }

  const rankingEnabled = options.rankingEnabled ?? isMatchingV2RankingEnabled();
  if (!rankingEnabled || rankingScores.size < 2) {
    return { ...payload, recommendations: enriched };
  }

  const scoredSlots = enriched
    .map((recommendation, index) => ({ recommendation, index }))
    .filter(({ recommendation }) => rankingScores.has(`${recommendation.id || ""}`));
  const sortedScored = [...scoredSlots]
    .map(({ recommendation }) => recommendation)
    .sort((a, b) => (
      (rankingScores.get(`${b.id || ""}`) || 0) - (rankingScores.get(`${a.id || ""}`) || 0)
      || `${a.id || ""}`.localeCompare(`${b.id || ""}`)
    ));
  const reordered = [...enriched];
  scoredSlots.forEach(({ index }, scoredIndex) => {
    reordered[index] = sortedScored[scoredIndex];
  });
  return { ...payload, recommendations: reordered };
}

export function attachMatchingV2AndFilter(
  payload: RecommendationPayload,
  options: AttachMatchingOptions = {},
): RecommendationPayload {
  const attached = attachMatchingV2(payload, options);
  const recommendations = Array.isArray(attached.recommendations) ? attached.recommendations : [];
  return {
    ...attached,
    recommendations: filterBlockedRecommendations(recommendations),
  };
}

export function hasPilotFeatures(mangaId: string): boolean {
  return PILOT_FEATURES_BY_ID.has(mangaId);
}

export function hasMatchingV2Features(mangaId: string): boolean {
  return MATCHING_V2_FEATURES_BY_ID.has(mangaId);
}
