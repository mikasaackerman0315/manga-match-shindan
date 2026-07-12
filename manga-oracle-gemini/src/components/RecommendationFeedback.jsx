"use client";

import { useState } from "react";
import { loadDiagnosisSnapshot } from "@/lib/diagnosisStorage";
import { saveRecommendationFeedback } from "@/lib/recommendationFeedback";
import { trackEvent } from "@/app/analytics";

const OPTIONS = [
  ["want_to_read", "読みたい"],
  ["looks_interesting", "面白そう"],
  ["read_not_fit", "合わなかった"],
];

export default function RecommendationFeedback({ mangaId, title }) {
  const [selected, setSelected] = useState("");

  const select = (kind) => {
    const diagnosis = loadDiagnosisSnapshot();
    const saved = saveRecommendationFeedback({
      diagnosisId: diagnosis?.id || null,
      mangaId,
      title,
      kind,
      reason: null,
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
    </div>
  );
}
