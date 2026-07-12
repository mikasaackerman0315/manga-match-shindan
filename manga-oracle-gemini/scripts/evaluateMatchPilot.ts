import { PILOT_MANGA_FEATURES, PILOT_USERS } from "../src/domain/matching/pilotFixtures";
import { attachMatchingV2AndFilter } from "../src/domain/matching/recommendationAdapter";
import { calculateMatch, rankMatches } from "../src/domain/matching/scoreMatch";

const users = PILOT_USERS.map((user) => {
  const results = rankMatches(PILOT_MANGA_FEATURES.map((manga) => calculateMatch(user.profile, manga)));
  return {
    id: user.id,
    label: user.label,
    top10: results.slice(0, 10).map((result) => ({
      mangaId: result.mangaId,
      rawScore: Number(result.rawScore.toFixed(4)),
      displayScore: result.displayScore,
      confidence: {
        score: Number(result.confidenceScore.toFixed(4)),
        label: result.confidenceLabel,
      },
      excluded: result.excluded,
      matchedTraits: result.matchedTraits.map((trait) => trait.label),
      cautionTraits: result.cautionTraits.map((trait) => trait.label),
      excludedReasons: result.excludedReasons,
    })),
  };
});

const evaluationRecords = PILOT_USERS.flatMap((user) => (
  PILOT_MANGA_FEATURES.map((manga) => ({
    user,
    result: calculateMatch(user.profile, manga),
  }))
));
const allResults = evaluationRecords.map(({ result }) => result);
const visibleScores = allResults
  .filter((result) => result.displayScore !== null && !result.excluded)
  .map((result) => result.displayScore as number);
const sortedScores = [...visibleScores].sort((a, b) => a - b);
const middle = Math.floor(sortedScores.length / 2);
const median = sortedScores.length % 2 === 0
  ? (sortedScores[middle - 1] + sortedScores[middle]) / 2
  : sortedScores[middle];
const determinismSample = calculateMatch(PILOT_USERS[0].profile, PILOT_MANGA_FEATURES[0]);
const determinismCheck = JSON.stringify(determinismSample)
  === JSON.stringify(calculateMatch(PILOT_USERS[0].profile, PILOT_MANGA_FEATURES[0]));
const apiVisibleResults = allResults.filter((result) => result.excludedReasons.length === 0);
const dislikeRetained = evaluationRecords.filter(({ user, result }) => {
  if (result.excluded) return false;
  const dislikeKeys = new Set(
    Object.entries(user.profile.avoidances)
      .filter(([, avoidance]) => avoidance?.mode === "dislike")
      .map(([key]) => key),
  );
  return result.cautionTraits.some((trait) => dislikeKeys.has(trait.key));
}).length;
const outsideControlRetained = PILOT_USERS.filter(() => {
  const payload = attachMatchingV2AndFilter({
    recommendations: [{ id: "non_pilot_control" }],
  }, {
    enabled: true,
    answers: {},
    diagnosisType: "simple",
  });
  return payload.recommendations?.length === 1;
}).length;
const disabledControlPayload = {
  recommendations: PILOT_MANGA_FEATURES.map((manga) => ({ id: manga.mangaId })),
};
const disabledControlResult = attachMatchingV2AndFilter(disabledControlPayload, { enabled: false });
const disabledWronglyRemoved = disabledControlPayload.recommendations.length
  - (disabledControlResult.recommendations?.length || 0);

const report = {
  engineVersion: "match-v2-pilot-1",
  mangaCount: PILOT_MANGA_FEATURES.length,
  userCount: PILOT_USERS.length,
  distribution: {
    evaluated: visibleScores.length,
    minimum: Math.min(...visibleScores),
    maximum: Math.max(...visibleScores),
    average: Number((visibleScores.reduce((sum, score) => sum + score, 0) / visibleScores.length).toFixed(2)),
    median: Number(median.toFixed(2)),
    above80: visibleScores.filter((score) => score >= 80).length,
    above80Rate: Number((visibleScores.filter((score) => score >= 80).length / visibleScores.length).toFixed(4)),
    above90: visibleScores.filter((score) => score >= 90).length,
    above90Rate: Number((visibleScores.filter((score) => score >= 90).length / visibleScores.length).toFixed(4)),
    nullScores: allResults.filter((result) => result.displayScore === null).length,
    excluded: allResults.filter((result) => result.excluded).length,
    lowConfidence: allResults.filter((result) => result.confidenceLabel === "low").length,
  },
  recommendationFlow: {
    totalCombinations: allResults.length,
    statisticalEvaluationCount: visibleScores.length,
    blockJudgmentCount: allResults.filter((result) => result.excluded).length,
    removedFromApiDisplayCount: allResults.length - apiVisibleResults.length,
    finalPilotDisplayCount: apiVisibleResults.length,
    dislikeRetainedCount: dislikeRetained,
    v2OutsideRetainedControlCount: outsideControlRetained,
    disabledFlagWronglyRemovedCount: disabledWronglyRemoved,
  },
  deterministic: determinismCheck,
  users,
};

console.log(JSON.stringify(report, null, 2));
