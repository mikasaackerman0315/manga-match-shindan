import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import AdminMangaDataClient from "./AdminMangaDataClient";

export const metadata = { title: "漫画データ管理" };

export default function MangaDataAdminPage() {
  if (process.env.MANGA_METADATA_ADMIN_ENABLED !== "true") notFound();
  return (
    <main className="min-h-screen bg-[#f5f3ee] text-[#0a0a0a]">
      <SiteHeader />
      <div className="mx-auto max-w-[1440px] px-6 py-10">
        <h1 className="text-3xl font-black">漫画データ管理</h1>
        <p className="mt-2 text-sm text-black/60">更新候補の確認、承認、却下を行います。認証情報はブラウザに保存しません。</p>
        <AdminMangaDataClient />
      </div>
    </main>
  );
}
