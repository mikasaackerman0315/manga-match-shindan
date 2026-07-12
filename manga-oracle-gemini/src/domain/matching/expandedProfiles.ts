import { CORE_DB } from "../../data/coreDB";
import { CORE_DB_EXTRA } from "../../data/coreDB_extra";
import { CORE_DB_EXTRA2 } from "../../data/coreDB_extra2";
import { CORE_DB_EXTRA3 } from "../../data/coreDB_extra3";
import { CORE_DB_EXTRA4 } from "../../data/coreDB_extra4";
import { CORE_DB_EXTRA5 } from "../../data/coreDB_extra5";
import { PILOT_MANGA_FEATURES } from "./pilotFixtures";
import type {
  MangaFeatureEvidence,
  MangaFeatureKey,
  MangaFeatureProfile,
} from "./types";

type CuratedManga = {
  id: string;
  title_ja: string;
  title_en?: string;
  volumes: number;
  status: string;
  anime: boolean;
  tags: string[];
};

export const EXPANDED_MATCHING_PROFILE_IDS = [
  "one_piece", "jjk", "kaguya", "yotsuba", "uzumaki", "monster", "blue_lock", "frieren",
  "look_back", "deathnote", "haikyu", "berserk", "kaiju_no_8", "magic_makeup",
  "juujika_no_rokunin", "ruri_dragon", "the_fragrant_flower_blooms_with_dignity", "dandadan",
  "sakamoto_days", "wind_breaker", "shangri_la", "centuria", "ichi_the_witch", "kagurabachi",
  "gachiakuta", "the_summer_hikaru_died", "nana", "slamdunk", "dungeon_meshi",
  "promised_neverland", "chihayafuru", "you_and_i_are_polar_opposites", "aoashi", "drama_queen",
  "kaisha_to_shiseikatsu_on_to_off", "smoking_behind_the_supermarket_with_you", "dogsred",
  "witch_watch", "sentai_daishikkaku", "space_brothers", "spy_family", "vinland", "kingdom",
  "bleach", "shingeki_kyojin", "naruto", "fruits_basket", "demon_slayer", "fma", "mha",
] as const;

const CURATED_DB = [
  ...CORE_DB,
  ...CORE_DB_EXTRA,
  ...CORE_DB_EXTRA2,
  ...CORE_DB_EXTRA3,
  ...CORE_DB_EXTRA4,
  ...CORE_DB_EXTRA5,
] as CuratedManga[];
const CURATED_BY_ID = new Map(CURATED_DB.map((manga) => [manga.id, manga]));
const PILOT_BY_ID = new Map(PILOT_MANGA_FEATURES.map((profile) => [profile.mangaId, profile]));

type CandidateRule = {
  feature: MangaFeatureKey;
  value: number;
  confidence?: number;
};

const TAG_RULES: Record<string, CandidateRule[]> = {
  battle: [{ feature: "action", value: 0.9 }],
  action: [{ feature: "action", value: 0.9 }],
  romance: [{ feature: "romance", value: 0.9 }],
  light_comedy: [{ feature: "comedy", value: 0.85 }, { feature: "darkness", value: 0.15 }],
  comedy_gag: [{ feature: "comedy", value: 0.9 }, { feature: "humor", value: 0.9 }],
  mystery: [{ feature: "mystery", value: 0.9 }],
  horror: [{ feature: "horror", value: 0.9 }, { feature: "disturbingContent", value: 0.65, confidence: 0.45 }],
  fantasy: [{ feature: "fantasy", value: 0.9 }],
  urban_fantasy: [{ feature: "fantasy", value: 0.85 }],
  mythology: [{ feature: "fantasy", value: 0.8 }],
  supernatural: [{ feature: "fantasy", value: 0.75 }],
  slice_of_life: [{ feature: "sliceOfLife", value: 0.95 }, { feature: "characterFocus", value: 0.85 }],
  daily_buildup: [{ feature: "sliceOfLife", value: 0.8 }, { feature: "storySpeed", value: 0.4 }],
  human_drama: [{ feature: "drama", value: 0.9 }, { feature: "characterFocus", value: 0.85 }],
  emotional: [{ feature: "drama", value: 0.75 }, { feature: "emotionalWeight", value: 0.85 }],
  sports: [{ feature: "sports", value: 0.95 }],
  sci_fi: [{ feature: "scienceFiction", value: 0.9 }],
  space: [{ feature: "scienceFiction", value: 0.85 }, { feature: "worldBuilding", value: 0.85 }],
  virtual: [{ feature: "scienceFiction", value: 0.75 }],
  adventure: [{ feature: "adventure", value: 0.9 }],
  journey: [{ feature: "adventure", value: 0.85 }],
  historical: [{ feature: "historical", value: 0.9 }],
  fast_paced: [{ feature: "storySpeed", value: 0.9 }],
  slow_burn: [{ feature: "storySpeed", value: 0.3 }],
  episodic: [{ feature: "episodic", value: 0.85 }],
  twist: [{ feature: "complexity", value: 0.75 }, { feature: "unpredictability", value: 0.9 }],
  mystery_box: [{ feature: "complexity", value: 0.85 }, { feature: "unpredictability", value: 0.85 }],
  philosophical: [{ feature: "complexity", value: 0.8 }, { feature: "emotionalWeight", value: 0.75 }],
  psychological: [{ feature: "complexity", value: 0.8 }, { feature: "psychologicalStress", value: 0.65, confidence: 0.45 }],
  dark: [{ feature: "darkness", value: 0.9 }],
  brutal: [{ feature: "darkness", value: 0.95 }, { feature: "violence", value: 0.7, confidence: 0.45 }],
  melancholic: [{ feature: "darkness", value: 0.7 }, { feature: "emotionalWeight", value: 0.8 }],
  wholesome: [{ feature: "darkness", value: 0.1 }, { feature: "catharsis", value: 0.8 }],
  healing: [{ feature: "darkness", value: 0.1 }, { feature: "catharsis", value: 0.85 }],
  burning: [{ feature: "emotionalWeight", value: 0.8 }, { feature: "tension", value: 0.75 }],
  tense: [{ feature: "tension", value: 0.9 }],
  suspense: [{ feature: "tension", value: 0.9 }],
  realism: [{ feature: "realism", value: 0.9 }],
  realistic: [{ feature: "realism", value: 0.9 }],
  worldbuilding: [{ feature: "worldBuilding", value: 0.95 }],
  long_arc: [{ feature: "plotFocus", value: 0.85 }],
  ensemble: [{ feature: "characterFocus", value: 0.8 }],
  long_running: [{ feature: "longSeries", value: 0.95 }],
};

function toIncrement(value: number): number {
  return Math.max(0, Math.min(1, Math.round(value * 20) / 20));
}

function setCandidate(
  features: Partial<Record<MangaFeatureKey, MangaFeatureEvidence>>,
  mangaId: string,
  rule: CandidateRule,
  source: string,
): void {
  const current = features[rule.feature];
  const value = toIncrement(rule.value);
  if (current && typeof current.value === "number" && current.value >= value) return;
  features[rule.feature] = {
    key: rule.feature,
    value,
    confidence: rule.confidence ?? 0.55,
    evidence: [`curated-db:${mangaId}:${source}`],
    sourceUrls: [],
  };
}

export function buildCuratedCandidateProfile(manga: CuratedManga): MangaFeatureProfile {
  const features: Partial<Record<MangaFeatureKey, MangaFeatureEvidence>> = {};
  (manga.tags || []).forEach((tag) => {
    (TAG_RULES[tag] || []).forEach((rule) => setCandidate(features, manga.id, rule, `tag:${tag}`));
  });

  const volumes = Number(manga.volumes) || 0;
  const longSeries = volumes >= 30 ? 0.95 : volumes >= 16 ? 0.75 : volumes >= 8 ? 0.5 : 0.2;
  setCandidate(features, manga.id, { feature: "longSeries", value: longSeries, confidence: 0.6 }, "volumes");
  setCandidate(features, manga.id, {
    feature: "completed",
    value: manga.status === "completed" ? 1 : 0,
    confidence: 0.65,
  }, "status");
  setCandidate(features, manga.id, {
    feature: "animeAdaptation",
    value: manga.anime ? 1 : 0,
    confidence: 0.65,
  }, "anime");

  if (manga.status === "completed" && volumes > 0 && volumes <= 20) {
    setCandidate(features, manga.id, { feature: "bingeReadable", value: 0.8, confidence: 0.5 }, "status+volumes");
  }

  return {
    mangaId: manga.id,
    title: manga.title_ja,
    features,
    overallConfidence: 0.55,
    status: "needs_review",
    humanReviewed: false,
    featureVersion: "curated-db-candidate-1",
    lastVerifiedAt: null,
    eligibility: "review_only",
  };
}

export const MATCHING_V2_MANGA_FEATURES: MangaFeatureProfile[] = EXPANDED_MATCHING_PROFILE_IDS
  .map((mangaId) => {
    const pilot = PILOT_BY_ID.get(mangaId);
    if (pilot) return pilot;
    const manga = CURATED_BY_ID.get(mangaId);
    return manga ? buildCuratedCandidateProfile(manga) : null;
  })
  .filter((profile): profile is MangaFeatureProfile => Boolean(profile));

export const MATCHING_V2_FEATURES_BY_ID = new Map(
  MATCHING_V2_MANGA_FEATURES.map((profile) => [profile.mangaId, profile]),
);

export function isExpandedMatchingProfilesEnabled(
  value = process.env.MATCHING_V2_EXPANDED_PROFILES_ENABLED,
): boolean {
  return `${value || ""}`.trim().toLowerCase() === "true";
}

export function getCuratedMangaForProfile(mangaId: string): CuratedManga | undefined {
  return CURATED_BY_ID.get(mangaId);
}
