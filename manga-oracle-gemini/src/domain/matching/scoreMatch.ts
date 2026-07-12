import {
  FEATURE_CATEGORY,
  FEATURE_LABELS_JA,
  MATCH_CATEGORY_WEIGHTS,
  MATCH_ENGINE_CONFIG,
  resolveBlockPolicy,
  SAFETY_FEATURE_KEYS,
  type MatchCategory,
} from "./config";
import type {
  CautionTrait,
  MangaFeatureEvidence,
  MangaFeatureKey,
  MangaFeatureProfile,
  MatchResult,
  MatchCoverage,
  MatchTrait,
  SafetyFeatureKey,
  UserPreferenceProfile,
} from "./types";

type CategoryAccumulator = {
  numerator: number;
  denominator: number;
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function isKnownEvidence(evidence: MangaFeatureEvidence | undefined): evidence is MangaFeatureEvidence & { value: number } {
  return Boolean(
    evidence
      && typeof evidence.value === "number"
      && Number.isFinite(evidence.value)
      && evidence.value >= 0
      && evidence.value <= 1,
  );
}

export function similarity(target: number, actual: number): number {
  return clamp01(1 - Math.abs(clamp01(target) - clamp01(actual)));
}

export function normalizeMatchScore(rawScore: number): number {
  const value = 100 / (
    1 + Math.exp(-MATCH_ENGINE_CONFIG.sigmoidSlope * (clamp01(rawScore) - MATCH_ENGINE_CONFIG.sigmoidMidpoint))
  );
  return Math.round(Math.min(
    MATCH_ENGINE_CONFIG.maximumDisplayScore,
    Math.max(MATCH_ENGINE_CONFIG.minimumDisplayScore, value),
  ));
}

function confidenceLabel(score: number): MatchResult["confidenceLabel"] {
  if (score >= MATCH_ENGINE_CONFIG.confidenceHighThreshold) return "high";
  if (score >= MATCH_ENGINE_CONFIG.confidenceMediumThreshold) return "medium";
  return "low";
}

function calculateUserConfidence(user: UserPreferenceProfile): number {
  if (user.diagnosisType === "none") return 0;
  const expected = MATCH_ENGINE_CONFIG.expectedAnswers[user.diagnosisType];
  const answerCoverage = expected > 0 ? clamp01(user.answeredQuestionIds.length / expected) : 0;
  const featureBreadth = clamp01(Object.keys(user.features).length / 8);
  const avoidanceSignal = Object.keys(user.avoidances).length > 0 ? 1 : 0;
  const consistency = clamp01(1 - user.contradictionCount / Math.max(1, Object.keys(user.features).length));
  let score = answerCoverage * 0.45 + featureBreadth * 0.35 + consistency * 0.15 + avoidanceSignal * 0.05;
  if (user.freeTextOnly) score = Math.min(score, 0.4);
  return clamp01(score);
}

function calculateMangaConfidence(
  user: UserPreferenceProfile,
  manga: MangaFeatureProfile,
): number {
  const relevantKeys = new Set<MangaFeatureKey>([
    ...(Object.keys(user.features) as MangaFeatureKey[]),
    ...(Object.keys(user.avoidances) as MangaFeatureKey[]),
  ]);
  if (relevantKeys.size === 0) return 0;

  const known = [...relevantKeys]
    .map((key) => manga.features[key])
    .filter(isKnownEvidence);
  const coverage = calculateMatchCoverage(user, manga).ratio;
  const averageConfidence = known.length
    ? known.reduce((sum, item) => sum + clamp01(item.confidence), 0) / known.length
    : 0;
  const provenanceCoverage = known.length
    ? known.filter((item) => item.evidence.length > 0 && item.sourceUrls.length > 0).length / known.length
    : 0;
  const reviewScore = manga.humanReviewed ? 1 : 0;

  return clamp01(
    coverage * 0.45
      + averageConfidence * 0.35
      + provenanceCoverage * 0.15
      + reviewScore * 0.05,
  );
}

export function calculateMatchCoverage(
  user: UserPreferenceProfile,
  manga: MangaFeatureProfile,
): MatchCoverage {
  let requestedWeight = 0;
  let evaluatedWeight = 0;

  (Object.entries(user.features) as Array<[
    MangaFeatureKey,
    UserPreferenceProfile["features"][MangaFeatureKey],
  ]>).forEach(([key, preference]) => {
    if (!preference || SAFETY_FEATURE_KEYS.has(key as SafetyFeatureKey)) return;
    const weight = clamp01(preference.importance);
    requestedWeight += weight;
    if (isKnownEvidence(manga.features[key])) evaluatedWeight += weight;
  });

  (Object.entries(user.avoidances) as Array<[
    SafetyFeatureKey,
    UserPreferenceProfile["avoidances"][SafetyFeatureKey],
  ]>).forEach(([key, avoidance]) => {
    if (!avoidance || avoidance.mode === "allow") return;
    requestedWeight += 1;
    if (isKnownEvidence(manga.features[key])) evaluatedWeight += 1;
  });

  return {
    requestedWeight: Number(requestedWeight.toFixed(6)),
    evaluatedWeight: Number(evaluatedWeight.toFixed(6)),
    ratio: requestedWeight > 0
      ? Number(clamp01(evaluatedWeight / requestedWeight).toFixed(6))
      : 0,
  };
}

function calculateConfidence(user: UserPreferenceProfile, manga: MangaFeatureProfile): number {
  const userConfidence = calculateUserConfidence(user);
  const mangaConfidence = calculateMangaConfidence(user, manga);
  let combined = userConfidence * 0.45 + mangaConfidence * 0.55;
  combined = Math.min(combined, clamp01(manga.overallConfidence));
  if (user.diagnosisType === "simple") {
    combined = Math.min(combined, MATCH_ENGINE_CONFIG.simpleConfidenceCap);
  }
  return clamp01(combined);
}

function buildReason(matched: MatchTrait[], cautions: CautionTrait[], excludedReasons: string[]): string {
  if (excludedReasons.length > 0) return excludedReasons.join("。") + "。";
  const matchedLabels = matched.slice(0, 3).map((item) => item.label);
  const cautionLabels = cautions.slice(0, 2).map((item) => item.label);
  const matchedText = matchedLabels.length
    ? `${matchedLabels.join("、")}があなたの好みに一致しています。`
    : "一致を説明できる特徴データがまだ十分ではありません。";
  const cautionText = cautionLabels.length ? `${cautionLabels.join("、")}には注意が必要です。` : "";
  return `${matchedText}${cautionText}`;
}

export function calculateMatch(
  user: UserPreferenceProfile,
  manga: MangaFeatureProfile,
  options: {
    blockFeatureEligible?: (feature: MangaFeatureKey, evidence: MangaFeatureEvidence) => boolean;
  } = {},
): MatchResult {
  const categories = new Map<MatchCategory, CategoryAccumulator>();
  const matchedTraits: MatchTrait[] = [];
  const cautionTraits: CautionTrait[] = [];
  const excludedReasons: string[] = [];
  let evaluatedFeatureCount = 0;

  (Object.entries(user.features) as Array<[MangaFeatureKey, UserPreferenceProfile["features"][MangaFeatureKey]]>)
    .forEach(([key, preference]) => {
      if (!preference || SAFETY_FEATURE_KEYS.has(key as SafetyFeatureKey)) return;
      const evidence = manga.features[key];
      if (!isKnownEvidence(evidence)) return;

      evaluatedFeatureCount += 1;
      const category = FEATURE_CATEGORY[key];
      const featureSimilarity = similarity(preference.target, evidence.value);
      const importance = clamp01(preference.importance);
      const evidenceConfidence = clamp01(evidence.confidence);
      const current = categories.get(category) || { numerator: 0, denominator: 0 };
      current.numerator += featureSimilarity * importance * evidenceConfidence;
      current.denominator += importance * evidenceConfidence;
      categories.set(category, current);

      const contribution = MATCH_CATEGORY_WEIGHTS[category] * featureSimilarity * importance * evidenceConfidence * 100;
      if (featureSimilarity >= 0.72) {
        matchedTraits.push({
          key,
          label: FEATURE_LABELS_JA[key],
          userTarget: preference.target,
          mangaValue: evidence.value,
          contribution: Number(contribution.toFixed(2)),
        });
      } else if (featureSimilarity < 0.5) {
        cautionTraits.push({
          key,
          label: FEATURE_LABELS_JA[key],
          userTarget: preference.target,
          mangaValue: evidence.value,
          penalty: Number(((1 - featureSimilarity) * importance * evidenceConfidence * 100).toFixed(2)),
        });
      }
    });

  let weightedSimilarity = 0;
  let evaluatedCategoryWeight = 0;
  categories.forEach((entry, category) => {
    if (entry.denominator <= 0 || category === "safety") return;
    const categoryWeight = MATCH_CATEGORY_WEIGHTS[category];
    weightedSimilarity += (entry.numerator / entry.denominator) * categoryWeight;
    evaluatedCategoryWeight += categoryWeight;
  });
  const positiveScore = evaluatedCategoryWeight > 0 ? weightedSimilarity / evaluatedCategoryWeight : 0;

  const avoidanceEntries = Object.entries(user.avoidances) as Array<[
    MangaFeatureKey,
    NonNullable<UserPreferenceProfile["avoidances"][keyof UserPreferenceProfile["avoidances"]]>,
  ]>;
  let safetyPenaltyUnits = 0;
  let evaluatedAvoidanceCount = 0;

  avoidanceEntries.forEach(([key, avoidance]) => {
    if (!avoidance || avoidance.mode === "allow") return;
    const evidence = manga.features[key];
    if (!isKnownEvidence(evidence)) return;

    evaluatedFeatureCount += 1;
    evaluatedAvoidanceCount += 1;
    const blockPolicy = resolveBlockPolicy(key as SafetyFeatureKey, avoidance);
    const threshold = clamp01(blockPolicy.threshold);
    const actual = evidence.value;
    const severity = actual <= threshold
      ? 0
      : clamp01((actual - threshold) / Math.max(0.01, 1 - threshold));
    const evidenceConfidence = clamp01(evidence.confidence);

    if (
      avoidance.mode === "block"
      && actual >= threshold
      && evidenceConfidence >= blockPolicy.minimumConfidence
      && (options.blockFeatureEligible?.(key, evidence) ?? true)
    ) {
      excludedReasons.push(`${FEATURE_LABELS_JA[key]}を避ける設定に該当`);
    }

    if (severity > 0) {
      const modeFactor = avoidance.mode === "block" ? 1 : 0.75;
      const penalty = severity * evidenceConfidence * modeFactor;
      safetyPenaltyUnits += penalty;
      cautionTraits.push({
        key,
        label: FEATURE_LABELS_JA[key],
        userTarget: threshold,
        mangaValue: actual,
        penalty: Number((MATCH_CATEGORY_WEIGHTS.safety * penalty * 100).toFixed(2)),
      });
    }
  });

  const safetyPenalty = evaluatedAvoidanceCount > 0
    ? Math.min(
      MATCH_ENGINE_CONFIG.maximumSafetyPenalty,
      MATCH_CATEGORY_WEIGHTS.safety * (safetyPenaltyUnits / evaluatedAvoidanceCount),
    )
    : 0;
  const rawScore = clamp01(positiveScore - safetyPenalty);
  const excluded = excludedReasons.length > 0;
  const confidenceScore = calculateConfidence(user, manga);
  const coverage = calculateMatchCoverage(user, manga);
  const hasEnoughData = evaluatedFeatureCount >= MATCH_ENGINE_CONFIG.minimumFeatureCount;
  const displayScore = !excluded && user.diagnosisType !== "none" && hasEnoughData
    ? normalizeMatchScore(rawScore)
    : null;
  const rankingScore = excluded
    ? -1
    : Number((((displayScore || 0) * 0.85) + confidenceScore * 100 * 0.15).toFixed(3));

  matchedTraits.sort((a, b) => b.contribution - a.contribution || a.key.localeCompare(b.key));
  cautionTraits.sort((a, b) => b.penalty - a.penalty || a.key.localeCompare(b.key));

  return {
    mangaId: manga.mangaId,
    rawScore: Number(rawScore.toFixed(6)),
    displayScore,
    rankingScore,
    confidenceScore: Number(confidenceScore.toFixed(6)),
    confidenceLabel: confidenceLabel(confidenceScore),
    excluded,
    matchedTraits,
    cautionTraits,
    excludedReasons: [...new Set(excludedReasons)],
    evaluatedFeatureCount,
    coverage,
    reason: buildReason(matchedTraits, cautionTraits, excludedReasons),
  };
}

export function rankMatches(results: MatchResult[]): MatchResult[] {
  return [...results].sort((a, b) => {
    if (a.excluded !== b.excluded) return a.excluded ? 1 : -1;
    if (b.rankingScore !== a.rankingScore) return b.rankingScore - a.rankingScore;
    return a.mangaId.localeCompare(b.mangaId);
  });
}
