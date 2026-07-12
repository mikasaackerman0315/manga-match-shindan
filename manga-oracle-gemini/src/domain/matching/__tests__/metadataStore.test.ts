import assert from "node:assert/strict";
import test from "node:test";
import { DisabledMetadataStore, PostgrestMetadataStore } from "../../mangaMetadata/store";
import type { MangaUpdateCandidate } from "../../mangaMetadata/types";

function response(body: unknown, status = 200): Response {
  return new Response(body === null ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

const candidate: MangaUpdateCandidate = {
  id: "one_piece-fixture",
  mangaId: "one_piece",
  proposedVolumes: 109,
  proposedReleaseDate: "2025-01-01",
  proposedStatus: "ongoing",
  confidence: 0.91,
  evidence: [],
  conflicts: [],
  decision: "needs_review",
  createdAt: "2026-07-13T00:00:00.000Z",
};

test("disabled metadata store fails closed for writes", async () => {
  const store = new DisabledMetadataStore();
  assert.equal(store.available(), false);
  assert.deepEqual(await store.listCandidates(), []);
  await assert.rejects(store.saveCandidates([candidate]), /metadata_store_disabled/);
  await assert.rejects(store.decideCandidate(candidate.id, "approved"), /metadata_store_disabled/);
});

test("PostgREST store maps database rows into domain candidate and override shapes", async () => {
  const requests: string[] = [];
  const fetchFn = (async (input: RequestInfo | URL) => {
    const url = String(input);
    requests.push(url);
    if (url.includes("manga_update_candidates")) return response([{
      id: candidate.id,
      manga_id: candidate.mangaId,
      proposed_volumes: candidate.proposedVolumes,
      proposed_release_date: candidate.proposedReleaseDate,
      proposed_status: candidate.proposedStatus,
      confidence: candidate.confidence,
      evidence: [],
      conflicts: [],
      decision: candidate.decision,
      created_at: candidate.createdAt,
    }]);
    return response([{
      manga_id: "one_piece",
      volumes: 109,
      publication_status: "ongoing",
      latest_release_date: "2025-01-01",
      publisher: "集英社",
      official_url: "https://example.com/official",
      verified_at: "2026-07-13T00:00:00.000Z",
      review_status: "verified",
    }]);
  }) as typeof fetch;
  const store = new PostgrestMetadataStore("https://db.example/rest/v1", "test-token", fetchFn);

  const candidates = await store.listCandidates(9999);
  const overrides = await store.listOverrides();

  assert.equal(store.available(), true);
  assert.deepEqual(candidates[0], candidate);
  assert.equal(overrides[0].mangaId, "one_piece");
  assert.equal(overrides[0].publicationStatus, "ongoing");
  assert.ok(requests[0].endsWith("limit=500"));
});

test("PostgREST store sends upserts and decisions without exposing its token in payloads", async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fetchFn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return response([]);
  }) as typeof fetch;
  const store = new PostgrestMetadataStore("https://db.example/rest/v1/", "test-token", fetchFn);

  await store.saveCandidates([candidate]);
  await store.decideCandidate("one piece/id", "approved");
  await store.saveRun({
    id: "run-fixture", mode: "apply", startedAt: candidate.createdAt, finishedAt: candidate.createdAt,
    processedCount: 1, successCount: 1, failureCount: 0, candidateCount: 1, errorSummary: [],
  });

  assert.equal(calls[0].init?.method, "POST");
  assert.match(String(calls[0].init?.body), /"manga_id":"one_piece"/);
  assert.doesNotMatch(String(calls[0].init?.body), /test-token/);
  assert.equal(calls[1].init?.method, "PATCH");
  assert.match(calls[1].url, /id=eq\.one%20piece%2Fid/);
  assert.match(String(calls[1].init?.body), /"decision":"approved"/);
  assert.equal(calls[2].init?.method, "POST");
  assert.match(String(calls[2].init?.body), /"processed_count":1/);
});

test("PostgREST store reports provider failures and never treats them as empty success", async () => {
  const fetchFn = (async () => response({ message: "unavailable" }, 503)) as typeof fetch;
  const store = new PostgrestMetadataStore("https://db.example/rest/v1", "test-token", fetchFn);
  await assert.rejects(store.listCandidates(), /metadata_store_503/);
});
