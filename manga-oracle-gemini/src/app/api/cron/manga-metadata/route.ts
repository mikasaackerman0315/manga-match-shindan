import { NextResponse } from "next/server";
import { ALL_MANGA } from "@/data/mangaCatalog";
import { createMetadataProviders } from "@/domain/mangaMetadata/providers";
import { refreshMetadataBatch } from "@/domain/mangaMetadata/refresh";
import { isMetadataCronEnabled, secureTokenMatches } from "@/domain/mangaMetadata/security";
import { createMetadataStore, isMetadataPersistenceEnabled } from "@/domain/mangaMetadata/store";

let activeRun: Promise<unknown> | null = null;

export async function GET(request: Request) {
  if (!isMetadataCronEnabled() || !isMetadataPersistenceEnabled()) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!secureTokenMatches(request.headers.get("authorization"), process.env.CRON_SECRET)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (activeRun) return NextResponse.json({ error: "already_running" }, { status: 409 });
  const store = createMetadataStore();
  if (!store.available()) return NextResponse.json({ error: "metadata_store_unavailable" }, { status: 503 });

  activeRun = (async () => {
    const result = await refreshMetadataBatch(ALL_MANGA, { providers: createMetadataProviders(), limit: 20, delayMs: 400 });
    await store.saveCandidates(result.candidates);
    return result;
  })();
  try {
    const result = await activeRun as Awaited<ReturnType<typeof refreshMetadataBatch>>;
    return NextResponse.json({ ok: true, candidateCount: result.candidates.length, errorCount: result.errors.length });
  } finally {
    activeRun = null;
  }
}
