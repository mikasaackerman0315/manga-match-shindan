import type {
  AvoidancePreference,
  BlockSensitivity,
  MangaFeatureKey,
  SafetyFeatureKey,
} from "./types";

export type MatchCategory =
  | "genre"
  | "storyStyle"
  | "mood"
  | "characterAndWorld"
  | "format"
  | "safety";

export const MATCH_CATEGORY_WEIGHTS: Record<MatchCategory, number> = {
  genre: 0.28,
  storyStyle: 0.24,
  mood: 0.18,
  characterAndWorld: 0.12,
  format: 0.08,
  safety: 0.10,
};

export const FEATURE_CATEGORY: Record<MangaFeatureKey, MatchCategory> = {
  action: "genre",
  romance: "genre",
  comedy: "genre",
  mystery: "genre",
  horror: "genre",
  fantasy: "genre",
  scienceFiction: "genre",
  sports: "genre",
  sliceOfLife: "genre",
  drama: "genre",
  adventure: "genre",
  historical: "genre",
  storySpeed: "storyStyle",
  complexity: "storyStyle",
  unpredictability: "storyStyle",
  episodic: "storyStyle",
  bingeReadable: "storyStyle",
  darkness: "mood",
  emotionalWeight: "mood",
  tension: "mood",
  humor: "mood",
  catharsis: "mood",
  characterFocus: "characterAndWorld",
  plotFocus: "characterAndWorld",
  worldBuilding: "characterAndWorld",
  realism: "characterAndWorld",
  longSeries: "format",
  completed: "format",
  animeAdaptation: "format",
  beginnerFriendly: "format",
  violence: "safety",
  gore: "safety",
  sexualContent: "safety",
  nudity: "safety",
  depressingContent: "safety",
  characterDeath: "safety",
  bullying: "safety",
  psychologicalStress: "safety",
  abuse: "safety",
  disturbingContent: "safety",
};

export const SAFETY_FEATURE_KEYS = new Set<SafetyFeatureKey>([
  "violence",
  "gore",
  "sexualContent",
  "nudity",
  "depressingContent",
  "characterDeath",
  "bullying",
  "psychologicalStress",
  "abuse",
  "disturbingContent",
]);

export const FEATURE_LABELS_JA: Record<MangaFeatureKey, string> = {
  action: "アクション",
  romance: "恋愛",
  comedy: "コメディ",
  mystery: "ミステリー",
  horror: "ホラー",
  fantasy: "ファンタジー",
  scienceFiction: "SF",
  sports: "スポーツ",
  sliceOfLife: "日常",
  drama: "人間ドラマ",
  adventure: "冒険",
  historical: "歴史",
  storySpeed: "物語のテンポ",
  complexity: "設定や構成の複雑さ",
  darkness: "ダークさ",
  emotionalWeight: "感情の重さ",
  characterFocus: "キャラクター重視",
  plotFocus: "物語重視",
  worldBuilding: "世界観の作り込み",
  tension: "緊張感",
  humor: "笑い",
  realism: "現実感",
  unpredictability: "意外性",
  catharsis: "読後のカタルシス",
  violence: "暴力描写",
  gore: "グロ描写",
  sexualContent: "性的表現",
  nudity: "裸体描写",
  depressingContent: "重く沈む展開",
  characterDeath: "死亡描写",
  bullying: "いじめ描写",
  psychologicalStress: "心理的ストレス",
  abuse: "虐待描写",
  disturbingContent: "不快・不穏な描写",
  longSeries: "長編",
  completed: "完結済み",
  animeAdaptation: "アニメ化",
  beginnerFriendly: "読みやすさ",
  episodic: "1話完結性",
  bingeReadable: "一気読みしやすさ",
};

export const MATCH_ENGINE_CONFIG = {
  engineVersion: "match-v2-pilot-1",
  minimumFeatureCount: 4,
  minimumBlockConfidence: 0.6,
  maximumSafetyPenalty: MATCH_CATEGORY_WEIGHTS.safety,
  confidenceHighThreshold: 0.8,
  confidenceMediumThreshold: 0.55,
  simpleConfidenceCap: 0.79,
  sigmoidSlope: 9,
  sigmoidMidpoint: 0.68,
  minimumDisplayScore: 10,
  maximumDisplayScore: 97,
  expectedAnswers: {
    none: 0,
    simple: 6,
    detailed: 15,
  },
} as const;

export const CALIBRATED_BLOCK_THRESHOLDS: Partial<Record<SafetyFeatureKey, number>> = {
  violence: 0.65,
  gore: 0.65,
  sexualContent: 0.5,
  disturbingContent: 0.65,
  psychologicalStress: 0.65,
  characterDeath: 0.65,
};

export const CALIBRATED_BLOCK_MIN_CONFIDENCE = 0.8;

export const BLOCK_SENSITIVITY_THRESHOLDS: Record<BlockSensitivity, number> = {
  avoid_moderate_and_above: 0.5,
  avoid_strong_and_above: 0.65,
  avoid_extreme_only: 0.8,
};

export function isCalibratedBlockPolicyEnabled(
  value = process.env.MATCHING_V2_CALIBRATED_BLOCK_ENABLED,
): boolean {
  return `${value || ""}`.trim().toLowerCase() === "true";
}

export function resolveBlockPolicy(
  feature: SafetyFeatureKey,
  avoidance: AvoidancePreference,
  enabled = isCalibratedBlockPolicyEnabled(),
): { threshold: number; minimumConfidence: number } {
  if (!enabled) {
    return {
      threshold: avoidance.threshold,
      minimumConfidence: MATCH_ENGINE_CONFIG.minimumBlockConfidence,
    };
  }

  const sensitivityThreshold = avoidance.sensitivity
    ? BLOCK_SENSITIVITY_THRESHOLDS[avoidance.sensitivity]
    : undefined;
  return {
    threshold: sensitivityThreshold
      ?? CALIBRATED_BLOCK_THRESHOLDS[feature]
      ?? avoidance.threshold,
    minimumConfidence: CALIBRATED_BLOCK_MIN_CONFIDENCE,
  };
}
