import { buildUserPreferenceFromAnswers } from "./buildUserPreference";

export const HARDENING_ADDITIONAL_USERS = [
  {
    id: "science_fiction_worldbuilding", label: "SFと世界観重視",
    profile: buildUserPreferenceFromAnswers({ diagnosisType: "detailed", answers: {
      setting: ["sci_fi", "space"], elements: ["mystery", "adventure"],
      structure: ["reading_mystery_box"], depth: ["philosophical"], pacing: ["page_turner"],
    } }),
  },
  {
    id: "sports_growth", label: "スポーツと成長重視",
    profile: buildUserPreferenceFromAnswers({ diagnosisType: "detailed", answers: {
      setting: ["school"], elements: ["sports", "friendship"], tone: ["burning"],
      protagonist: ["underdog_growth"], relationship: ["friendship"], ending: ["after_catharsis"],
    } }),
  },
  {
    id: "healing_slice_of_life", label: "日常と癒し重視",
    profile: buildUserPreferenceFromAnswers({ diagnosisType: "detailed", answers: {
      setting: ["modern"], elements: ["healing_story"], tone: ["healing", "warm"],
      structure: ["reading_daily_buildup"], pacing: ["light_read"], ending: ["after_warm"],
    }, avoidances: { gore: { mode: "block", threshold: 0.3 } } }),
  },
  {
    id: "mystery_complexity", label: "ミステリーと考察重視",
    profile: buildUserPreferenceFromAnswers({ diagnosisType: "detailed", answers: {
      setting: ["modern"], elements: ["mystery"], structure: ["reading_mystery_box"],
      pacing: ["intense"], depth: ["psychological"], ending: ["after_lingering"],
    } }),
  },
];
