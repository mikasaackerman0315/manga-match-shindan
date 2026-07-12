import assert from "node:assert/strict";
import test from "node:test";
import {
  extractVolumeNumber,
  GoogleBooksProvider,
  normalizeIsbn13,
  OpenBdProvider,
  RakutenBooksProvider,
} from "../../mangaMetadata/providers";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("metadata helpers normalize ISBN-13 and extract common volume notation", () => {
  assert.equal(normalizeIsbn13("978-4-08-872509-3"), "9784088725093");
  assert.equal(normalizeIsbn13("4-08-872509-3"), null);
  assert.equal(extractVolumeNumber("テスト作品 第12巻"), 12);
  assert.equal(extractVolumeNumber("Test Manga Vol. 7"), 7);
  assert.equal(extractVolumeNumber("巻数表記なし"), null);
});

test("Google Books fixture maps title, author, ISBN, volume, date, and evidence", async () => {
  let calls = 0;
  const fetchFn = (async () => {
    calls += 1;
    return jsonResponse({
      items: [{
        id: "google-fixture-1",
        selfLink: "https://www.googleapis.com/books/v1/volumes/google-fixture-1",
        volumeInfo: {
          title: "検証作品",
          subtitle: "1巻",
          authors: ["検証太郎"],
          publisher: "検証出版",
          publishedDate: "2025-04-04",
          infoLink: "https://books.google.example/item",
          imageLinks: { thumbnail: "https://books.google.example/cover.jpg" },
          industryIdentifiers: [
            { type: "ISBN_10", identifier: "4080000000" },
            { type: "ISBN_13", identifier: "9784080000006" },
          ],
        },
      }],
    });
  }) as typeof fetch;
  const provider = new GoogleBooksProvider("", fetchFn);

  const first = await provider.searchSeries({ title: "検証作品 cache-a", authorNames: ["検証太郎"] });
  const second = await provider.searchSeries({ title: "検証作品 cache-a", authorNames: ["検証太郎"] });

  assert.equal(calls, 1);
  assert.deepEqual(second, first);
  assert.equal(first.length, 1);
  assert.equal(first[0].title, "検証作品 1巻");
  assert.deepEqual(first[0].authors, ["検証太郎"]);
  assert.equal(first[0].isbn13, "9784080000006");
  assert.equal(first[0].volumeNumber, 1);
  assert.equal(first[0].releaseDate, "2025-04-04");
  assert.equal(first[0].editionType, "standard");
  const details = await provider.fetchSeriesDetails(first[0]);
  assert.equal(details.evidence[0].sourceType, "google_books");
  assert.equal(details.evidence[0].confidence, 0.72);
});

test("Google Books excludes non-standard editions and exposes HTTP failures", async () => {
  const excludedFetch = (async () => jsonResponse({
    items: [{ id: "excluded", volumeInfo: { title: "検証作品 完全版 1", authors: ["検証太郎"] } }],
  })) as typeof fetch;
  const excludedProvider = new GoogleBooksProvider("", excludedFetch);
  assert.deepEqual(await excludedProvider.searchSeries({ title: "検証作品 excluded-a", authorNames: [] }), []);

  const errorFetch = (async () => jsonResponse({ error: "quota" }, 429)) as typeof fetch;
  const errorProvider = new GoogleBooksProvider("", errorFetch);
  await assert.rejects(
    errorProvider.searchSeries({ title: "検証作品 error-a", authorNames: [] }),
    /metadata_provider_429/,
  );
});

test("Rakuten Books fixture maps standard comic metadata and is safe-off without an app id", async () => {
  const fetchFn = (async () => jsonResponse({
    Items: [{ Item: {
      title: "検証作品 2巻",
      author: "検証太郎／検証花子",
      publisherName: "検証出版",
      itemUrl: "https://books.rakuten.example/item",
      largeImageUrl: "https://books.rakuten.example/cover.jpg",
      isbn: "9784080000013",
      salesDate: "2025年05月05日",
    } }],
  })) as typeof fetch;

  const disabled = new RakutenBooksProvider("", "", fetchFn);
  assert.deepEqual(await disabled.searchSeries({ title: "検証作品", authorNames: ["検証太郎"] }), []);

  const provider = new RakutenBooksProvider("fixture-app-id", "fixture-access-key", fetchFn);
  const candidates = await provider.searchSeries({ title: "検証作品 rakuten-a", authorNames: ["検証太郎"] });
  assert.equal(candidates.length, 1);
  assert.deepEqual(candidates[0].authors, ["検証太郎", "検証花子"]);
  assert.equal(candidates[0].isbn13, "9784080000013");
  assert.equal(candidates[0].volumeNumber, 2);
  assert.equal(candidates[0].sourceType, "rakuten_books");
});

test("openBD fixture maps ISBN details and returns null for a missing book", async () => {
  const fetchFn = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("9784080000020")) return jsonResponse([null]);
    return jsonResponse([{ summary: {
      title: "検証作品 3巻",
      author: "検証太郎",
      publisher: "検証出版",
      cover: "https://cover.openbd.example/cover.jpg",
      isbn: "9784080000037",
      pubdate: "20250606",
    } }]);
  }) as typeof fetch;
  const provider = new OpenBdProvider(fetchFn);

  const candidate = await provider.fetchByIsbn("9784080000037");
  assert.ok(candidate);
  assert.equal(candidate.title, "検証作品 3巻");
  assert.equal(candidate.volumeNumber, 3);
  assert.equal(candidate.isbn13, "9784080000037");
  assert.equal(candidate.sourceType, "openbd");
  assert.equal(await provider.fetchByIsbn("9784080000020"), null);
});
