# Live metadata provider dry-run

- Generated: 2026-07-12T17:51:13.052Z
- Mode: dry-run (no database or static manga data writes)
- Rakuten: not tested: RAKUTEN_APP_ID is missing
- Google Books: tested through public no-key access
- openBD: tested through ISBNs returned by the primary search provider
- Gemini: not tested: GEMINI_API_KEY is missing

## ONE PIECE (one_piece)

- Current: 108 volumes / ongoing / 1997
- Automatic update allowed: no
- rakuten_books: key_missing, HTTP n/a, 0 ms, 0 candidate(s), error=RAKUTEN_APP_ID is not configured
- google_books: api_error, HTTP 429, 1007 ms, 0 candidate(s), error=metadata_provider_429
- openbd: no_result, HTTP n/a, 0 ms, 0 candidate(s), error=isbn13_not_available

## 呪術廻戦 (jjk)

- Current: 27 volumes / completed / 2018
- Automatic update allowed: no
- rakuten_books: key_missing, HTTP n/a, 0 ms, 0 candidate(s), error=RAKUTEN_APP_ID is not configured
- google_books: api_error, HTTP 429, 258 ms, 0 candidate(s), error=metadata_provider_429
- openbd: no_result, HTTP n/a, 0 ms, 0 candidate(s), error=isbn13_not_available

## ブルーロック (blue_lock)

- Current: 30 volumes / ongoing / 2018
- Automatic update allowed: no
- rakuten_books: key_missing, HTTP n/a, 0 ms, 0 candidate(s), error=RAKUTEN_APP_ID is not configured
- google_books: api_error, HTTP 429, 197 ms, 0 candidate(s), error=metadata_provider_429
- openbd: no_result, HTTP n/a, 0 ms, 0 candidate(s), error=isbn13_not_available

## Interpretation

A successful HTTP response is not treated as an approved metadata update. Title/author/edition checks and multi-source evidence still determine the decision. Missing keys and provider failures are reported separately.
