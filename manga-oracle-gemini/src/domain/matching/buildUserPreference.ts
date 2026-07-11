import { ANSWER_FEATURE_RULES } from "./answerFeatureRules";
import type {
  AvoidancePreference,
  DiagnosisAnswers,
  DiagnosisType,
  MangaFeatureKey,
  SafetyFeatureKey,
  UserFeaturePreference,
  UserPreferenceProfile,
} from "./types";

type BuildUserPreferenceInput = {
  answers: DiagnosisAnswers;
  diagnosisType: DiagnosisType;
  avoidances?: Partial<Record<SafetyFeatureKey, AvoidancePreference>>;
  freeTextOnly?: boolean;
};

type PreferenceAccumulator = {
  weightedTarget: number;
  totalWeight: number;
  maxWeight: number;
  targets: number[];
  sourceAnswerIds: string[];
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function buildUserPreferenceFromAnswers({
  answers,
  diagnosisType,
  avoidances = {},
  freeTextOnly = false,
}: BuildUserPreferenceInput): UserPreferenceProfile {
  const accumulators = new Map<MangaFeatureKey, PreferenceAccumulator>();
  const answeredQuestionIds = new Set<string>();
  const unmappedAnswerIds: string[] = [];

  Object.entries(answers).forEach(([questionId, rawValues]) => {
    const values = Array.isArray(rawValues) ? rawValues : rawValues ? [rawValues] : [];

    values.filter((value) => value && value !== "any").forEach((value) => {
      const answerId = `${questionId}:${value}`;
      const rule = ANSWER_FEATURE_RULES[value];
      if (!rule) {
        unmappedAnswerIds.push(answerId);
        return;
      }

      answeredQuestionIds.add(questionId);
      Object.entries(rule).forEach(([rawKey, setting]) => {
        if (!setting) return;
        const key = rawKey as MangaFeatureKey;
        const current = accumulators.get(key) || {
          weightedTarget: 0,
          totalWeight: 0,
          maxWeight: 0,
          targets: [],
          sourceAnswerIds: [],
        };
        const weight = clamp01(setting.weight);
        const target = clamp01(setting.target);
        current.weightedTarget += target * weight;
        current.totalWeight += weight;
        current.maxWeight = Math.max(current.maxWeight, weight);
        current.targets.push(target);
        current.sourceAnswerIds.push(answerId);
        accumulators.set(key, current);
      });
    });
  });

  const features: Partial<Record<MangaFeatureKey, UserFeaturePreference>> = {};
  let contradictionCount = 0;

  accumulators.forEach((entry, key) => {
    if (entry.totalWeight <= 0) return;
    const minimum = Math.min(...entry.targets);
    const maximum = Math.max(...entry.targets);
    if (maximum - minimum >= 0.65) contradictionCount += 1;

    features[key] = {
      target: clamp01(entry.weightedTarget / entry.totalWeight),
      importance: clamp01(entry.maxWeight + Math.max(0, entry.sourceAnswerIds.length - 1) * 0.08),
      sourceAnswerIds: [...new Set(entry.sourceAnswerIds)].sort(),
    };
  });

  return {
    diagnosisType,
    features,
    avoidances,
    answeredQuestionIds: [...answeredQuestionIds].sort(),
    unmappedAnswerIds: [...new Set(unmappedAnswerIds)].sort(),
    contradictionCount,
    freeTextOnly,
  };
}

