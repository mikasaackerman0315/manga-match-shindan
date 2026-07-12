import { NextResponse } from "next/server";
import { attachMatchingV2AndFilter } from "@/domain/matching/recommendationAdapter";
import {
  filterExcludedPayload,
  sanitizeExcludedMangaIds,
} from "@/domain/matching/recommendationExclusions";
import { sanitizeRecommendationsForRestore } from "@/domain/matching/restoreRecommendations";

function sanitizeAnswers(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key, answer]) => (
        typeof key === "string"
        && key.length <= 80
        && Array.isArray(answer)
        && answer.length <= 20
        && answer.every((item) => typeof item === "string" && item.length <= 120)
      ))
      .slice(0, 30),
  );
}

export async function POST(request) {
  try {
    const body = await request.json();
    const excludedMangaIds = sanitizeExcludedMangaIds(body?.excludedMangaIds);
    const recommendations = sanitizeRecommendationsForRestore(body?.recommendations, excludedMangaIds);
    const answers = sanitizeAnswers(body?.answers);
    const diagnosisType = body?.diagnosisType === "simple" ? "simple" : "detailed";
    const freeText = typeof body?.freeText === "string" ? body.freeText.slice(0, 2000) : "";

    const restored = attachMatchingV2AndFilter({ recommendations }, {
      answers,
      diagnosisType,
      freeText,
      logComparisons: false,
    });

    return NextResponse.json(filterExcludedPayload(restored, excludedMangaIds));
  } catch (error) {
    console.error("Saved diagnosis restore failed:", error);
    return NextResponse.json({ error: "Saved diagnosis could not be restored." }, { status: 400 });
  }
}
