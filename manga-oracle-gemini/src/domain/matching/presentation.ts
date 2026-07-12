type MatchPresentationInput = {
  matchScore?: number | null;
  matchConfidence?: { score?: number; label?: "low" | "medium" | "high" } | null;
  matchedTraits?: Array<{ key?: string; label?: string }>;
  cautionTraits?: Array<{ key?: string; label?: string }>;
  excludedReasons?: string[];
};

const CONFIDENCE_LABELS = {
  ja: { low: "低", medium: "中", high: "高" },
  en: { low: "Low", medium: "Medium", high: "High" },
} as const;

export function getMatchPresentation(input: MatchPresentationInput, language: "ja" | "en" = "ja") {
  const hidden = Array.isArray(input.excludedReasons) && input.excludedReasons.length > 0;
  const hasScore = typeof input.matchScore === "number" && Number.isFinite(input.matchScore);
  const confidenceKey = input.matchConfidence?.label;
  return {
    hidden,
    hasScore: !hidden && hasScore,
    score: !hidden && hasScore ? Math.max(0, Math.min(100, Math.round(input.matchScore as number))) : null,
    heading: hidden
      ? null
      : hasScore
      ? (language === "ja" ? "あなたとの相性" : "Your Match")
      : (language === "ja" ? "おすすめ候補" : "Recommended Pick"),
    confidence: !hidden && confidenceKey ? CONFIDENCE_LABELS[language][confidenceKey] : null,
    matchedTraits: !hidden && Array.isArray(input.matchedTraits) ? input.matchedTraits.filter((trait) => trait?.label).slice(0, 3) : [],
    cautionTraits: !hidden && Array.isArray(input.cautionTraits) ? input.cautionTraits.filter((trait) => trait?.label).slice(0, 2) : [],
  };
}

export function filterVisibleRecommendations<T extends MatchPresentationInput>(recommendations: T[]): T[] {
  return recommendations.filter((recommendation) => (
    !Array.isArray(recommendation.excludedReasons) || recommendation.excludedReasons.length === 0
  ));
}
