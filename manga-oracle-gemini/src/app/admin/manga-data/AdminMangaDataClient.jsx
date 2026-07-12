"use client";

import { useState } from "react";

export default function AdminMangaDataClient() {
  const [token, setToken] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    const response = await fetch("/api/admin/manga-data", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) return setError(data.error || "取得できませんでした");
    setCandidates(data.candidates || []);
  };
  const decide = async (id, decision) => {
    const response = await fetch("/api/admin/manga-data", {
      method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, decision }),
    });
    if (!response.ok) return setError("更新できませんでした");
    setCandidates((items) => items.map((item) => item.id === id ? { ...item, decision } : item));
  };

  return (
    <section className="mt-8">
      <div className="flex max-w-xl gap-2">
        <input type="password" value={token} onChange={(event) => setToken(event.target.value)} placeholder="管理トークン" className="min-h-11 flex-1 rounded-md border border-black/15 bg-white px-3" />
        <button type="button" onClick={load} className="rounded-md bg-black px-5 font-bold text-white">読み込む</button>
      </div>
      {error && <p className="mt-3 text-sm font-bold text-[#c0392b]">{error}</p>}
      <div className="mt-6 space-y-3">
        {candidates.map((candidate) => (
          <article key={candidate.id} className="rounded-lg border border-black/10 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="font-black">{candidate.manga_id || candidate.mangaId}</h2><p className="mt-1 text-xs text-black/55">confidence {candidate.confidence} / {candidate.decision}</p></div>
              <div className="flex gap-2">
                <button type="button" onClick={() => decide(candidate.id, "approved")} className="rounded border border-[#c0392b] px-3 py-2 text-xs font-bold text-[#c0392b]">承認</button>
                <button type="button" onClick={() => decide(candidate.id, "rejected")} className="rounded border border-black/15 px-3 py-2 text-xs font-bold">却下</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
