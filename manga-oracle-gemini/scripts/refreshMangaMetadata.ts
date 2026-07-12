import { ALL_MANGA } from "../src/data/mangaCatalog";
import { createMetadataProviders } from "../src/domain/mangaMetadata/providers";
import { refreshMetadataBatch } from "../src/domain/mangaMetadata/refresh";
import { createMetadataStore, isMetadataPersistenceEnabled } from "../src/domain/mangaMetadata/store";

const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const limitArg = process.argv.find((arg) => arg.startsWith("--limit="));
const limit = Math.max(1, Math.min(100, Number(limitArg?.split("=")[1] || 20)));

if (apply && !isMetadataPersistenceEnabled()) {
  throw new Error("MANGA_METADATA_PERSISTENCE_ENABLED must be true for --apply");
}

async function main(): Promise<void> {
  const startedAt = new Date().toISOString();
  const result = await refreshMetadataBatch(ALL_MANGA, {
    providers: createMetadataProviders(), limit, delayMs: 350,
  });

  if (apply) {
    const store = createMetadataStore();
    if (!store.available()) throw new Error("metadata store is not configured");
    await store.saveCandidates(result.candidates);
  }

  console.log(JSON.stringify({
    mode: apply ? "apply" : "dry-run", startedAt, finishedAt: new Date().toISOString(), requested: limit,
    candidateCount: result.candidates.length,
    autoApproved: result.candidates.filter((candidate) => candidate.decision === "auto_approved").length,
    needsReview: result.candidates.filter((candidate) => candidate.decision === "needs_review").length,
    errorCount: result.errors.length, errors: result.errors, candidates: result.candidates,
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
