import SiteHeader from "../../components/SiteHeader";
import { MANGA_GENRES } from "../../data/mangaCatalog";
import MangaBrowseResults from "./MangaBrowseResults";
import MangaSearch from "./MangaSearch";
import { FilterIcon } from "../../components/UiIcons";

const browseSans = "'Noto Sans JP', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const browseSerif = "'Noto Serif JP', 'Cormorant Garamond', serif";

const genreLabels = {
  battle: "バトル",
  romance: "恋愛",
  fantasy: "ファンタジー",
  isekai: "異世界",
  horror: "ホラー・ダーク",
  mystery: "ミステリー",
  sports: "スポーツ",
  healing: "癒し・日常",
  sf: "SF",
  historical: "歴史・時代",
  workplace: "仕事・専門職",
  school: "学校・青春",
  completed: "完結済み",
  ongoing: "連載中",
  genius: "天才漫画",
};

const filterGenreGroups = [
  { title: "ジャンル", group: "genre" },
  { title: "世界観", group: "world" },
  { title: "読み味", group: "mood" },
  { title: "テーマ", group: "theme" },
  { title: "目的", group: "purpose" },
  { title: "形式・状態", groups: ["format", "status"] },
];

function getGenreDisplayLabel(slug) {
  return MANGA_GENRES.find((genre) => genre.slug === slug)?.label || genreLabels[slug] || slug;
}

const quickLinks = [
  { href: "/trending-manga", label: "トレンド漫画", text: "今話題の作品から探す" },
  { href: "/beginner-manga", label: "初心者向け", text: "最初の一冊を選びやすく" },
  { href: "/completed-manga", label: "完結済み", text: "最後まで一気に読める作品" },
  { href: "/genius-manga", label: "天才漫画", text: "頭脳戦や才気ある主人公で探す" },
  { href: "/manga/genres", label: "ジャンル別", text: "好みの方向から絞り込む" },
];

function pageHref(basePath, page) {
  if (page <= 1) return basePath;
  return `${basePath}/page/${page}`;
}

function Pagination({ basePath, currentPage, totalPages }) {
  if (totalPages <= 1) return null;

  const pages = Array.from(
    new Set([1, currentPage - 1, currentPage, currentPage + 1, currentPage + 2, totalPages].filter((page) => page >= 1 && page <= totalPages))
  ).sort((a, b) => a - b);

  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="ページ送り">
      {currentPage > 1 && (
        <a href={pageHref(basePath, currentPage - 1)} className="rounded-md border border-black/12 bg-white px-5 py-3 text-sm font-bold transition hover:border-[#c0392b] hover:text-[#c0392b]">
          前へ
        </a>
      )}
      {pages.map((page, index) => (
        <span key={page} className="flex items-center gap-2">
          {index > 0 && page - pages[index - 1] > 1 && <span className="text-xs text-black/45">...</span>}
          <a
            href={pageHref(basePath, page)}
            className="grid h-10 min-w-10 place-items-center rounded-md border text-sm font-bold transition hover:border-[#c0392b]"
            style={{
              borderColor: page === currentPage ? "#c0392b" : "rgba(10,10,10,0.14)",
              backgroundColor: page === currentPage ? "#c0392b" : "#fffdf9",
              color: page === currentPage ? "#fffdf9" : "#0a0a0a",
            }}
          >
            {page}
          </a>
        </span>
      ))}
      {currentPage < totalPages && (
        <a href={pageHref(basePath, currentPage + 1)} className="rounded-md border border-black/12 bg-white px-5 py-3 text-sm font-bold transition hover:border-[#c0392b] hover:text-[#c0392b]">
          次へ
        </a>
      )}
    </nav>
  );
}

function FilterPanel({ activeGenre }) {
  return (
    <aside className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2"><FilterIcon className="h-4 w-4" />ジャンル・条件で絞り込む</span>
          <span className="text-xs text-[var(--text-secondary)] group-open:hidden">開く</span>
          <span className="hidden text-xs text-[var(--text-secondary)] group-open:inline">閉じる</span>
        </summary>
        <div className="hidden border-t border-[var(--border)] p-5 group-open:block">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <section>
          <div className="mb-3 text-sm font-semibold">表示範囲</div>
          <div className="grid gap-2">
            <a href="/manga" className={`rounded-[8px] border px-3 py-2 text-sm font-medium transition hover:border-[var(--accent)] ${!activeGenre ? "border-[var(--accent)] bg-[rgba(166,61,64,0.06)] text-[var(--accent)]" : "border-[var(--border)] bg-white"}`}>
              すべて
            </a>
          </div>
        </section>

        {filterGenreGroups.map((group) => {
          const genres = MANGA_GENRES.filter((genre) => group.groups ? group.groups.includes(genre.group) : genre.group === group.group);
          if (!genres.length) return null;
          return (
            <section key={group.title}>
              <div className="mb-3 text-sm font-semibold">{group.title}</div>
              <div className="grid gap-2">
                {genres.map((genre) => (
                  <a key={genre.slug} href={`/manga/genre/${genre.slug}`} className={`rounded-[8px] border px-3 py-2 text-sm font-medium transition hover:border-[var(--accent)] ${activeGenre === genre.slug ? "border-[var(--accent)] bg-[rgba(166,61,64,0.06)] text-[var(--accent)]" : "border-[var(--border)] bg-white"}`}>
                    {genre.label || genreLabels[genre.slug] || genre.slug}
                  </a>
                ))}
              </div>
            </section>
          );
        })}

        <section>
          <div className="mb-3 text-sm font-semibold">人気の探し方</div>
          <div className="space-y-2">
            {quickLinks.slice(0, 4).map((link) => (
              <a key={link.href} href={link.href} className="block rounded-[8px] border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-sm font-medium transition hover:border-[var(--accent)] hover:text-[var(--accent)]">
                {link.label}
              </a>
            ))}
          </div>
        </section>

          <a href="/manga" className="flex h-11 items-center justify-center rounded-[8px] border border-[var(--border)] bg-white text-sm font-semibold transition hover:border-[var(--accent)] hover:text-[var(--accent)] sm:col-span-2 lg:col-span-3">
            条件をリセット
          </a>
        </div>
        </div>
      </details>
    </aside>
  );
}

export default function MangaListView({
  title,
  lead,
  items,
  currentPage,
  totalPages,
  basePath,
  activeGenre,
  searchItems,
  pageType = "seo_article",
}) {
  const activeGenreLabel = activeGenre ? getGenreDisplayLabel(activeGenre) : null;
  const displayTitle = activeGenreLabel ? `${activeGenreLabel}漫画` : "漫画を探す";
  const displayLead = activeGenre
    ? `${activeGenreLabel || "選んだジャンル"}に近い漫画を一覧で探せます。気になる作品は保存して、あとから見返せます。`
    : "作品名・作者名・ジャンルから、気になる漫画を探せます。まずは検索やジャンルから、次に読む一冊を見つけてください。";

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]" style={{ fontFamily: browseSans }}>
      <SiteHeader active="manga" />
      <main className="page-heading-frame pb-12">
        <div className="page-heading-breadcrumb">
          <a href="/" className="hover:text-[#c0392b]">ホーム</a>
          <span>›</span>
          <span className="text-[#c0392b]">{activeGenreLabel || "漫画を探す"}</span>
        </div>

        <section className="mb-7">
          <h1 className="page-title" style={{ fontFamily: browseSerif }}>{displayTitle}</h1>
          <p className="page-description">{displayLead}</p>
        </section>

        <section className="mt-5 min-w-0">
            {searchItems?.length > 0 && <MangaSearch items={searchItems} />}
            <div className="mt-5"><FilterPanel activeGenre={activeGenre} /></div>
            <MangaBrowseResults
              items={items}
              pageType={pageType}
              currentPage={currentPage}
              totalPages={totalPages}
              showQuickLinks={!activeGenre}
            />

            <Pagination basePath={basePath} currentPage={currentPage} totalPages={totalPages} />

            <section className="mt-8 rounded-xl border border-[#efc8c2] bg-[#fff6f4] px-5 py-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-lg font-black">もっと自分に合う作品を見つけたいあなたへ</h2>
                  <p className="mt-1 text-sm leading-6 text-black/62">診断を使うと、苦手な展開や読みたい雰囲気も含めて候補を絞り込めます。</p>
                </div>
                <a href="/?start=1" className="flex h-11 items-center justify-center rounded-md bg-[#c0392b] px-6 text-sm font-black text-white shadow-[0_12px_28px_rgba(192,57,43,0.18)]">
                  漫画診断を始める →
                </a>
              </div>
            </section>
        </section>
      </main>
    </div>
  );
}
