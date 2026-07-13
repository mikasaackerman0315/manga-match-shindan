"use client";

import { useState } from "react";
import ProfileAwareMangaGrid from "./ProfileAwareMangaGrid";
import { GridIcon } from "../../components/UiIcons";

const sortOptions = [
  { value: "default", label: "並び替えなし" },
  { value: "profile", label: "あなた向け順" },
  { value: "popular", label: "人気順" },
  { value: "new", label: "新着順" },
  { value: "completed", label: "完結済み" },
  { value: "short", label: "巻数が少ない順" },
  { value: "readable", label: "読みやすい順" },
];

const quickLinks = [
  { href: "/trending-manga", label: "トレンド漫画", text: "今話題の作品から探す" },
  { href: "/beginner-manga", label: "初心者向け", text: "最初の一冊を選びやすい" },
  { href: "/completed-manga", label: "完結済み", text: "最後まで一気に読める作品" },
  { href: "/genius-manga", label: "天才漫画", text: "頭脳戦や鋭い主人公で探す" },
  { href: "/manga/genres", label: "ジャンル別", text: "好みの方向から絞り込む" },
];

function SortControls({ sortMode, setSortMode, currentPage, totalPages, itemsCount }) {
  return (
    <div className="mt-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-bold text-black/62">並び替え</span>
        {sortOptions.map((option) => {
          const active = sortMode === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setSortMode(option.value)}
              className="rounded-[8px] border px-3 py-2 text-xs font-semibold transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              style={{
                borderColor: active ? "var(--accent)" : "var(--border)",
                backgroundColor: active ? "var(--accent)" : "var(--surface)",
                color: active ? "var(--surface)" : "var(--text-primary)",
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3 text-xs font-medium text-[var(--text-secondary)]">
        <span>{itemsCount}件を表示 / PAGE {currentPage}・{totalPages}</span>
        <span className="grid h-9 w-9 place-items-center rounded-[8px] border border-[rgba(166,61,64,0.35)] bg-[rgba(166,61,64,0.06)] text-[var(--accent)]"><GridIcon className="h-4 w-4" /></span>
      </div>
    </div>
  );
}

function QuickEntryCards() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {quickLinks.map((link) => (
        <a key={link.href} href={link.href} className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[rgba(166,61,64,0.35)] hover:text-[var(--accent)]">
          <div className="text-sm font-semibold">{link.label}</div>
          <p className="mb-0 mt-1 text-xs leading-5 text-[var(--text-secondary)]">{link.text}</p>
        </a>
      ))}
    </div>
  );
}

export default function MangaBrowseResults({ items, startIndex, pageType, currentPage, totalPages, showQuickLinks = false }) {
  const [sortMode, setSortMode] = useState("default");

  return (
    <>
      <SortControls sortMode={sortMode} setSortMode={setSortMode} currentPage={currentPage} totalPages={totalPages} itemsCount={items.length} />

      {showQuickLinks && (
        <div className="mt-5">
          <QuickEntryCards />
        </div>
      )}

      <ProfileAwareMangaGrid items={items} startIndex={startIndex} pageType={pageType} sortMode={sortMode} />
    </>
  );
}
