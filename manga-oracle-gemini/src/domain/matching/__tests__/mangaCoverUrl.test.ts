import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeMangaCoverUrl,
  resolveMangaCoverUrl,
  searchMangaCoverProviderSafely,
} from "../../../lib/mangaCoverUrl";

test("cover resolver prefers a saved cover URL and supports legacy image keys", () => {
  assert.equal(
    resolveMangaCoverUrl({ coverImageUrl: "https://example.com/saved.jpg", imageUrl: "https://example.com/fallback.jpg" }),
    "https://example.com/saved.jpg",
  );
  assert.equal(resolveMangaCoverUrl({ imageUrl: "https://example.com/image.jpg" }), "https://example.com/image.jpg");
  assert.equal(resolveMangaCoverUrl({ thumbnailUrl: "/covers/local.jpg" }), "/covers/local.jpg");
});

test("cover URL normalization rejects empty and invalid values", () => {
  assert.equal(normalizeMangaCoverUrl(""), "");
  assert.equal(normalizeMangaCoverUrl(undefined), "");
  assert.equal(normalizeMangaCoverUrl("undefined"), "");
  assert.equal(normalizeMangaCoverUrl("not a url"), "");
  assert.equal(normalizeMangaCoverUrl("javascript:alert(1)"), "");
});

test("cover URL normalization decodes HTML separators and upgrades known hosts", () => {
  assert.equal(
    normalizeMangaCoverUrl("https://example.com/cover.jpg?x=1&amp;y=2"),
    "https://example.com/cover.jpg?x=1&y=2",
  );
  assert.equal(
    normalizeMangaCoverUrl("http://books.google.com/books/content?id=test"),
    "https://books.google.com/books/content?id=test",
  );
  assert.equal(normalizeMangaCoverUrl("http://example.com/cover.jpg"), "");
});

test("a failed cover provider does not prevent the next provider from running", async () => {
  const failed = await searchMangaCoverProviderSafely(async () => {
    throw new Error("provider unavailable");
  });
  const fallback = await searchMangaCoverProviderSafely(async () => [{ imageUrl: "https://example.com/fallback.jpg" }]);

  assert.deepEqual(failed, []);
  assert.deepEqual(fallback, [{ imageUrl: "https://example.com/fallback.jpg" }]);
});
