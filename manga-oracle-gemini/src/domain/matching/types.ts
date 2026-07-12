export const MANGA_FEATURE_KEYS = [
  "action",
  "romance",
  "comedy",
  "mystery",
  "horror",
  "fantasy",
  "scienceFiction",
  "sports",
  "sliceOfLife",
  "drama",
  "adventure",
  "historical",
  "storySpeed",
  "complexity",
  "darkness",
  "emotionalWeight",
  "characterFocus",
  "plotFocus",
  "worldBuilding",
  "tension",
  "humor",
  "realism",
  "unpredictability",
  "catharsis",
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
  "longSeries",
  "completed",
  "animeAdaptation",
  "beginnerFriendly",
  "episodic",
  "bingeReadable",
] as const;

export type MangaFeatureKey = (typeof MANGA_FEATURE_KEYS)[number];

export type FeatureVector = Partial<Record<MangaFeatureKey, number | null>>;

export type FeatureStatus = "pending" | "active" | "needs_review" | "rejected";
export type ProfileEligibility = "production" | "pilot" | "review_only";

export type FeatureReviewStatus =
  | "approved"
  | "approved_provisionally"
  | "hold"
  | "not_reviewed";

export type FeatureReviewMetadata = {
  mangaId: string;
  feature: MangaFeatureKey;
  value: number | null;
  confidence: number;
  reviewStatus: FeatureReviewStatus;
  evidenceIds: string[];
  reviewedAt: string | null;
};

export type MangaFeatureEvidence = {
  key: MangaFeatureKey;
  value: number | null;
  confidence: number;
  evidence: string[];
  sourceUrls: string[];
};

export type MangaFeatureProfile = {
  mangaId: string;
  title: string;
  features: Partial<Record<MangaFeatureKey, MangaFeatureEvidence>>;
  overallConfidence: number;
  status: FeatureStatus;
  humanReviewed: boolean;
  featureVersion: string;
  lastVerifiedAt: string | null;
  eligibility?: ProfileEligibility;
};

export type UserFeaturePreference = {
  target: number;
  importance: number;
  sourceAnswerIds: string[];
};

export type SafetyFeatureKey =
  | "violence"
  | "gore"
  | "sexualContent"
  | "nudity"
  | "depressingContent"
  | "characterDeath"
  | "bullying"
  | "psychologicalStress"
  | "abuse"
  | "disturbingContent";

export type AvoidancePreference = {
  mode: "allow" | "dislike" | "block";
  threshold: number;
  sensitivity?: BlockSensitivity;
};

export type BlockSensitivity =
  | "avoid_moderate_and_above"
  | "avoid_strong_and_above"
  | "avoid_extreme_only";

export type DiagnosisType = "none" | "simple" | "detailed";

export type UserPreferenceProfile = {
  diagnosisType: DiagnosisType;
  features: Partial<Record<MangaFeatureKey, UserFeaturePreference>>;
  avoidances: Partial<Record<SafetyFeatureKey, AvoidancePreference>>;
  answeredQuestionIds: string[];
  unmappedAnswerIds: string[];
  contradictionCount: number;
  freeTextOnly: boolean;
};

export type MatchTrait = {
  key: MangaFeatureKey;
  label: string;
  userTarget: number;
  mangaValue: number;
  contribution: number;
};

export type CautionTrait = {
  key: MangaFeatureKey;
  label: string;
  userTarget: number;
  mangaValue: number;
  penalty: number;
};

export type MatchResult = {
  mangaId: string;
  rawScore: number;
  displayScore: number | null;
  rankingScore: number;
  confidenceScore: number;
  confidenceLabel: "low" | "medium" | "high";
  excluded: boolean;
  matchedTraits: MatchTrait[];
  cautionTraits: CautionTrait[];
  excludedReasons: string[];
  evaluatedFeatureCount: number;
  coverage: MatchCoverage;
  reason: string;
};

export type MatchCoverage = {
  requestedWeight: number;
  evaluatedWeight: number;
  ratio: number;
};

export type AnswerFeatureRule = Partial<
  Record<MangaFeatureKey, { target: number; weight: number }>
>;

export type DiagnosisAnswers = Record<string, string[] | string | undefined>;
