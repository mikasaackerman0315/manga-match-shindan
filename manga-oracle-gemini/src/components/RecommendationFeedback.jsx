"use client";

import { useState } from "react";
import { loadDiagnosisSnapshot } from "@/lib/diagnosisStorage";
import { saveRecommendationFeedback } from "@/lib/recommendationFeedback";
import { trackEvent } from "@/app/analytics";

const OPTIONS = [
  ["want_to_read", "読みたい"],
  ["looks_interesting", "面白そう"],
  ["read_liked", "読んで面白かった"],
  ["read_not_fit", "合わなかった"],
  ["hide", "今後表示しない"],
];

const REASONS = [
  ["too_dark", "暗すぎた"], ["too_gory", "グロかった"], ["too_romantic", "恋愛が多かった"],
  ["too_complex", "難しすぎた"], ["too_slow", "展開が遅かった"], ["too_long", "長すぎた"],
  ["characters", "キャラクター"], ["art", "絵柄"], ["other", "その他"],
];

export default function RecommendationFeedback({ mangaId, title }) {
  const [selected, setSelected] = useState("");
  const [reason, setReason] = useState("");

  const select = (kind, nextReason = null) => {
    const diagnosis = loadDiagnosisSnapshot();
    const saved = saveRecommendationFeedback({
      diagnosisId: diagnosis?.id || null,
      mangaId,
      title,
      kind,
      reason: nextReason,
    });
    if (!saved) return;
    setSelected(kind);
    trackEvent("recommendation_feedback", { manga_id: mangaId, feedback_kind: kind });
  };

  return (
    <div className="mt-3 flex flex-wrap gap-1.5" aria-label="このおすすめへの感想">
      {OPTIONS.map(([kind, label]) => (
        <button
          key={kind}
          type="button"
          onClick={() => select(kind)}
          aria-pressed={selected === kind}
          className="min-h-8 rounded-md border px-2.5 text-[11px] font-bold transition-colors"
          style={{
            borderColor: selected === kind ? "#c0392b" : "rgba(10,10,10,0.14)",
            color: selected === kind ? "#c0392b" : "rgba(10,10,10,0.62)",
            background: selected === kind ? "rgba(192,57,43,0.07)" : "transparent",
          }}
        >
          {label}
        </button>
      ))}
      {["read_not_fit", "hide"].includes(selected) && (
        <select
          value={reason}
          onChange={(event) => { setReason(event.target.value); select(selected, event.target.value || null); }}
          className="min-h-8 rounded-md border border-black/15 bg-white px-2 text-[11px]"
          aria-label="合わなかった理由"
        >
          <option value="">理由を選ぶ</option>
          {REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      )}
    </div>
  );
}
