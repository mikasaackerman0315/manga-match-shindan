"use client";

import { useEffect, useState } from "react";
import { loadDiagnosisSnapshot } from "@/lib/diagnosisStorage";
import { getHiddenMangaIds } from "@/lib/recommendationFeedback";
import RecommendationFeedback from "./RecommendationFeedback";

const confidenceLabels = { low: "低", medium: "中", high: "高" };

export default function SavedMatchPanel({ mangaId, title }) {
  const [match, setMatch] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const diagnosis = loadDiagnosisSnapshot();
    if (!diagnosis) {
      setMatch(null);
      setLoaded(true);
      return () => controller.abort();
    }

    fetch("/api/recommend/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        diagnosisType: diagnosis.diagnosisType,
        answers: diagnosis.answers,
        freeText: diagnosis.freeText,
        recommendations: diagnosis.result.recommendations,
        excludedMangaIds: getHiddenMangaIds(),
      }),
    })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("restore_failed")))
      .then((payload) => {
        if (!active) return;
        const recommendation = payload?.recommendations?.find?.((item) => item?.id === mangaId);
        setMatch(recommendation || null);
      })
      .catch((error) => {
        if (active && error?.name !== "AbortError") setMatch(null);
      })
      .finally(() => { if (active) setLoaded(true); });
    return () => {
      active = false;
      controller.abort();
    };
  }, [mangaId]);

  if (!loaded) return <div className="h-32 animate-pulse rounded-lg bg-black/[0.03]" />;
  if (!match || typeof match.matchScore !== "number") {
    return (
      <div>
        <h2 className="text-lg font-black">あなたとの相性</h2>
        <p className="mt-4 text-sm leading-7 text-black/68">診断結果を保存すると、この作品との根拠がある相性をここで確認できます。</p>
        <a href="/?start=1" className="mt-5 flex min-h-[44px] items-center justify-center rounded-lg bg-[#c0392b] px-5 text-sm font-black text-white hover:bg-[#a92f23]">漫画診断を始める →</a>
        <RecommendationFeedback mangaId={mangaId} title={title} />
      </div>
    );
  }

  const confidence = match.matchConfidence?.label;
  return (
    <div>
      <h2 className="text-lg font-black">あなたとの相性</h2>
      <div className="mt-3 text-5xl font-black text-[#c0392b]">{match.matchScore}%</div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/8"><div className="h-full bg-[#c0392b]" style={{ width: `${match.matchScore}%` }} /></div>
      {confidence && <p className="mt-2 text-xs font-bold text-black/50">信頼度: {confidenceLabels[confidence] || confidence}</p>}
      {Array.isArray(match.matchedTraits) && match.matchedTraits.length > 0 && (
        <ul className="mt-5 space-y-2 border-t border-black/8 pt-4 text-sm text-black/68">
          {match.matchedTraits.slice(0, 4).map((trait) => <li key={trait.key}>✓ {trait.label}</li>)}
        </ul>
      )}
      <RecommendationFeedback mangaId={mangaId} title={title} />
    </div>
  );
}
