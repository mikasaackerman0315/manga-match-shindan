import type {
  FeatureReviewMetadata,
  MangaFeatureEvidence,
  MangaFeatureKey,
  MangaFeatureProfile,
} from "./types";

export const FEATURE_EVIDENCE_URLS: Record<string, string> = {
  B1: "https://magazine.younganimal.com/title/?id=32",
  B2: "https://digital.darkhorse.com/series/826/berserk",
  B3: "https://www.penguinrandomhouse.com/books/606571/berserk-deluxe-volume-1-by-kentaro-miura/9781506711980/",
  B4: "https://www.publishersweekly.com/9781593070205",
  B5: "https://rwszupzmsadbjqghhiwjxwntmpecjm.thestorygraph.com/books/bb108e47-d9aa-469f-9e88-98edca9e45d8/content_warnings",
  B6: "https://beta.oig.ca.gov/wp-content/uploads/2024/11/Centralized-List-of-Disapproved-Publications-11.7.2024.pdf",
  U2: "https://www.viz.com/uzumaki",
  U3: "https://dw9to29mmj727.cloudfront.net/promo/2020-summer-reading/uzumaki-reading-group-guide.pdf",
  U4: "https://www.publishersweekly.com/9781569317143",
  U5: "https://app.thestorygraph.com/book_reviews/0cc22ec8-7368-4b6b-a5f5-dd2fed29dcc9/content_warning/26",
  U6: "https://www.viz.com/ratings",
  J1: "https://www.shonenjump.com/j/rensai/jujutsu.html",
  J2: "https://www.shonenjump.com/j/rensai/list/jujutsu.html",
  J3: "https://www.viz.com/jujutsu-kaisen",
  J4: "https://www.libraryjournal.com/review/jujutsu-kaisen-vol-1",
  J5: "https://www.graphiclibrary.org/reviews/jujutsu-kaisen-vol-1-by-gege-akutami",
  J6: "https://app.thestorygraph.com/books/c763ced9-99b3-4b10-b83e-29675fa4d2b6/content_warnings",
  Y1: "https://www.kadokawa.co.jp/topics/1873",
  Y3: "https://yenpress.com/titles/9780316217941-yotsuba-vol-1",
  Y4: "https://www.publishersweekly.com/9781413903188",
  Y5: "https://www.slj.com/story/Slice-of-Life-Stories-gentle-manga-About-Daily-living-mondo-manga",
  Y6: "https://www.tofugu.com/reviews/yotsubato/",
};

const review = (
  mangaId: string,
  feature: MangaFeatureKey,
  value: number | null,
  confidence: number,
  reviewStatus: FeatureReviewMetadata["reviewStatus"],
  evidenceIds: string[],
): FeatureReviewMetadata => ({
  mangaId,
  feature,
  value,
  confidence,
  reviewStatus,
  evidenceIds,
  reviewedAt: "2026-07-12",
});

export const CALIBRATION_FEATURE_REVIEWS: FeatureReviewMetadata[] = [
  review("berserk", "violence", 1, 0.96, "approved", ["B2", "B3", "B4", "B5"]),
  review("berserk", "gore", 0.95, 0.92, "approved", ["B2", "B4", "B5"]),
  review("berserk", "sexualContent", 0.75, 0.86, "approved_provisionally", ["B2", "B3", "B5", "B6"]),
  review("berserk", "disturbingContent", 1, 0.94, "approved", ["B2", "B3", "B4", "B5"]),
  review("berserk", "psychologicalStress", 0.95, 0.9, "approved", ["B1", "B2", "B4", "B5"]),
  review("berserk", "characterDeath", 0.9, 0.9, "approved", ["B1", "B4", "B5"]),

  review("uzumaki", "violence", 0.65, 0.9, "approved", ["U3", "U4", "U5"]),
  review("uzumaki", "gore", 0.85, 0.92, "approved", ["U3", "U4", "U5"]),
  review("uzumaki", "sexualContent", 0.05, 0.72, "hold", ["U3", "U6"]),
  review("uzumaki", "disturbingContent", 1, 0.96, "approved", ["U2", "U3", "U4", "U5"]),
  review("uzumaki", "psychologicalStress", 0.9, 0.92, "approved", ["U2", "U3", "U4", "U5"]),
  review("uzumaki", "characterDeath", 0.85, 0.9, "approved", ["U3", "U4", "U5"]),

  review("jjk", "violence", 0.9, 0.94, "approved", ["J1", "J2", "J3", "J5", "J6"]),
  review("jjk", "gore", 0.75, 0.84, "approved_provisionally", ["J5", "J6"]),
  review("jjk", "sexualContent", 0.05, 0.55, "hold", ["J6"]),
  review("jjk", "disturbingContent", 0.8, 0.84, "approved_provisionally", ["J1", "J3", "J5", "J6"]),
  review("jjk", "psychologicalStress", 0.8, 0.82, "approved_provisionally", ["J1", "J2", "J4", "J6"]),
  review("jjk", "characterDeath", 0.9, 0.92, "approved", ["J1", "J2", "J4", "J6"]),

  review("yotsuba", "violence", 0.05, 0.84, "approved_provisionally", ["Y3", "Y4", "Y5"]),
  review("yotsuba", "gore", 0, 0.9, "approved", ["Y3", "Y4", "Y5"]),
  review("yotsuba", "sexualContent", 0, 0.88, "approved", ["Y3", "Y4", "Y5"]),
  review("yotsuba", "disturbingContent", 0, 0.84, "approved", ["Y3", "Y4", "Y5"]),
  review("yotsuba", "psychologicalStress", 0.05, 0.82, "approved_provisionally", ["Y3", "Y4", "Y5"]),
  review("yotsuba", "characterDeath", 0, 0.8, "approved_provisionally", ["Y3", "Y4", "Y5"]),
  review("yotsuba", "darkness", 0.05, 0.88, "approved_provisionally", ["Y3", "Y4", "Y5"]),
  review("yotsuba", "horror", 0, 0.85, "approved", ["Y3", "Y4", "Y5"]),
  review("yotsuba", "action", 0.05, 0.78, "hold", ["Y3", "Y4", "Y5"]),
  review("yotsuba", "comedy", 0.9, 0.94, "approved", ["Y1", "Y3", "Y4", "Y5", "Y6"]),
  review("yotsuba", "sliceOfLife", 1, 0.98, "approved", ["Y1", "Y3", "Y4", "Y5", "Y6"]),
  review("yotsuba", "beginnerFriendly", 0.95, 0.94, "approved", ["Y3", "Y4", "Y5", "Y6"]),
];

export const FEATURE_REVIEWS_BY_MANGA = new Map<string, FeatureReviewMetadata[]>(
  [...new Set(CALIBRATION_FEATURE_REVIEWS.map((item) => item.mangaId))].map((mangaId) => [
    mangaId,
    CALIBRATION_FEATURE_REVIEWS.filter((item) => item.mangaId === mangaId),
  ]),
);

function isApplicableReview(reviewItem: FeatureReviewMetadata): boolean {
  return reviewItem.reviewStatus === "approved"
    || reviewItem.reviewStatus === "approved_provisionally";
}

export function mergeFeatureReviewMetadata(
  profile: MangaFeatureProfile,
  reviews = FEATURE_REVIEWS_BY_MANGA.get(profile.mangaId) || [],
): MangaFeatureProfile {
  if (reviews.length === 0) return profile;

  const features = { ...profile.features };
  let appliedCount = 0;
  reviews.forEach((reviewItem) => {
    if (!isApplicableReview(reviewItem) || reviewItem.value === null) return;
    const evidence: MangaFeatureEvidence = {
      key: reviewItem.feature,
      value: reviewItem.value,
      confidence: reviewItem.confidence,
      evidence: reviewItem.evidenceIds.map((id) => `calibration:${id}`),
      sourceUrls: reviewItem.evidenceIds
        .map((id) => FEATURE_EVIDENCE_URLS[id])
        .filter((url): url is string => Boolean(url)),
    };
    features[reviewItem.feature] = evidence;
    appliedCount += 1;
  });

  if (appliedCount === 0) return profile;
  return {
    ...profile,
    features,
    featureVersion: `${profile.featureVersion}+calibration-approval-1`,
  };
}

export function applyFeatureReviewMetadata(
  profiles: MangaFeatureProfile[],
): MangaFeatureProfile[] {
  return profiles.map((profile) => mergeFeatureReviewMetadata(profile));
}
