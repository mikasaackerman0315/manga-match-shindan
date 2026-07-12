import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { ALL_MANGA } from "@/data/mangaCatalog";
import { createMetadataProviders } from "@/domain/mangaMetadata/providers";
import { parseMetadataCronOptions } from "@/domain/mangaMetadata/cronPolicy";
import { refreshMetadataBatch } from "@/domain/mangaMetadata/refresh";
import { isMetadataCronEnabled, secureTokenMatches } from "@/domain/mangaMetadata/security";
import { createMetadataStore, isMetadataPersistenceEnabled } from "@/domain/mangaMetadata/store";
import type { MangaUpdateRun } from "@/domain/mangaMetadata/types";

export const dynamic = "force-dynamic";

let activeRun: { id: string; promise: Promise<Awaited<ReturnType<typeof refreshMetadataBatch>>> } | null = null;

export async function GET(request: Request) {
  if (!isMetadataCronEnabled()) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!secureTokenMatches(request.headers.get("authorization"), process.env.CRON_SECRET)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (activeRun) return NextResponse.json({ error: "already_running", runId: activeRun.id }, { status: 409 });
  const { dryRun, limit } = parseMetadataCronOptions(request);
  if (!dryRun && !isMetadataPersistenceEnabled()) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const store = dryRun ? null : createMetadataStore();
  if (store && !store.available()) return NextResponse.json({ error: "metadata_store_unavailable" }, { status: 503 });
  const runId = randomUUID();
  const startedAt = new Date().toISOString();

  const promise = (async () => {
    const result = await refreshMetadataBatch(ALL_MANGA, { providers: createMetadataProviders(), limit, delayMs: 400 });
    if (store) await store.saveCandidates(result.candidates);
    return result;
  })();
  activeRun = { id: runId, promise };
  try {
    const result = await promise;
    const needsReviewCount = result.candidates.filter((candidate) => candidate.decision === "needs_review").length;
    const run: MangaUpdateRun = {
      id: runId,
      mode: dryRun ? "dry_run" : "apply",
      startedAt,
      finishedAt: new Date().toISOString(),
      processedCount: limit,
      successCount: Math.max(0, limit - result.errors.length),
      failureCount: result.errors.length,
      candidateCount: result.candidates.length,
      errorSummary: result.errors,
    };
    if (store) await store.saveRun(run);
    return NextResponse.json({
      ok: true,
      runId,
      mode: run.mode,
      processedCount: run.processedCount,
      candidateCount: run.candidateCount,
      errorCount: run.failureCount,
      needsReviewCount,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    if (store) {
      await store.saveRun({
        id: runId, mode: "apply", startedAt, finishedAt: new Date().toISOString(), processedCount: 0,
        successCount: 0, failureCount: 1, candidateCount: 0, errorSummary: [message],
      }).catch(() => undefined);
    }
    return NextResponse.json({ error: "metadata_refresh_failed", runId }, { status: 500 });
  } finally {
    activeRun = null;
  }
}
