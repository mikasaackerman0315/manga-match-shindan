import { MATCHING_V2_MANGA_FEATURES } from "../src/domain/matching/expandedProfiles";
import { buildUserPreferenceFromAnswers } from "../src/domain/matching/buildUserPreference";
import { PILOT_USERS } from "../src/domain/matching/pilotFixtures";
import { calculateMatch, rankMatches } from "../src/domain/matching/scoreMatch";

const additionalUsers = [
  {
    id: "science_fiction_worldbuilding",
    label: "SFと世界観重視",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "detailed",
      answers: {
        setting: ["sci_fi", "space"], elements: ["mystery", "adventure"],
        structure: ["reading_mystery_box"], depth: ["philosophical"], pacing: ["page_turner"],
      },
    }),
  },
  {
    id: "sports_growth",
    label: "スポーツと成長重視",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "detailed",
      answers: {
        setting: ["school"], elements: ["sports", "friendship"], tone: ["burning"],
        protagonist: ["underdog_growth"], relationship: ["friendship"], ending: ["after_catharsis"],
      },
    }),
  },
  {
    id: "healing_slice_of_life",
    label: "日常と癒し重視",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "detailed",
      answers: {
        setting: ["modern"], elements: ["healing_story"], tone: ["healing", "warm"],
        structure: ["reading_daily_buildup"], pacing: ["light_read"], ending: ["after_warm"],
      },
      avoidances: { gore: { mode: "block", threshold: 0.3 } },
    }),
  },
  {
    id: "mystery_complexity",
    label: "ミステリーと考察重視",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "detailed",
      answers: {
        setting: ["modern"], elements: ["mystery"], structure: ["reading_mystery_box"],
        pacing: ["intense"], depth: ["psychological"], ending: ["after_lingering"],
      },
    }),
  },
];

const users = [...PILOT_USERS, ...additionalUsers];
const userReports = users.map((user) => {
  const results = rankMatches(MATCHING_V2_MANGA_FEATURES.map((manga) => calculateMatch(user.profile, manga)));
  const visible = results.filter((result) => result.displayScore !== null && !result.excluded);
  const scores = visible.map((result) => result.displayScore as number).sort((a, b) => a - b);
  const middle = Math.floor(scores.length / 2);
  const median = scores.length % 2
    ? scores[middle]
    : (scores[middle - 1] + scores[middle]) / 2;
  return {
    id: user.id,
    label: user.label,
    evaluated: visible.length,
    excluded: results.filter((result) => result.excluded).length,
    nullScores: results.filter((result) => result.displayScore === null).length,
    average: Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2)),
    median: Number(median.toFixed(2)),
    above80: scores.filter((score) => score >= 80).length,
    above90: scores.filter((score) => score >= 90).length,
    averageCoverage: Number((visible.reduce((sum, result) => sum + result.coverage.ratio, 0) / visible.length).toFixed(3)),
    top5: visible.slice(0, 5).map((result) => ({
      mangaId: result.mangaId,
      score: result.displayScore as number,
      confidence: result.confidenceLabel,
      coverage: Number(result.coverage.ratio.toFixed(3)),
    })),
    bottom3: visible.slice(-3).map((result) => ({ mangaId: result.mangaId, score: result.displayScore })),
  };
});

const allScores = userReports.flatMap((report) => report.top5.map((item) => item.score));
const topFrequency = userReports.flatMap((report) => report.top5).reduce<Record<string, number>>((counts, item) => {
  counts[item.mangaId] = (counts[item.mangaId] || 0) + 1;
  return counts;
}, {});

console.log(JSON.stringify({
  engineVersion: "match-v2-expanded-candidate-1",
  profileCount: MATCHING_V2_MANGA_FEATURES.length,
  userCount: users.length,
  combinationCount: MATCHING_V2_MANGA_FEATURES.length * users.length,
  topFiveScoreRange: { minimum: Math.min(...allScores), maximum: Math.max(...allScores) },
  topFrequency: Object.entries(topFrequency).sort((a, b) => b[1] - a[1]),
  users: userReports,
}, null, 2));
