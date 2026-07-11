type MatchPresentationInput = {
  matchScore?: number | null;
  matchConfidence?: { score?: number; label?: "low" | "medium" | "high" } | null;
  matchedTraits?: Array<{ key?: string; label?: string }>;
  cautionTraits?: Array<{ key?: string; label?: string }>;
};

const CONFIDENCE_LABELS = {
  ja: { low: "低", medium: "中", high: "高" },
  en: { low: "Low", medium: "Medium", high: "High" },
} as const;

export function getMatchPresentation(input: MatchPresentationInput, language: "ja" | "en" = "ja") {
  const hasScore = typeof input.matchScore === "number" && Number.isFinite(input.matchScore);
  const confidenceKey = input.matchConfidence?.label;
  return {
    hasScore,
    score: hasScore ? Math.max(0, Math.min(100, Math.round(input.matchScore as number))) : null,
    heading: hasScore
      ? (language === "ja" ? "あなたとの相性" : "Your Match")
      : (language === "ja" ? "おすすめ候補" : "Recommended Pick"),
    confidence: confidenceKey ? CONFIDENCE_LABELS[language][confidenceKey] : null,
    matchedTraits: Array.isArray(input.matchedTraits) ? input.matchedTraits.filter((trait) => trait?.label).slice(0, 3) : [],
    cautionTraits: Array.isArray(input.cautionTraits) ? input.cautionTraits.filter((trait) => trait?.label).slice(0, 2) : [],
  };
}
