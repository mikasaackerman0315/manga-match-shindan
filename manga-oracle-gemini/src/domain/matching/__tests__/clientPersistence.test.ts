import assert from "node:assert/strict";
import test from "node:test";
import { DIAGNOSIS_STORAGE_KEY, loadDiagnosisSnapshot, saveDiagnosisSnapshot } from "../../../lib/diagnosisStorage";
import { loadRecommendationFeedback, personalFeedbackAdjustment, saveRecommendationFeedback } from "../../../lib/recommendationFeedback";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

test("diagnosis snapshots round-trip with version and expiry", () => {
  const storage = memoryStorage();
  const saved = saveDiagnosisSnapshot({
    diagnosisType: "simple", answers: { setting: ["fantasy"] }, freeText: "",
    result: { recommendations: [{ id: "one_piece", matchScore: 88, matchVersion: "v2-calibrated-1" }] },
  }, storage, 1_000);
  assert.equal(saved?.version, 1);
  assert.equal(loadDiagnosisSnapshot(storage, 2_000)?.result.recommendations.length, 1);
  assert.equal(loadDiagnosisSnapshot(storage, 31 * 24 * 60 * 60 * 1000), null);
  assert.equal(storage.getItem(DIAGNOSIS_STORAGE_KEY), null);
});

test("corrupt diagnosis data is removed safely", () => {
  const storage = memoryStorage();
  storage.setItem(DIAGNOSIS_STORAGE_KEY, "not-json");
  assert.equal(loadDiagnosisSnapshot(storage), null);
  assert.equal(storage.getItem(DIAGNOSIS_STORAGE_KEY), null);
});

test("feedback remains local and requires repeated evidence before adjustment", () => {
  const storage = memoryStorage();
  saveRecommendationFeedback({ diagnosisId: "d1", mangaId: "jjk", title: "呪術廻戦", kind: "want_to_read", reason: null }, storage, 1);
  assert.equal(personalFeedbackAdjustment(loadRecommendationFeedback(storage), "jjk"), 0);
  saveRecommendationFeedback({ diagnosisId: "d2", mangaId: "jjk", title: "呪術廻戦", kind: "read_liked", reason: null }, storage, 2);
  assert.equal(personalFeedbackAdjustment(loadRecommendationFeedback(storage), "jjk"), 0.03);
});
