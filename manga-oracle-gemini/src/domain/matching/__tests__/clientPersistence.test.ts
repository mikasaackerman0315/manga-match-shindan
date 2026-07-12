import assert from "node:assert/strict";
import test from "node:test";
import { clearDiagnosisSnapshot, DIAGNOSIS_STORAGE_KEY, loadDiagnosisSnapshot, saveDiagnosisSnapshot } from "../../../lib/diagnosisStorage";
import {
  clearRecommendationHide,
  getHiddenMangaIds,
  getLatestRecommendationFeedback,
  loadRecommendationFeedback,
  personalFeedbackAdjustment,
  saveRecommendationFeedback,
} from "../../../lib/recommendationFeedback";
import { hasBlockedReason, sanitizeStoredAnswers } from "../diagnosisRestore";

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

test("unsupported and structurally invalid diagnosis snapshots are ignored", () => {
  const storage = memoryStorage();
  storage.setItem(DIAGNOSIS_STORAGE_KEY, JSON.stringify({ version: 2 }));
  assert.equal(loadDiagnosisSnapshot(storage), null);

  storage.setItem(DIAGNOSIS_STORAGE_KEY, JSON.stringify({
    version: 1,
    id: "invalid",
    savedAt: new Date(1_000).toISOString(),
    expiresAt: new Date(9_999_999).toISOString(),
    diagnosisType: "simple",
    answers: { setting: "fantasy" },
    freeText: "",
    result: { recommendations: [{ id: "one_piece" }] },
  }));
  assert.equal(loadDiagnosisSnapshot(storage, 2_000), null);
});

test("new diagnosis overwrites the prior snapshot and deletion clears it", () => {
  const storage = memoryStorage();
  saveDiagnosisSnapshot({
    diagnosisType: "simple", answers: { setting: ["fantasy"] },
    result: { recommendations: [{ id: "one_piece" }] },
  }, storage, 1_000);
  saveDiagnosisSnapshot({
    diagnosisType: "detailed", answers: { setting: ["modern"] },
    result: { recommendations: [{ id: "jjk" }] },
  }, storage, 2_000);
  assert.deepEqual(loadDiagnosisSnapshot(storage, 3_000)?.result.recommendations.map((item: any) => item.id), ["jjk"]);
  clearDiagnosisSnapshot(storage);
  assert.equal(loadDiagnosisSnapshot(storage, 3_000), null);
});

test("stored answers retain only current question and option ids", () => {
  const answers = sanitizeStoredAnswers({
    setting: ["fantasy", "removed", 4],
    removed_question: ["value"],
  }, [{ id: "setting", options: [{ v: "fantasy" }, { v: "modern" }] }]);
  assert.deepEqual(answers, { setting: ["fantasy"] });
  assert.equal(hasBlockedReason({ id: "blocked", excludedReasons: ["block"] }), true);
  assert.equal(hasBlockedReason({ id: "visible", excludedReasons: [] }), false);
});

test("feedback remains local and requires repeated evidence before adjustment", () => {
  const storage = memoryStorage();
  saveRecommendationFeedback({ diagnosisId: "d1", mangaId: "jjk", title: "呪術廻戦", kind: "want_to_read", reason: null }, storage, 1);
  assert.equal(personalFeedbackAdjustment(loadRecommendationFeedback(storage), "jjk"), 0);
  saveRecommendationFeedback({ diagnosisId: "d2", mangaId: "jjk", title: "呪術廻戦", kind: "read_liked", reason: null }, storage, 2);
  assert.equal(personalFeedbackAdjustment(loadRecommendationFeedback(storage), "jjk"), 0.03);
});

test("latest feedback deterministically controls hide and hide can be cleared", () => {
  const storage = memoryStorage();
  saveRecommendationFeedback({ diagnosisId: "d1", mangaId: "jjk", title: "呪術廻戦", kind: "hide", reason: null }, storage, 1);
  assert.deepEqual(getHiddenMangaIds(storage), ["jjk"]);
  assert.equal(getLatestRecommendationFeedback(loadRecommendationFeedback(storage), "jjk")?.kind, "hide");

  saveRecommendationFeedback({ diagnosisId: "d2", mangaId: "jjk", title: "呪術廻戦", kind: "want_to_read", reason: null }, storage, 2);
  assert.deepEqual(getHiddenMangaIds(storage), []);

  saveRecommendationFeedback({ diagnosisId: "d3", mangaId: "jjk", title: "呪術廻戦", kind: "hide", reason: "too_dark" }, storage, 3);
  assert.deepEqual(getHiddenMangaIds(storage), ["jjk"]);
  assert.equal(clearRecommendationHide("jjk", storage), true);
  assert.deepEqual(getHiddenMangaIds(storage), []);
});

test("invalid feedback records never become hidden manga ids", () => {
  const storage = memoryStorage();
  storage.setItem("manga-match:feedback:v1", JSON.stringify([
    { version: 1, mangaId: "../bad", kind: "hide", createdAt: new Date(1).toISOString() },
    { version: 1, mangaId: "safe_id", kind: "unknown", createdAt: new Date(2).toISOString() },
  ]));
  assert.deepEqual(getHiddenMangaIds(storage), []);
});
