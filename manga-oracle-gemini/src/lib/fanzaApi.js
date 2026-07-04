const DEFAULT_ENDPOINT = "https://api.dmm.com/affiliate/v3/ItemList";

const CATEGORY_KEYWORDS = {
  story: ["ストーリー", "ドラマ", "恋愛", "長編"],
  romance: ["恋愛", "純愛", "ラブ", "夫婦", "カップル"],
  color: ["フルカラー", "カラー"],
  short: ["短編", "読み切り", "単話"],
  new: ["新着", "新作"],
  popular: ["人気", "ランキング"],
};

function getEnv(name, fallback = "") {
  return process.env[name] || fallback;
}

export function getFanzaConfig() {
  const apiId = getEnv("FANZA_API_ID", getEnv("DMM_API_ID"));
  const affiliateId = getEnv("FANZA_AFFILIATE_ID", getEnv("DMM_AFFILIATE_ID"));

  return {
    apiId,
    affiliateId,
    endpoint: getEnv("FANZA_API_ENDPOINT", DEFAULT_ENDPOINT),
    site: getEnv("FANZA_SITE", "FANZA"),
    service: getEnv("FANZA_SERVICE", "ebook"),
    floor: getEnv("FANZA_FLOOR", "comic"),
    configured: Boolean(apiId && affiliateId),
  };
}

function toArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return [value];
}

function compactText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function firstImage(imageURL) {
  if (!imageURL) return "";
  return imageURL.large || imageURL.small || imageURL.list || "";
}

function getItemInfoNames(iteminfo = {}) {
  const genres = toArray(iteminfo.genre).map((item) => compactText(item.name)).filter(Boolean);
  const authors = toArray(iteminfo.author).map((item) => compactText(item.name)).filter(Boolean);
  const makers = toArray(iteminfo.maker).map((item) => compactText(item.name)).filter(Boolean);
  const labels = toArray(iteminfo.label).map((item) => compactText(item.name)).filter(Boolean);

  return { genres, authors, makers, labels };
}

function classifyItem(item) {
  const { genres, labels } = getItemInfoNames(item.iteminfo);
  const text = [item.title, item.category_name, item.floor_name, ...genres, ...labels].join(" ");
  const labelsOut = new Set();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((keyword) => text.includes(keyword))) {
      labelsOut.add(category);
    }
  }

  if (!labelsOut.size) {
    labelsOut.add("adult");
  }

  return Array.from(labelsOut);
}

export function normalizeFanzaItem(item) {
  const { genres, authors, makers, labels } = getItemInfoNames(item.iteminfo);
  const title = compactText(item.title);

  return {
    id: compactText(item.content_id || item.product_id || title),
    title,
    author: authors[0] || makers[0] || labels[0] || "",
    productUrl: item.affiliateURL || item.URL || "",
    imageUrl: firstImage(item.imageURL),
    categoryName: compactText(item.category_name || item.floor_name),
    releaseDate: compactText(item.date),
    reviewAverage: item.review?.average || null,
    reviewCount: item.review?.count || null,
    genres: genres.slice(0, 8),
    classification: classifyItem(item),
  };
}

export async function fetchFanzaItems({ keyword = "", sort = "rank", hits = 24, offset = 1 } = {}) {
  const config = getFanzaConfig();

  if (!config.configured) {
    return {
      configured: false,
      totalCount: 0,
      items: [],
      message: "FANZA/DMM APIキーが未設定です。",
    };
  }

  const url = new URL(config.endpoint);
  url.searchParams.set("api_id", config.apiId);
  url.searchParams.set("affiliate_id", config.affiliateId);
  url.searchParams.set("site", config.site);
  url.searchParams.set("service", config.service);
  url.searchParams.set("floor", config.floor);
  url.searchParams.set("hits", String(Math.min(Math.max(Number(hits) || 24, 1), 100)));
  url.searchParams.set("offset", String(Math.max(Number(offset) || 1, 1)));
  url.searchParams.set("sort", sort || "rank");
  url.searchParams.set("output", "json");

  if (keyword.trim()) {
    url.searchParams.set("keyword", keyword.trim());
  }

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "manga-match-shindan/1.0",
    },
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(`FANZA API request failed: ${response.status}`);
  }

  const payload = await response.json();
  const result = payload.result || {};
  const rawItems = Array.isArray(result.items) ? result.items : [];

  return {
    configured: true,
    totalCount: Number(result.total_count || rawItems.length || 0),
    resultCount: Number(result.result_count || rawItems.length || 0),
    firstPosition: Number(result.first_position || offset || 1),
    items: rawItems.map(normalizeFanzaItem).filter((item) => item.id && item.title && item.productUrl),
  };
}
