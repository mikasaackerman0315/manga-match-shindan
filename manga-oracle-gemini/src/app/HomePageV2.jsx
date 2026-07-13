"use client";

import { useEffect, useState } from "react";
import MangaCover from "./MangaCover";
import { trackEvent } from "./analytics";
import SiteHeader from "../components/SiteHeader";
import { ArrowRightIcon, CheckIcon, ClockIcon, DiagnosisIcon, SparklesIcon } from "../components/UiIcons";
import { PageContainer, PrimaryButton, SecondaryButton, SectionHeader, TextLink } from "../components/UiPrimitives";

const homeSans = "'Noto Sans JP', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const homeSerif = "'Noto Serif JP', 'Cormorant Garamond', serif";

const heroMangaSets = [
  [
    { id: "jjk", title: "呪術廻戦", author: "芥見下々", tilt: "-rotate-6", offset: "md:translate-y-2" },
    { id: "aot", title: "進撃の巨人", author: "諫山創", tilt: "rotate-4", offset: "md:-translate-y-3" },
    { id: "chainsaw", title: "チェンソーマン", author: "藤本タツキ", tilt: "-rotate-3", offset: "md:translate-y-8" },
    { id: "blue_lock", title: "ブルーロック", author: "金城宗幸/ノ村優介", tilt: "rotate-3", offset: "md:translate-y-0" },
    { id: "spy_family", title: "SPY×FAMILY", author: "遠藤達哉", tilt: "-rotate-2", offset: "md:-translate-y-1" },
    { id: "frieren", title: "葬送のフリーレン", author: "山田鐘人/アベツカサ", tilt: "rotate-6", offset: "md:translate-y-6" },
    { id: "tokyo_ghoul", title: "東京喰種", author: "石田スイ", tilt: "rotate-2", offset: "md:translate-y-4" },
    { id: "gachiakuta", title: "ガチアクタ", author: "裏那圭", tilt: "-rotate-4", offset: "md:-translate-y-1" },
  ],
  [
    { id: "dandadan", title: "ダンダダン", author: "龍幸伸", tilt: "rotate-4", offset: "md:translate-y-3" },
    { id: "sakamoto_days", title: "SAKAMOTO DAYS", author: "鈴木祐斗", tilt: "-rotate-5", offset: "md:-translate-y-2" },
    { id: "kaiju_no_8", title: "怪獣8号", author: "松本直也", tilt: "rotate-5", offset: "md:translate-y-8" },
    { id: "wind_breaker", title: "WIND BREAKER", author: "にいさとる", tilt: "-rotate-3", offset: "md:translate-y-0" },
    { id: "hxh", title: "HUNTER×HUNTER", author: "冨樫義博", tilt: "rotate-2", offset: "md:-translate-y-1" },
    { id: "naruto", title: "NARUTO -ナルト-", author: "岸本斉史", tilt: "-rotate-6", offset: "md:translate-y-6" },
    { id: "kingdom", title: "キングダム", author: "原泰久", tilt: "rotate-3", offset: "md:translate-y-4" },
    { id: "bleach", title: "BLEACH", author: "久保帯人", tilt: "-rotate-2", offset: "md:-translate-y-2" },
  ],
  [
    { id: "bleach", title: "BLEACH", author: "久保帯人", tilt: "-rotate-4", offset: "md:translate-y-2" },
    { id: "kingdom", title: "キングダム", author: "原泰久", tilt: "rotate-5", offset: "md:-translate-y-3" },
    { id: "haikyu", title: "ハイキュー!!", author: "古舘春一", tilt: "-rotate-2", offset: "md:translate-y-8" },
    { id: "demon_slayer", title: "鬼滅の刃", author: "吾峠呼世晴", tilt: "rotate-3", offset: "md:translate-y-0" },
    { id: "one_piece", title: "ONE PIECE", author: "尾田栄一郎", tilt: "-rotate-3", offset: "md:-translate-y-1" },
    { id: "the_apothecary_diaries", title: "薬屋のひとりごと", author: "日向夏/ねこクラゲ", tilt: "rotate-6", offset: "md:translate-y-6" },
    { id: "dandadan", title: "ダンダダン", author: "龍幸伸", tilt: "-rotate-5", offset: "md:translate-y-5" },
    { id: "wind_breaker", title: "WIND BREAKER", author: "にいさとる", tilt: "rotate-2", offset: "md:-translate-y-2" },
  ],
];

const heroCoverLayouts = [
  { className: "left-[22%] top-[14%] rotate-[-4deg] z-20 scale-[0.78]", size: "hero" },
  { className: "left-[42%] top-[7%] rotate-[3deg] z-30 scale-[0.8]", size: "hero" },
  { className: "left-[62%] top-[14%] rotate-[-3deg] z-20 scale-[0.78]", size: "hero" },
  { className: "left-[81%] top-[8%] rotate-[4deg] z-30 scale-[0.8]", size: "hero" },
];

const featureCards = [
  {
    icon: "aiSearch",
    iconSrc: "/icons/manga/red/ai-search.svg",
    title: "AI検索対応",
    text: "データベースだけでなく、必要に応じてAI検索も使って候補を広げます。",
  },
  {
    icon: "taste",
    iconSrc: "/icons/manga/red/taste.svg",
    title: "好み分析",
    text: "ジャンル・読み味・苦手要素から、あなたの好みに近い作品を探します。",
  },
  {
    icon: "matchScore",
    iconSrc: "/icons/manga/red/match-score.svg",
    title: "相性スコア",
    text: "作品ごとに、あなたに合いそうな理由をスコアや文章で表示します。",
  },
  {
    icon: "trialRead",
    iconSrc: "/icons/manga/red/trial-read.svg",
    title: "試し読みリンク",
    text: "気になった作品をすぐに試し読み・購入ページへ移動できます。",
  },
];

const exploreCards = [
  { href: "/completed-manga", title: "完結済みから探す", text: "最後まで一気に楽しみたい人へ", icon: "book", iconSrc: "/icons/manga/red/completed.svg" },
  { href: "/short-manga", title: "短く読める漫画", text: "短時間でサクッと読みたい人へ", icon: "clock", iconSrc: "/icons/manga/red/short-read.svg" },
  { href: "/fantasy-manga", title: "ダークファンタジー", text: "重厚な世界観が好きな人へ", icon: "cat", iconSrc: "/icons/manga/red/dark-fantasy.svg" },
  { href: "/romance-manga", title: "恋愛・ラブコメ", text: "胸キュンや甘い関係性が好きな人へ", icon: "heart_filled", iconSrc: "/icons/manga/red/romance.svg" },
  { href: "/battle-manga", title: "バトル・アクション", text: "熱い戦いや能力バトルが好きな人へ", icon: "swords", iconSrc: "/icons/manga/red/battle.svg" },
  { href: "/trending-manga", title: "アニメ化作品", text: "アニメから入りたい人へ", icon: "tv", iconSrc: "/icons/manga/red/anime.svg" },
];

const themeCards = [
  { href: "/battle-manga", title: "呪術廻戦好きにおすすめ", tone: "from-[#2b1010] to-[#8b1e1e]", iconSrc: "/icons/manga/white/curse.svg" },
  { href: "/horror-manga", title: "進撃の巨人好きにおすすめ", tone: "from-[#241c16] to-[#6c3b2a]", iconSrc: "/icons/manga/white/titan.svg" },
  { href: "/fantasy-manga", title: "ダークファンタジー", tone: "from-[#101828] to-[#334155]", iconSrc: "/icons/manga/white/dark-theme.svg" },
  { href: "/emotional-manga", title: "泣ける漫画", tone: "from-[#6b4f2a] to-[#c58c43]", iconSrc: "/icons/manga/white/crying.svg" },
  { href: "/short-manga", title: "短く読める漫画", tone: "from-[#2f3a2f] to-[#6b7f52]", iconSrc: "/icons/manga/white/short-theme.svg" },
  { href: "/trending-manga", title: "アニメ化された漫画", tone: "from-[#17324d] to-[#4f7fa8]", iconSrc: "/icons/manga/white/anime-theme.svg" },
  { href: "/adult", title: "18歳以上向け", tone: "from-[#1f1b1b] to-[#7f1d1d]", iconSrc: "/icons/manga/white/adult.svg" },
];

function HomeBadge({ iconSrc, children, size = "feature", inverted = false }) {
  const sizeClass = size === "lg" ? "h-16 w-16" : size === "explore" ? "h-12 w-12" : "h-14 w-14";
  const imageClass = size === "lg" ? "h-11 w-11" : size === "explore" ? "h-8 w-8" : "h-9 w-9";
  return (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full border`}
      style={{
        borderColor: "rgba(166,61,64,0.16)",
        backgroundColor: inverted ? "#fff" : "rgba(166,61,64,0.06)",
        color: "var(--accent)",
      }}
    >
      {iconSrc ? <img src={iconSrc} alt="" className={`${imageClass} block object-contain object-center`} /> : children}
    </div>
  );
}

export function MangaMatchHeader({ language, setLanguage, onStartQuiz, active = "home" }) {
  return <SiteHeader active={active} language={language} setLanguage={setLanguage} onStartQuiz={onStartQuiz} />;
}

function HeroVisual() {
  const [activeSet, setActiveSet] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSet((current) => (current + 1) % heroMangaSets.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="relative mx-auto h-[330px] w-full max-w-[600px] overflow-hidden sm:h-[390px] lg:h-[500px] lg:overflow-visible">
      <div className="absolute inset-6 rounded-[20px] border border-[var(--border)] bg-[#efeae3]" />
      <div className="absolute inset-x-[8%] bottom-[4%] h-20 rounded-full bg-black/10 blur-3xl" />
      <div className="relative h-full w-full">
        {heroMangaSets.map((set, setIndex) => (
          <div
            key={setIndex}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${activeSet === setIndex ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {set.slice(0, heroCoverLayouts.length).map((manga, index) => {
              const layout = heroCoverLayouts[index % heroCoverLayouts.length];

              return (
                <a
                  key={manga.id}
                  href={`/manga/${manga.id}`}
                  className={`absolute block overflow-hidden rounded-[8px] border border-white/70 bg-white shadow-[0_12px_36px_rgba(25,24,23,0.16)] transition-transform duration-200 hover:-translate-y-0.5 ${layout.className}`}
                  aria-label={`${manga.title} の作品ページへ`}
                >
                  <MangaCover title={manga.title} id={manga.id} author={manga.author} size={layout.size} />
                </a>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function FeatureCard({ feature }) {
  return (
    <div className="flex gap-4 border-t border-[var(--border)] py-5">
      <div className="shrink-0">
        <HomeBadge iconSrc={feature.iconSrc} />
      </div>
      <div>
        <h3 className="mb-1 text-base font-semibold">{feature.title}</h3>
        <p className="mb-0 text-sm leading-6 text-[var(--text-secondary)]">{feature.text}</p>
      </div>
    </div>
  );
}

function ProfileCta() {
  return (
    <aside className="flex h-full flex-col justify-between gap-6 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 md:flex-row md:items-center">
      <div className="flex items-start gap-4">
        <HomeBadge iconSrc="/icons/manga/red/profile.svg" size="lg" inverted />
        <div className="min-w-0">
          <h2 className="mb-2 text-lg font-semibold">もっと細かく探したい方へ</h2>
          <p className="mb-0 max-w-xl text-sm leading-6 text-[var(--text-secondary)]">
            好みプロフィールを設定すると、漫画一覧をあなたとの相性順で表示できます。
          </p>
        </div>
      </div>
      <SecondaryButton as="a" href="/profile" className="shrink-0">好みを設定する<ArrowRightIcon className="h-4 w-4" /></SecondaryButton>
    </aside>
  );
}

export default function HomePageV2({ language, setLanguage, onStartQuiz }) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--background)] text-[var(--text-primary)]">
      <MangaMatchHeader language={language} setLanguage={setLanguage} onStartQuiz={onStartQuiz} active="home" />

      <main>
        <section className="border-b border-[var(--border)] bg-[var(--surface)]">
          <PageContainer className="grid min-h-[590px] items-center gap-8 py-10 lg:grid-cols-[0.95fr_1.05fr] lg:py-12">
            <div className="max-w-[600px]">
              <p className="page-eyebrow">MANGA MATCH DIAGNOSIS</p>
              <h1 className="mb-6 font-serif text-[2.7rem] font-bold leading-[1.25] sm:text-6xl lg:text-[4.15rem]" style={{ fontFamily: homeSerif }}>
                次に読む漫画を、<br /><span className="text-[var(--accent)]">3分で見つけよう</span>
              </h1>
              <p className="mb-7 max-w-xl text-[15px] leading-8 text-[var(--text-secondary)]">
                いくつかの質問から読みたい気分や苦手な展開を整理し、あなたに合いそうな漫画を提案します。作品名が決まっていなくても大丈夫です。
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <PrimaryButton type="button" onClick={onStartQuiz} className="sm:min-w-[180px]">
                  無料で診断する<ArrowRightIcon className="h-4 w-4" />
                </PrimaryButton>
                <SecondaryButton as="a" href="/manga" className="sm:min-w-[160px]">
                  漫画から探す<ArrowRightIcon className="h-4 w-4" />
                </SecondaryButton>
              </div>
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[var(--text-secondary)]">
                {["登録不要", "無料", "約3分"].map((item) => <span key={item} className="inline-flex items-center gap-1.5"><CheckIcon className="h-4 w-4 text-[var(--accent)]" />{item}</span>)}
              </div>
            </div>
            <HeroVisual />
          </PageContainer>
        </section>

        <PageContainer as="section" className="py-16">
          <SectionHeader title="マンガマッチ診断でできること" description="探し方に迷ったときも、すでに好みが決まっているときも使えます。" />
          <div className="grid gap-x-8 md:grid-cols-2">
            {featureCards.map((feature) => (
              <FeatureCard key={feature.title} feature={feature} />
            ))}
          </div>
        </PageContainer>

        <section className="border-y border-[var(--border)] bg-[var(--surface-subtle)] py-16">
          <PageContainer>
            <SectionHeader title="人気の探し方" description="読みたい気分や条件から、気軽に候補を眺められます。" action={<TextLink href="/themes">テーマをすべて見る</TextLink>} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {exploreCards.map((card) => (
                <a
                  key={card.title}
                  href={card.href}
                  className="group flex min-h-[122px] items-center gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[rgba(166,61,64,0.38)]"
                >
                  <HomeBadge iconSrc={card.iconSrc} size="explore" />
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-1 text-sm font-semibold">{card.title}</h3>
                    <p className="mb-0 text-xs leading-5 text-[var(--text-secondary)]">{card.text}</p>
                  </div>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-colors group-hover:text-[var(--accent)]" />
                </a>
              ))}
            </div>
          </PageContainer>
        </section>

        <PageContainer as="section" className="py-16">
          <SectionHeader title="おすすめテーマから探す" description="気になるテーマを選ぶと、編集部おすすめの作品をまとめて見られます。" />
          <div className="flex gap-3 overflow-x-auto pb-3">
              {themeCards.map((theme) => (
                <a
                  key={theme.title}
                  href={theme.href}
                  onClick={() => trackEvent("theme_article_click", { theme_slug: theme.href.replace("/", ""), theme_title: theme.title })}
                  className="group flex min-h-[112px] min-w-[220px] items-center gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[rgba(166,61,64,0.38)]"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--text-primary)]">
                    <img src={theme.iconSrc} alt="" className="h-6 w-6 object-contain" />
                  </span>
                  <h3 className="min-w-0 flex-1 text-sm font-semibold leading-6">{theme.title}</h3>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-[var(--text-secondary)] group-hover:text-[var(--accent)]" />
                </a>
              ))}
          </div>
        </PageContainer>

        <PageContainer as="section" className="grid gap-8 pb-16 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <SectionHeader title="診断はかんたん3ステップ" />
            <div className="grid gap-6 sm:grid-cols-3">
              {[
                { icon: <DiagnosisIcon />, n: "01", title: "診断を選ぶ", text: "手軽なシンプル診断か、詳しいこだわり診断を選びます。" },
                { icon: <ClockIcon />, n: "02", title: "質問に答える", text: "気分や好み、避けたい要素を選びます。" },
                { icon: <SparklesIcon />, n: "03", title: "候補を見る", text: "相性とあらすじを見ながら、次の一冊を探せます。" },
              ].map((step) => (
                <div key={step.n} className="border-t border-[var(--border)] pt-5">
                  <div className="mb-3 flex items-center justify-between text-[var(--accent)]"><span className="grid h-10 w-10 place-items-center rounded-full bg-[rgba(166,61,64,0.07)]">{step.icon}</span><span className="text-xs font-semibold">{step.n}</span></div>
                  <h3 className="mb-2 font-semibold">{step.title}</h3>
                  <p className="mb-0 text-sm leading-6 text-[var(--text-secondary)]">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
          <ProfileCta />
        </PageContainer>

        <footer className="border-t border-[var(--border)] py-8 text-center text-xs leading-6 text-[var(--text-secondary)]">
          <PageContainer>あなたの「好き」や「気になる」を大切に、新しい漫画との出会いをお手伝いします。</PageContainer>
        </footer>
      </main>
    </div>
  );
}
