"use client";

import { useEffect, useMemo, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import { trackEvent } from "../analytics";

const adultSans = "'Noto Sans JP', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const adultSerif = "'Noto Serif JP', 'Cormorant Garamond', serif";
const VERIFY_KEY = "manga_match_adult_verified";

const rankingCards = [
  {
    key: "story",
    rank: "01",
    title: "ストーリー重視",
    lead: "関係性や展開をしっかり読みたい人向け。",
    tags: ["物語重視", "読後感", "じっくり"],
  },
  {
    key: "romance",
    rank: "02",
    title: "恋愛重視",
    lead: "甘さ、距離感、関係の変化を楽しみたい人へ。",
    tags: ["恋愛", "関係性", "余韻"],
  },
  {
    key: "popular",
    rank: "03",
    title: "刺激強め",
    lead: "濃い読み味やテンポの強い作品を探したい時に。",
    tags: ["濃厚", "短時間", "勢い"],
  },
  {
    key: "fetish",
    rank: "04",
    title: "フェチ・こだわり",
    lead: "好みの雰囲気やシチュエーションから選ぶ入口。",
    tags: ["こだわり", "雰囲気", "タグ検索"],
  },
  {
    key: "short",
    rank: "05",
    title: "短編・読み切り",
    lead: "短い時間で読みやすい作品を探したい人向け。",
    tags: ["短編", "読み切り", "手軽"],
  },
  {
    key: "color",
    rank: "06",
    title: "フルカラー",
    lead: "スマホで見やすいカラー作品を中心に探す入口。",
    tags: ["カラー", "スマホ", "縦読み"],
  },
];

const categoryGroups = [
  {
    title: "読み味から探す",
    items: ["甘め", "濃厚", "コメディ", "シリアス", "癒し", "ドキドキ"],
  },
  {
    title: "関係性から探す",
    items: ["恋人", "夫婦", "社会人", "年上", "年下", "再会"],
  },
  {
    title: "形式から探す",
    items: ["短編", "長編", "完結済み", "新着", "フルカラー", "人気順"],
  },
  {
    title: "こだわりから探す",
    items: ["ストーリー重視", "絵柄重視", "ライトに読める", "重め", "フェチ", "ランキング"],
  },
];

const roadmapItems = [
  {
    title: "通常診断には影響しない",
    text: "このページの閲覧やカテゴリ選択は、通常の漫画診断や好みプロフィールには反映しません。",
  },
  {
    title: "成人向けだけ別管理",
    text: "作品データ、ランキング、外部ストア導線は通常DBと分けて管理できる構成にします。",
  },
  {
    title: "公式データ連携を前提",
    text: "将来的にFANZA/DMMなど公式のアフィリエイト/商品情報を使える形にしておきます。",
  },
];

function AdultGate({ onAccept }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#0a0a0a]/58 px-5 backdrop-blur-sm">
      <div className="w-full max-w-[560px] rounded-[14px] border border-white/50 bg-[#fffdf9] p-7 shadow-[0_28px_90px_rgba(0,0,0,0.28)]">
        <div className="mb-4 inline-flex rounded-full border border-[#c0392b]/25 bg-[#fff4f1] px-4 py-1 text-xs font-extrabold text-[#c0392b]">
          年齢確認
        </div>
        <h1 className="mb-4 text-3xl font-black leading-tight" style={{ fontFamily: adultSerif }}>
          この先は18歳以上向けのページです
        </h1>
        <p className="mb-6 text-sm font-medium leading-7 text-black/70">
          成人向け漫画のカテゴリやランキングを扱います。18歳未満の方、または成人向けコンテンツを望まない方は閲覧しないでください。
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onAccept}
            className="rounded-[8px] bg-[#c0392b] px-5 py-3 text-sm font-bold text-white shadow-[0_12px_24px_rgba(192,57,43,0.2)] transition-colors hover:bg-[#a82f24]"
          >
            18歳以上です
          </button>
          <a
            href="/"
            className="rounded-[8px] border border-black/20 bg-white px-5 py-3 text-center text-sm font-bold transition-colors hover:border-[#c0392b]/40 hover:text-[#c0392b]"
          >
            トップへ戻る
          </a>
        </div>
      </div>
    </div>
  );
}

function AdultIllustration() {
  return (
    <div className="relative hidden h-[320px] overflow-hidden rounded-[20px] border border-[#c0392b]/15 bg-[#fff8f5] lg:block">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_2px_2px,rgba(192,57,43,0.16)_1px,transparent_0)] bg-[length:20px_20px] opacity-70" />
      <div className="absolute left-[18%] top-[24%] h-44 w-32 rotate-[-8deg] rounded-[12px] border border-[#c0392b]/30 bg-white shadow-[0_20px_44px_rgba(192,57,43,0.14)]">
        <div className="m-4 h-16 rounded-[8px] bg-[#f4ddd6]" />
        <div className="mx-4 mt-5 h-2 rounded-full bg-[#c0392b]/28" />
        <div className="mx-4 mt-3 h-2 w-2/3 rounded-full bg-[#c0392b]/18" />
        <div className="absolute bottom-4 left-4 text-3xl font-black text-[#c0392b]/70">18</div>
      </div>
      <div className="absolute right-[18%] top-[16%] h-48 w-36 rotate-[7deg] rounded-[12px] border border-black/10 bg-[#0a0a0a] shadow-[0_24px_54px_rgba(0,0,0,0.24)]">
        <div className="m-4 h-20 rounded-[8px] bg-white/12" />
        <div className="mx-4 mt-5 h-2 rounded-full bg-white/30" />
        <div className="mx-4 mt-3 h-2 w-3/4 rounded-full bg-white/20" />
        <div className="absolute bottom-4 left-4 text-3xl font-black text-white/80">＋</div>
      </div>
      <div className="absolute bottom-8 left-[42%] rounded-full border border-[#c0392b]/25 bg-white/90 px-5 py-3 text-sm font-black text-[#c0392b] shadow-[0_16px_34px_rgba(192,57,43,0.12)]">
        別館として管理
      </div>
    </div>
  );
}

function RankingCard({ item, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item.key)}
      className={`rounded-[12px] border bg-white/85 p-5 text-left shadow-[0_12px_32px_rgba(10,10,10,0.06)] transition-colors ${
        selected ? "border-[#c0392b]/55 bg-[#fff8f5]" : "border-black/10 hover:border-[#c0392b]/30"
      }`}
    >
      <div className="mb-4 flex items-center justify-between">
        <span className="font-mono text-sm font-black text-[#c0392b]">{item.rank}</span>
        <span className="rounded-full border border-[#c0392b]/20 bg-[#fff4f1] px-3 py-1 text-[11px] font-bold text-[#c0392b]">18+</span>
      </div>
      <h3 className="mb-3 text-xl font-black">{item.title}</h3>
      <p className="mb-4 text-sm font-medium leading-7 text-black/65">{item.lead}</p>
      <div className="flex flex-wrap gap-2">
        {item.tags.map((tag) => (
          <span key={tag} className="rounded-full border border-black/10 bg-[#f8f5ef] px-3 py-1 text-[11px] font-bold text-black/65">
            #{tag}
          </span>
        ))}
      </div>
    </button>
  );
}

function AdultProductCard({ item }) {
  return (
    <article className="grid gap-4 rounded-[12px] border border-black/10 bg-white/85 p-4 shadow-[0_12px_28px_rgba(10,10,10,0.05)] sm:grid-cols-[108px_1fr]">
      <div className="aspect-[3/4.2] overflow-hidden rounded-[8px] border border-black/10 bg-[#eee7dd]">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={`${item.title} 表紙`} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="grid h-full place-items-center px-3 text-center text-xs font-bold text-black/45">画像なし</div>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="mb-2 line-clamp-2 text-base font-black leading-6">{item.title}</h3>
        {item.author ? <p className="mb-2 text-xs font-bold text-black/55">{item.author}</p> : null}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {item.genres.slice(0, 4).map((genre) => (
            <span key={genre} className="rounded-full border border-black/10 bg-[#f8f5ef] px-2 py-1 text-[10px] font-bold text-black/55">
              {genre}
            </span>
          ))}
        </div>
        <a
          href={item.productUrl}
          target="_blank"
          rel="nofollow sponsored noopener noreferrer"
          onClick={() => trackEvent("adult_affiliate_click_fanza", { title: item.title, page_type: "adult", link_type: "product" })}
          className="inline-flex rounded-[7px] bg-[#c0392b] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#a82f24]"
        >
          FANZAで見る →
        </a>
      </div>
    </article>
  );
}

function AdultCatalogPanel({ status, items, category, onRefresh }) {
  const isMissingApi = status?.configured === false;
  const isLoading = status?.loading;
  const hasItems = items.length > 0;

  return (
    <section className="py-8">
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 text-sm font-black text-[#c0392b]">03</div>
          <h2 className="text-3xl font-black">FANZA/DMM連携プレビュー</h2>
          <p className="mt-3 text-sm font-medium leading-7 text-black/60">
            APIキーを入れると、この枠に公式API由来の商品が表示されます。現在のカテゴリ: {category}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-[8px] border border-black/15 bg-white/80 px-5 py-2.5 text-sm font-bold transition-colors hover:border-[#c0392b]/35 hover:text-[#c0392b]"
        >
          再取得
        </button>
      </div>

      {isLoading ? (
        <div className="rounded-[12px] border border-black/10 bg-white/75 p-6 text-sm font-bold text-black/60">FANZA/DMM APIを確認中です…</div>
      ) : null}

      {!isLoading && isMissingApi ? (
        <div className="rounded-[12px] border border-[#c0392b]/20 bg-[#fff8f5] p-6">
          <h3 className="mb-2 text-lg font-black">APIキー待ちです</h3>
          <p className="text-sm font-medium leading-7 text-black/65">
            `DMM_API_ID` と `DMM_AFFILIATE_ID`、または `FANZA_API_ID` と `FANZA_AFFILIATE_ID` を環境変数に入れると、この枠が自動で商品一覧に切り替わります。
          </p>
        </div>
      ) : null}

      {!isLoading && status?.ok === false ? (
        <div className="rounded-[12px] border border-[#c0392b]/20 bg-[#fff8f5] p-6">
          <h3 className="mb-2 text-lg font-black">API接続を確認してください</h3>
          <p className="text-sm font-medium leading-7 text-black/65">{status.error || "FANZA/DMM APIから商品を取得できませんでした。"}</p>
        </div>
      ) : null}

      {!isLoading && !isMissingApi && !hasItems && status?.ok !== false ? (
        <div className="rounded-[12px] border border-black/10 bg-white/75 p-6 text-sm font-bold text-black/60">
          商品が見つかりませんでした。`FANZA_SERVICE` / `FANZA_FLOOR` の値を確認してください。
        </div>
      ) : null}

      {hasItems ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <AdultProductCard key={item.id} item={item} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

export default function AdultClient() {
  const [verified, setVerified] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("popular");
  const [catalogItems, setCatalogItems] = useState([]);
  const [catalogStatus, setCatalogStatus] = useState({ loading: false });

  useEffect(() => {
    setVerified(window.sessionStorage.getItem(VERIFY_KEY) === "true");
  }, []);

  const categoryCount = useMemo(() => categoryGroups.reduce((total, group) => total + group.items.length, 0), []);

  function acceptAgeGate() {
    window.sessionStorage.setItem(VERIFY_KEY, "true");
    setVerified(true);
    trackEvent("adult_age_gate_accept", { page_type: "adult" });
  }

  async function fetchAdultCatalog(category = selectedCategory) {
    setCatalogStatus({ loading: true });
    try {
      const response = await fetch(`/api/adult/catalog?category=${encodeURIComponent(category)}&hits=12`, { cache: "no-store" });
      const payload = await response.json();
      setCatalogItems(Array.isArray(payload.items) ? payload.items : []);
      setCatalogStatus({ ...payload, loading: false });
    } catch (error) {
      setCatalogItems([]);
      setCatalogStatus({ ok: false, loading: false, error: error instanceof Error ? error.message : "unknown_error" });
    }
  }

  useEffect(() => {
    if (verified) {
      fetchAdultCatalog(selectedCategory);
    }
  }, [verified, selectedCategory]);

  function selectCategory(category) {
    setSelectedCategory(category);
    trackEvent("adult_category_select", { category, page_type: "adult" });
  }

  return (
    <div className="min-h-screen bg-[#f5f3ee] text-[#0a0a0a]" style={{ fontFamily: adultSans }}>
      <SiteHeader active="adult" />
      {!verified ? <AdultGate onAccept={acceptAgeGate} /> : null}

      <main className="mx-auto max-w-[1920px] px-6 pb-16 pt-12 md:px-8 xl:px-10">
        <section className="grid gap-10 border-b border-black/10 pb-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <div className="mb-4 text-sm font-black tracking-[0.18em] text-[#c0392b]">ADULT AREA</div>
            <h1 className="mb-5 max-w-[760px] text-5xl font-black leading-tight md:text-6xl" style={{ fontFamily: adultSerif }}>
              18歳以上向け漫画を、<span className="text-[#c0392b]">別ページ</span>で探す
            </h1>
            <p className="mb-7 max-w-[720px] text-base font-medium leading-8 text-black/70">
              このページは成人向け作品だけを扱う別館です。通常のマンガマッチ診断、漫画一覧、好みプロフィール、全年齢向けランキングには影響しません。
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#adult-ranking" className="rounded-[8px] bg-[#c0392b] px-7 py-3 text-sm font-bold text-white shadow-[0_12px_26px_rgba(192,57,43,0.18)]">
                ランキングを見る →
              </a>
              <a href="#adult-categories" className="rounded-[8px] border border-black/20 bg-white/70 px-7 py-3 text-sm font-bold">
                カテゴリから探す →
              </a>
            </div>
          </div>
          <AdultIllustration />
        </section>

        <section className="grid gap-5 py-8 md:grid-cols-3">
          {roadmapItems.map((item) => (
            <div key={item.title} className="rounded-[12px] border border-black/10 bg-white/70 p-5">
              <h2 className="mb-3 text-lg font-black">{item.title}</h2>
              <p className="text-sm font-medium leading-7 text-black/65">{item.text}</p>
            </div>
          ))}
        </section>

        <section id="adult-ranking" className="py-7">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <div className="mb-2 text-sm font-black text-[#c0392b]">01</div>
              <h2 className="text-3xl font-black">成人向けカテゴリランキング</h2>
            </div>
            <p className="hidden text-sm font-bold text-black/50 md:block">まずは作品名ではなく、読み味から入口を作ります。</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rankingCards.map((item) => (
              <RankingCard key={item.title} item={item} selected={selectedCategory === item.key} onSelect={selectCategory} />
            ))}
          </div>
        </section>

        <section id="adult-categories" className="py-8">
          <div className="mb-5">
            <div className="mb-2 text-sm font-black text-[#c0392b]">02</div>
            <h2 className="text-3xl font-black">カテゴリ分類</h2>
            <p className="mt-3 text-sm font-medium leading-7 text-black/60">
              現在は{categoryCount}個の入口を用意しています。露骨な語句を通常サイトに出さず、成人向けページ内だけで整理します。
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {categoryGroups.map((group) => (
              <article key={group.title} className="rounded-[12px] border border-black/10 bg-white/75 p-5">
                <h3 className="mb-4 text-lg font-black">{group.title}</h3>
                <div className="flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span key={item} className="rounded-full border border-[#c0392b]/20 bg-[#fff8f5] px-3 py-1.5 text-xs font-bold text-[#9f2f25]">
                      {item}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <AdultCatalogPanel status={catalogStatus} items={catalogItems} category={selectedCategory} onRefresh={() => fetchAdultCatalog(selectedCategory)} />

        <section className="mt-8 rounded-[14px] border border-[#c0392b]/20 bg-[#fff8f5] p-6 md:flex md:items-center md:justify-between md:gap-8">
          <div>
            <h2 className="mb-2 text-2xl font-black">通常の漫画診断に戻る</h2>
            <p className="text-sm font-medium leading-7 text-black/65">
              全年齢向けのおすすめ漫画を探したい場合は、通常のマンガマッチ診断をご利用ください。
            </p>
          </div>
          <a href="/?start=1" className="mt-5 inline-flex rounded-[8px] bg-[#0a0a0a] px-7 py-3 text-sm font-bold text-white md:mt-0">
            診断を始める →
          </a>
        </section>
      </main>
    </div>
  );
}
