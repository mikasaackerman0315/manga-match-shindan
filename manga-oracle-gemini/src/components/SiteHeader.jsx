"use client";

import {
  BookmarkIcon,
  DiagnosisIcon,
  HomeIcon,
  LibraryIcon,
  SearchIcon,
  UserIcon,
} from "./UiIcons";

const navItems = [
  { key: "diagnosis", label: "診断する", href: "/?start=1" },
  { key: "manga", label: "漫画を探す", href: "/manga" },
  { key: "themes", label: "テーマ", href: "/themes" },
  { key: "ranking", label: "ランキング", href: "/trending-manga" },
];

const mobileItems = [
  { key: "home", label: "ホーム", href: "/", Icon: HomeIcon },
  { key: "diagnosis", label: "診断", href: "/?start=1", Icon: DiagnosisIcon },
  { key: "manga", label: "探す", href: "/manga", Icon: LibraryIcon },
  { key: "watchlist", label: "保存", href: "/watchlist", Icon: BookmarkIcon },
  { key: "profile", label: "好み", href: "/profile", Icon: UserIcon },
];

export function LogoMark({ className = "h-10 w-10" }) {
  return (
    <svg className={`${className} shrink-0`} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 4 41 14v20L24 44 7 34V14L24 4Z" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M14 18.5c4.1 0 7 .9 10 3.3 3-2.4 5.9-3.3 10-3.3v12.7c-4.1 0-7 .9-10 3.3-3-2.4-5.9-3.3-10-3.3V18.5Z" fill="currentColor" />
      <path d="M24 21.8v12.7" stroke="var(--background)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function DesktopNavItem({ item, active, onStartQuiz }) {
  const className = `${item.key === "diagnosis" ? "site-nav-cta" : "site-nav-link"} ${active === item.key ? "is-active" : ""}`;
  if (item.key === "diagnosis" && onStartQuiz) {
    return <button type="button" onClick={onStartQuiz} className={className}>{item.label}</button>;
  }
  return <a href={item.href} className={className}>{item.label}</a>;
}

function MobileNavItem({ item, active, onStartQuiz }) {
  const content = <><item.Icon className="h-5 w-5" /><span>{item.label}</span></>;
  const className = `mobile-nav-link ${active === item.key ? "is-active" : ""}`;
  if (item.key === "diagnosis" && onStartQuiz) {
    return <button type="button" onClick={onStartQuiz} className={className}>{content}</button>;
  }
  return <a href={item.href} className={className}>{content}</a>;
}

export default function SiteHeader({ active = "home", language = "ja", setLanguage, onStartQuiz }) {
  return (
    <>
      <header className="site-header">
        <div className="page-container flex h-full items-center justify-between gap-4">
          <a href="/" className="flex min-w-0 items-center gap-3" aria-label="マンガマッチ診断 ホーム">
            <LogoMark />
            <div className="min-w-0">
              <div className="whitespace-nowrap text-base font-bold md:text-lg">マンガマッチ診断</div>
              <div className="hidden text-[10px] font-medium text-[var(--text-secondary)] sm:block">あなたにぴったりの漫画が見つかる</div>
            </div>
          </a>

          <nav className="hidden h-full items-center justify-center gap-1 lg:flex" aria-label="メインナビゲーション">
            {navItems.map((item) => <DesktopNavItem key={item.key} item={item} active={active} onStartQuiz={onStartQuiz} />)}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <a href="/manga" className="icon-button hidden sm:grid" aria-label="漫画を検索"><SearchIcon /></a>
            <a href="/watchlist" className="icon-button hidden sm:grid" aria-label="保存リスト"><BookmarkIcon /></a>
            <details className="profile-menu relative">
              <summary className="icon-button list-none [&::-webkit-details-marker]:hidden" aria-label="プロフィールメニュー"><UserIcon /></summary>
              <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-52 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[var(--shadow-md)]">
                <a href="/profile" className="flex min-h-10 items-center rounded-[8px] px-3 text-sm font-semibold hover:bg-[var(--surface-subtle)]">好みプロフィール</a>
                <a href="/watchlist" className="flex min-h-10 items-center rounded-[8px] px-3 text-sm font-semibold hover:bg-[var(--surface-subtle)] sm:hidden">保存リスト</a>
                <div className="mt-1 flex items-center justify-between border-t border-[var(--border)] px-3 pt-2">
                  <span className="text-xs text-[var(--text-secondary)]">表示言語</span>
                  <div className="flex rounded-[8px] border border-[var(--border)] bg-white p-0.5">
                    {setLanguage ? (
                      <>
                        <button type="button" onClick={() => setLanguage("ja")} className={`language-button ${language === "ja" ? "is-active" : ""}`}>JA</button>
                        <button type="button" onClick={() => setLanguage("en")} className={`language-button ${language === "en" ? "is-active" : ""}`}>EN</button>
                      </>
                    ) : <span className="px-2 py-1 text-[10px] font-semibold text-[var(--text-secondary)]">JA</span>}
                  </div>
                </div>
              </div>
            </details>
          </div>
        </div>
      </header>

      <nav className="mobile-bottom-nav" aria-label="モバイルナビゲーション">
        {mobileItems.map((item) => <MobileNavItem key={item.key} item={item} active={active} onStartQuiz={onStartQuiz} />)}
      </nav>
    </>
  );
}
