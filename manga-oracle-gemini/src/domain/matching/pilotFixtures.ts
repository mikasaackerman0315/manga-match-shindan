import { buildUserPreferenceFromAnswers } from "./buildUserPreference";
import { applyFeatureReviewMetadata } from "./featureReviewMetadata";
import type {
  FeatureVector,
  MangaFeatureEvidence,
  MangaFeatureKey,
  MangaFeatureProfile,
  UserPreferenceProfile,
} from "./types";

const PILOT_EVIDENCE = "既存DBのタグと説明文から作成した検証専用の手動特徴値";

function pilotProfile(
  mangaId: string,
  title: string,
  values: FeatureVector,
  confidence = 0.78,
): MangaFeatureProfile {
  const features: Partial<Record<MangaFeatureKey, MangaFeatureEvidence>> = {};
  (Object.entries(values) as Array<[MangaFeatureKey, number | null]>).forEach(([key, value]) => {
    features[key] = {
      key,
      value,
      confidence,
      evidence: [PILOT_EVIDENCE],
      sourceUrls: [],
    };
  });

  return {
    mangaId,
    title,
    features,
    overallConfidence: confidence,
    status: "pending",
    humanReviewed: false,
    featureVersion: "pilot-manual-1",
    lastVerifiedAt: null,
    eligibility: "pilot",
  };
}

export const LEGACY_PILOT_MANGA_FEATURES: MangaFeatureProfile[] = [
  pilotProfile("one_piece", "ONE PIECE", {
    action: 0.9, comedy: 0.6, fantasy: 0.8, adventure: 1, drama: 0.75,
    storySpeed: 0.72, complexity: 0.65, darkness: 0.35, emotionalWeight: 0.8,
    characterFocus: 0.8, plotFocus: 0.8, worldBuilding: 1, tension: 0.72,
    humor: 0.65, realism: 0.15, unpredictability: 0.6, catharsis: 0.95,
    violence: 0.55, gore: 0.2, characterDeath: 0.5, longSeries: 1,
    completed: 0, animeAdaptation: 1, beginnerFriendly: 0.78, episodic: 0.2, bingeReadable: 0.88,
  }),
  pilotProfile("jjk", "呪術廻戦", {
    action: 0.98, mystery: 0.55, horror: 0.72, fantasy: 0.72, drama: 0.7,
    storySpeed: 0.86, complexity: 0.72, darkness: 0.9, emotionalWeight: 0.78,
    characterFocus: 0.75, plotFocus: 0.85, worldBuilding: 0.8, tension: 0.95,
    humor: 0.35, realism: 0.2, unpredictability: 0.85, catharsis: 0.72,
    violence: 0.88, gore: 0.72, depressingContent: 0.8, characterDeath: 0.9,
    psychologicalStress: 0.78, disturbingContent: 0.75, longSeries: 0.65,
    completed: 1, animeAdaptation: 1, beginnerFriendly: 0.62, episodic: 0.15, bingeReadable: 0.9,
  }),
  pilotProfile("kaguya", "かぐや様は告らせたい", {
    romance: 0.95, comedy: 0.95, drama: 0.7, sliceOfLife: 0.65,
    storySpeed: 0.72, complexity: 0.55, darkness: 0.18, emotionalWeight: 0.75,
    characterFocus: 0.98, plotFocus: 0.58, worldBuilding: 0.25, tension: 0.45,
    humor: 0.98, realism: 0.72, unpredictability: 0.62, catharsis: 0.88,
    violence: 0.05, gore: 0, sexualContent: 0.18, bullying: 0.15,
    longSeries: 0.72, completed: 1, animeAdaptation: 1, beginnerFriendly: 0.92,
    episodic: 0.62, bingeReadable: 0.85,
  }),
  pilotProfile("yotsuba", "よつばと!", {
    comedy: 0.88, sliceOfLife: 1, drama: 0.35,
    storySpeed: 0.3, complexity: 0.12, darkness: 0.02, emotionalWeight: 0.42,
    characterFocus: 0.92, plotFocus: 0.18, worldBuilding: 0.28, tension: 0.03,
    humor: 0.92, realism: 0.88, unpredictability: 0.35, catharsis: 0.68,
    violence: 0, gore: 0, depressingContent: 0.02, psychologicalStress: 0.05,
    longSeries: 0.72, completed: 0, animeAdaptation: 0, beginnerFriendly: 1,
    episodic: 1, bingeReadable: 0.68,
  }),
  pilotProfile("uzumaki", "うずまき", {
    mystery: 0.8, horror: 1, fantasy: 0.55, drama: 0.65,
    storySpeed: 0.68, complexity: 0.72, darkness: 1, emotionalWeight: 0.7,
    characterFocus: 0.62, plotFocus: 0.82, worldBuilding: 0.82, tension: 0.98,
    humor: 0.02, realism: 0.35, unpredictability: 0.95, catharsis: 0.4,
    violence: 0.7, gore: 0.9, depressingContent: 0.9, characterDeath: 0.85,
    psychologicalStress: 0.95, disturbingContent: 1, longSeries: 0.1,
    completed: 1, animeAdaptation: 1, beginnerFriendly: 0.35, episodic: 0.72, bingeReadable: 0.78,
  }),
  pilotProfile("monster", "MONSTER", {
    mystery: 0.98, drama: 0.95, historical: 0.45,
    storySpeed: 0.58, complexity: 0.98, darkness: 0.88, emotionalWeight: 0.88,
    characterFocus: 0.92, plotFocus: 1, worldBuilding: 0.78, tension: 0.98,
    humor: 0.05, realism: 0.95, unpredictability: 0.95, catharsis: 0.78,
    violence: 0.72, gore: 0.35, depressingContent: 0.82, characterDeath: 0.85,
    psychologicalStress: 1, disturbingContent: 0.78, longSeries: 0.72,
    completed: 1, animeAdaptation: 1, beginnerFriendly: 0.48, episodic: 0.2, bingeReadable: 0.92,
  }),
  pilotProfile("blue_lock", "ブルーロック", {
    action: 0.72, sports: 1, drama: 0.72,
    storySpeed: 0.9, complexity: 0.48, darkness: 0.42, emotionalWeight: 0.72,
    characterFocus: 0.88, plotFocus: 0.72, worldBuilding: 0.32, tension: 0.95,
    humor: 0.28, realism: 0.48, unpredictability: 0.75, catharsis: 0.98,
    violence: 0.18, gore: 0, psychologicalStress: 0.62, longSeries: 0.78,
    completed: 0, animeAdaptation: 1, beginnerFriendly: 0.88, episodic: 0.2, bingeReadable: 0.98,
  }),
  pilotProfile("frieren", "葬送のフリーレン", {
    comedy: 0.42, fantasy: 1, sliceOfLife: 0.58, drama: 0.88, adventure: 0.82,
    storySpeed: 0.42, complexity: 0.62, darkness: 0.35, emotionalWeight: 0.92,
    characterFocus: 0.88, plotFocus: 0.68, worldBuilding: 0.98, tension: 0.52,
    humor: 0.45, realism: 0.18, unpredictability: 0.55, catharsis: 0.88,
    violence: 0.42, gore: 0.08, depressingContent: 0.38, characterDeath: 0.5,
    longSeries: 0.68, completed: 0, animeAdaptation: 1, beginnerFriendly: 0.88,
    episodic: 0.5, bingeReadable: 0.82,
  }),
  pilotProfile("look_back", "ルックバック", {
    sliceOfLife: 0.62, drama: 1,
    storySpeed: 0.68, complexity: 0.72, darkness: 0.58, emotionalWeight: 1,
    characterFocus: 1, plotFocus: 0.78, worldBuilding: 0.22, tension: 0.58,
    humor: 0.18, realism: 0.92, unpredictability: 0.78, catharsis: 0.92,
    violence: 0.28, gore: 0.08, depressingContent: 0.78, characterDeath: 0.78,
    psychologicalStress: 0.82, disturbingContent: 0.5, longSeries: 0,
    completed: 1, animeAdaptation: 1, beginnerFriendly: 0.78, episodic: 0, bingeReadable: 1,
  }),
  pilotProfile("deathnote", "DEATH NOTE", {
    mystery: 0.98, fantasy: 0.42, drama: 0.78,
    storySpeed: 0.9, complexity: 0.98, darkness: 0.92, emotionalWeight: 0.58,
    characterFocus: 0.82, plotFocus: 1, worldBuilding: 0.68, tension: 1,
    humor: 0.08, realism: 0.42, unpredictability: 1, catharsis: 0.68,
    violence: 0.48, gore: 0.12, depressingContent: 0.72, characterDeath: 1,
    psychologicalStress: 1, disturbingContent: 0.75, longSeries: 0.5,
    completed: 1, animeAdaptation: 1, beginnerFriendly: 0.68, episodic: 0.1, bingeReadable: 1,
  }),
  pilotProfile("haikyu", "ハイキュー!!", {
    comedy: 0.62, sports: 1, drama: 0.78,
    storySpeed: 0.88, complexity: 0.35, darkness: 0.08, emotionalWeight: 0.9,
    characterFocus: 0.98, plotFocus: 0.72, worldBuilding: 0.28, tension: 0.9,
    humor: 0.62, realism: 0.88, unpredictability: 0.62, catharsis: 1,
    violence: 0.08, gore: 0, depressingContent: 0.12, psychologicalStress: 0.38,
    longSeries: 0.85, completed: 1, animeAdaptation: 1, beginnerFriendly: 0.98,
    episodic: 0.22, bingeReadable: 0.96,
  }),
  pilotProfile("berserk", "ベルセルク", {
    action: 0.98, horror: 0.85, fantasy: 1, drama: 0.98, adventure: 0.82, historical: 0.55,
    storySpeed: 0.55, complexity: 0.92, darkness: 1, emotionalWeight: 1,
    characterFocus: 0.92, plotFocus: 0.92, worldBuilding: 1, tension: 0.98,
    humor: 0.12, realism: 0.28, unpredictability: 0.82, catharsis: 0.58,
    violence: 1, gore: 1, sexualContent: 0.72, nudity: 0.65, depressingContent: 0.98,
    characterDeath: 0.98, psychologicalStress: 1, abuse: 0.82, disturbingContent: 1,
    longSeries: 1, completed: 0, animeAdaptation: 1, beginnerFriendly: 0.2,
    episodic: 0.08, bingeReadable: 0.78,
  }),
];

export const PILOT_MANGA_FEATURES: MangaFeatureProfile[] = applyFeatureReviewMetadata(
  LEGACY_PILOT_MANGA_FEATURES,
);

type PilotUser = {
  id: string;
  label: string;
  profile: UserPreferenceProfile;
};

export const PILOT_USERS: PilotUser[] = [
  {
    id: "battle_gore_allowed",
    label: "バトル重視・グロ許容",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "detailed",
      answers: {
        setting: ["fantasy"], elements: ["battle", "adventure"], tone: ["burning"],
        protagonist: ["underdog_growth"], relationship: ["friendship"], structure: ["reading_growth"],
        pacing: ["page_turner"], depth: ["entertainment"], presentation: ["action"], ending: ["after_catharsis"],
      },
      avoidances: { gore: { mode: "allow", threshold: 0.8 } },
    }),
  },
  {
    id: "romance_violence_block",
    label: "恋愛重視・暴力NG",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "detailed",
      answers: {
        setting: ["modern", "school"], elements: ["romance"], tone: ["emotional", "warm"],
        relationship: ["romance_sweet"], structure: ["reading_daily_buildup"], pacing: ["light_read"],
        depth: ["human_drama"], presentation: ["romance_tension"], art: ["art_readable"], ending: ["after_warm"],
      },
      avoidances: { violence: { mode: "block", threshold: 0.45 } },
    }),
  },
  {
    id: "short_completed",
    label: "短く読める完結作品希望",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "detailed",
      answers: {
        tone: ["serious"], status: ["oneshot", "completed_only"], structure: ["reading_anthology"],
        pacing: ["quick_hit"], depth: ["human_drama"], presentation: ["emotional_scenes"],
        art: ["art_readable"], ending: ["after_lingering"],
      },
    }),
  },
  {
    id: "simple_story",
    label: "複雑な作品が苦手",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "detailed",
      answers: {
        setting: ["modern"], tone: ["light_comedy"], structure: ["reading_episodic"],
        pacing: ["light_read"], depth: ["entertainment"], presentation: ["fast_paced"],
        art: ["art_readable"], ending: ["after_clear"],
      },
    }),
  },
  {
    id: "dark_story",
    label: "ダーク作品好き",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "detailed",
      answers: {
        setting: ["horror", "fantasy"], elements: ["mystery", "survival"], tone: ["dark", "brutal"],
        protagonist: ["anti_hero"], structure: ["reading_mystery_box"], pacing: ["intense"],
        depth: ["psychological"], presentation: ["shock"], art: ["art_dark"], ending: ["after_unsettled"],
      },
      avoidances: { sexualContent: { mode: "dislike", threshold: 0.35 } },
    }),
  },
  {
    id: "beginner_friendly",
    label: "初心者向け希望",
    profile: buildUserPreferenceFromAnswers({
      diagnosisType: "simple",
      answers: {
        setting: ["modern"], elements: ["healing_story"], tone: ["healing"],
        protagonist: ["ordinary_extraordinary"], relationship: ["friendship"], depth: ["entertainment"],
      },
      avoidances: {
        gore: { mode: "block", threshold: 0.3 },
        disturbingContent: { mode: "dislike", threshold: 0.35 },
      },
    }),
  },
];
