"use client";

import { useEffect, useMemo, useState } from "react";
import MangaCover from "../../components/MangaCover";
import WatchLaterButton from "../../components/WatchLaterButton";
import { getMangaCoverForItem } from "../../data/mangaCovers";
import { BROWSE_PROFILE_STORAGE_KEY, normalizeBrowseProfile } from "@/lib/browseProfile";

const browseSerif = "'Noto Serif JP', 'Cormorant Garamond', serif";

const statusLabel = {
  completed: "完結済み",
  ongoing: "連載中",
  hiatus: "休載中",
};

const tagLabels = {
  fantasy: "ファンタジー",
  battle: "バトル",
  romance: "恋愛",
  mystery: "ミステリー",
  sports: "スポーツ",
  horror: "ホラー",
  dark: "ダーク",
  emotional: "感情描写",
  healing: "癒し",
  school: "青春",
  workplace: "仕事",
  human_drama: "人間ドラマ",
  action: "アクション",
  comedy_gag: "ギャグ",
  suspense: "サスペンス",
  psychological: "心理",
  sci_fi: "SF",
  historical: "歴史",
  slice_of_life: "日常",
  self_discovery: "成長",
  worldbuilding: "世界観",
  friendship: "友情",
  light_comedy: "軽め",
};

const genreRules = {
  battle: ["battle", "action", "burning", "tournament", "revenge", "dynamic"],
  fantasy: ["fantasy", "urban_fantasy", "isekai", "mythology", "worldbuilding", "adventure"],
  sf: ["sci_fi", "space", "virtual", "post_apocalypse", "time_loop"],
  mystery: ["mystery", "suspense", "psychological", "twist", "mystery_box"],
  romance: ["romance", "shojo_kirakira", "warm", "emotional"],
  school: ["school", "coming_of_age", "friendship", "self_discovery"],
  horror: ["horror", "dark", "brutal", "shock"],
  sports: ["sports", "tournament", "burning"],
  slice: ["slice_of_life", "healing", "wholesome", "daily_buildup", "comfort"],
  comedy: ["light_comedy", "comedy_gag", "satirical", "chaos"],
  historical: ["historical", "war", "politics"],
};

const dislikeRules = {
  gore: ["brutal", "horror", "shock"],
  violence: ["brutal", "revenge", "battle", "war"],
  tragedy: ["dark", "melancholic", "psychological", "existential"],
  repetition: ["twist", "mystery_box", "shock"],
  sexual: ["romance", "adult"],
  horror: ["horror", "supernatural", "dark"],
  long: ["long_running", "long_arc"],
};

const moodRules = {
  exciting: ["battle", "action", "adventure", "fast_paced", "burning"],
  emotional: ["emotional", "human_drama", "family_theme", "emotional_catharsis"],
  heartwarming: ["romance", "warm", "wholesome", "healing"],
  funny: ["light_comedy", "comedy_gag", "chaos"],
  tense: ["suspense", "mystery", "survival", "tense"],
  thinking: ["philosophical", "psychological", "moral", "social"],
  refreshing: ["underdog_growth", "sports", "burning", "friendship"],
  casual: ["slice_of_life", "episodic", "light_comedy"],
};

function countMatches(tags, rules) {
  return rules.reduce((score, tag) => score + (tags.includes(tag) ? 1 : 0), 0);
}

function scoreManga(manga, profile) {
  if (!profile) return 0;
  const tags = manga.tags || [];
  let score = 0;

  for (const genre of profile.genres || []) {
    score += countMatches(tags, genreRules[genre] || []) * 4;
  }

  for (const mood of profile.moods || []) {
    score += countMatches(tags, moodRules[mood] || []) * 3;
  }

  for (const dislike of profile.dislikes || []) {
    score -= countMatches(tags, dislikeRules[dislike] || []) * 5;
  }

  if (profile.dislikes?.includes("long") && manga.volumes >= 50) score -= 6;
  if (profile.frequency === "rarely" && manga.volumes >= 30) score -= 3;
  if (profile.frequency === "almost_daily" && manga.volumes >= 20) score += 1;
  if (profile.age === "10s" && tags.some((tag) => ["school", "coming_of_age", "friendship"].includes(tag))) score += 2;

  return score;
}

function tagSet(manga) {
  return new Set(manga.tags || []);
}

function popularityScore(manga) {
  const tags = tagSet(manga);
  let score = 0;
  if (manga.anime) score += 28;
  if (manga.status === "ongoing") score += 5;
  if ((manga.year || 0) >= 2020) score += 8;
  if ((manga.year || 0) >= 2023) score += 6;
  for (const tag of ["bestseller", "global", "viral", "award", "legendary", "classic", "critic", "shonen_classic"]) {
    if (tags.has(tag)) score += 12;
  }
  for (const tag of ["battle", "romance", "mystery", "sports", "fantasy", "human_drama"]) {
    if (tags.has(tag)) score += 2;
  }
  if (manga.volumes && manga.volumes >= 5) score += Math.min(10, Math.floor(manga.volumes / 10));
  return score;
}

function readabilityScore(manga) {
  const tags = tagSet(manga);
  let score = 0;
  const volumes = manga.volumes || 999;
  if (volumes <= 3) score += 26;
  else if (volumes <= 10) score += 22;
  else if (volumes <= 20) score += 14;
  else if (volumes <= 35) score += 6;
  else score -= 8;
  if (manga.status === "completed") score += 10;
  for (const tag of ["light_comedy", "healing", "slice_of_life", "episodic", "fast_paced", "wholesome", "warm", "comfort"]) {
    if (tags.has(tag)) score += 6;
  }
  for (const tag of ["long_arc", "long_running", "mystery_box", "brutal", "dark", "psychological"]) {
    if (tags.has(tag)) score -= 4;
  }
  return score;
}

function compareBySortMode(a, b, sortMode) {
  if (sortMode === "profile") return b.score - a.score || a.originalIndex - b.originalIndex;
  if (sortMode === "popular") return popularityScore(b.manga) - popularityScore(a.manga) || (b.manga.year || 0) - (a.manga.year || 0) || a.originalIndex - b.originalIndex;
  if (sortMode === "new") return (b.manga.year || 0) - (a.manga.year || 0) || a.originalIndex - b.originalIndex;
  if (sortMode === "completed") {
    const completedDiff = (b.manga.status === "completed" ? 1 : 0) - (a.manga.status === "completed" ? 1 : 0);
    return completedDiff || (b.manga.year || 0) - (a.manga.year || 0) || a.originalIndex - b.originalIndex;
  }
  if (sortMode === "short") {
    const aVolumes = a.manga.volumes && a.manga.volumes > 0 ? a.manga.volumes : 9999;
    const bVolumes = b.manga.volumes && b.manga.volumes > 0 ? b.manga.volumes : 9999;
    return aVolumes - bVolumes || (b.manga.year || 0) - (a.manga.year || 0) || a.originalIndex - b.originalIndex;
  }
  if (sortMode === "readable") return readabilityScore(b.manga) - readabilityScore(a.manga) || a.originalIndex - b.originalIndex;
  return a.originalIndex - b.originalIndex;
}

function MangaCard({ manga, index, pageType, matchScore }) {
  const cover = getMangaCoverForItem(manga);
  const title = manga.title_ja || manga.title_en || manga.id;
  const description = manga.desc_ja || manga.desc_en || "マンガマッチ診断のデータベースに登録されている漫画です。";
  const tags = (manga.tags || []).slice(0, 2).map((tag) => tagLabels[tag]).filter(Boolean);

  return (
    <article className="group relative min-h-[244px] overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)] transition-colors hover:border-[rgba(166,61,64,0.35)]">
      <a href={`/manga/${manga.id}`} className="absolute inset-0 z-0" aria-label={`${title}の詳細を見る`} />
      <WatchLaterButton item={manga} sourceContext="漫画一覧" compact iconOnly className="pointer-events-auto absolute right-3 top-3 z-20" />
      <div className="pointer-events-none relative z-10 flex gap-4 pr-10">
        <div className="relative shrink-0">
          <div className="absolute -left-2 -top-2 z-10 rounded-[8px] bg-[var(--accent)] px-2 py-1 text-xs font-semibold text-white">
            {String(index + 1).padStart(2, "0")}
          </div>
          <MangaCover
            title={title}
            mangaId={manga.id}
            author={manga.author}
            coverImageUrl={cover?.coverImageUrl}
            coverProductUrl={cover?.coverProductUrl}
            coverImageSource={cover?.coverImageSource}
            verified={cover?.coverImageVerified}
            size="medium"
            pageType={pageType}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="line-clamp-2 text-lg font-semibold leading-snug transition-colors group-hover:text-[var(--accent)]" style={{ fontFamily: browseSerif }}>
              {title}
            </h2>
          </div>
          <p className="mt-1 line-clamp-1 text-[11px] font-medium text-[var(--text-secondary)]">
            {manga.author} / {statusLabel[manga.status] || manga.status || "不明"}
            {manga.volumes ? ` / ${manga.volumes}巻` : ""}
          </p>
          {matchScore > 0 && (
            <p className="mt-2 text-[11px] font-semibold text-[var(--accent)]">プロフィール相性 +{matchScore}</p>
          )}
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {tags.map((tag) => (
                <span key={tag} className="ui-tag">{tag}</span>
              ))}
            </div>
          )}
          <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">{description}</p>
        </div>
      </div>
    </article>
  );
}

export default function ProfileAwareMangaGrid({ items, startIndex, pageType, sortMode = "default" }) {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(BROWSE_PROFILE_STORAGE_KEY);
      const parsed = stored ? normalizeBrowseProfile(JSON.parse(stored)) : null;
      setProfile(parsed);
    } catch {
      setProfile(null);
    }
  }, []);

  const sortedItems = useMemo(() => {
    const mapped = items.map((manga, index) => ({
      manga,
      originalIndex: index,
      score: sortMode === "profile" && profile ? scoreManga(manga, profile) : 0,
    }));
    return [...mapped].sort((a, b) => compareBySortMode(a, b, sortMode));
  }, [items, profile, sortMode]);

  return (
    <div>
      {sortMode === "profile" && profile && (
        <div className="mt-5 rounded-xl border border-[#efc8c2] bg-[#fff6f4] px-4 py-3 text-sm font-bold text-[#c0392b]">
          好みプロフィールを漫画一覧だけに適用中です。診断結果には影響しません。
        </div>
      )}
      {sortMode === "profile" && !profile && (
        <div className="mt-5 rounded-xl border border-black/10 bg-white px-4 py-3 text-sm font-bold text-black/62">
          あなた向け順を使うには、好みプロフィールを設定してください。
        </div>
      )}
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {sortedItems.map(({ manga, originalIndex, score }, displayIndex) => (
          <MangaCard key={`${manga.id}-${originalIndex}`} manga={manga} index={startIndex + displayIndex} pageType={pageType} matchScore={sortMode === "profile" ? score : 0} />
        ))}
      </div>
    </div>
  );
}
