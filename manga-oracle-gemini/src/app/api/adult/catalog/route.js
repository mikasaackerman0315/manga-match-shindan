import { NextResponse } from "next/server";
import { fetchFanzaItems, getFanzaConfig } from "@/lib/fanzaApi";

const SORT_MAP = {
  popular: "rank",
  newest: "date",
  review: "review",
};

const CATEGORY_KEYWORD_MAP = {
  story: "ストーリー",
  romance: "恋愛",
  fetish: "フェチ",
  color: "フルカラー",
  short: "短編",
  new: "",
  popular: "",
};

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "popular";
  const keyword = searchParams.get("keyword") || CATEGORY_KEYWORD_MAP[category] || "";
  const sort = SORT_MAP[searchParams.get("sort")] || SORT_MAP[category] || "rank";
  const hits = searchParams.get("hits") || "24";
  const offset = searchParams.get("offset") || "1";

  try {
    const result = await fetchFanzaItems({ keyword, sort, hits, offset });

    return NextResponse.json({
      ok: true,
      source: "fanza",
      config: {
        configured: result.configured,
        site: getFanzaConfig().site,
        service: getFanzaConfig().service,
        floor: getFanzaConfig().floor,
      },
      ...result,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        source: "fanza",
        config: {
          configured: getFanzaConfig().configured,
          site: getFanzaConfig().site,
          service: getFanzaConfig().service,
          floor: getFanzaConfig().floor,
        },
        totalCount: 0,
        items: [],
        error: error instanceof Error ? error.message : "unknown_error",
      },
      { status: 200 },
    );
  }
}
