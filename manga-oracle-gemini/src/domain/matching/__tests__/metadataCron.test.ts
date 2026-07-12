import assert from "node:assert/strict";
import test from "node:test";
import { parseMetadataCronOptions } from "../../mangaMetadata/cronPolicy";

test("metadata cron options support dry-run and clamp the maximum batch size", () => {
  assert.deepEqual(parseMetadataCronOptions(new Request("https://example.com/api/cron/manga-metadata?dryRun=true&limit=500")), { dryRun: true, limit: 20 });
  assert.deepEqual(parseMetadataCronOptions(new Request("https://example.com/api/cron/manga-metadata?limit=0")), { dryRun: false, limit: 1 });
  assert.deepEqual(parseMetadataCronOptions(new Request("https://example.com/api/cron/manga-metadata?limit=invalid")), { dryRun: false, limit: 20 });
});
