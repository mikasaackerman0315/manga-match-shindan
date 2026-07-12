# ????????

12の質問に答えると、AIがあなたにぴったりの漫画を最大20作品ランキング形式で推薦するWebアプリ。**Gemini 3.1 Pro** + 厳選207作品DB + Google検索グラウンディングのハイブリッド構成。

---

## 特徴

- 🤖 **Gemini 3.1 Pro** を使用（高性能・高コスパ・Google検索との相性◎）
- 📚 **207作品の厳選DB**（事実が保証された名作）＋ **Google検索**（新作・隠れた名作の発掘）のハイブリッド
- 🎯 **2つの診断モード**: シンプル（6問）/ こだわり（12問・選択肢12択）
- ✍️ **自由記述欄**（「鬱展開は苦手」など細かい好みをAIが汲み取る）
- 🌐 **日英バイリンガル** 対応
- 🏆 推薦結果に **DB / Web発掘** バッジ表示
- 🔒 APIキーはサーバー側のみ（安全）＋ レート制限内蔵

---

## セットアップ手順

### 1. 前提
- Node.js 18以上がインストールされていること（`node -v` で確認）

### 2. プロジェクトの準備

```bash
# このフォルダに移動
cd manga-oracle-gemini

# 依存パッケージをインストール
npm install
```

### 3. Gemini APIキーの取得と設定

1. [Google AI Studio](https://aistudio.google.com/apikey) にアクセス
2. 「Get API key」からAPIキーを作成（無料枠あり）
3. プロジェクト直下に `.env.local` ファイルを作成し、以下を記入:

```
GEMINI_API_KEY=取得したAPIキーをここに貼り付け
```

> ⚠️ `.env.local` は絶対にGitにコミットしないこと（`.gitignore` で除外済み）

### 4. 開発サーバー起動

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開くと動きます。

---

## デプロイ（Vercel）

```bash
# Vercel CLIをインストール
npm i -g vercel

# デプロイ
vercel --prod

# 環境変数を設定（Vercelダッシュボード or CLI）
vercel env add GEMINI_API_KEY production
```

または、Vercelのダッシュボードで GitHub リポジトリと連携し、Environment Variables に `GEMINI_API_KEY` を追加。

---

## ファイル構成

```
manga-oracle-gemini/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── recommend/
│   │   │       └── route.js      # Gemini API を呼ぶバックエンド
│   │   ├── layout.jsx            # 共通レイアウト（フォント読込）
│   │   ├── page.jsx              # メインUI（診断フロー）
│   │   └── globals.css           # Tailwind
│   └── data/
│       ├── coreDB.js             # 207作品の漫画DB
│       └── questions.js          # 2モード分の質問定義
├── .env.example                  # 環境変数のテンプレート
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── next.config.js
└── jsconfig.json                 # @/ エイリアス設定
```

---

## コスト管理

### 内蔵のレート制限（`src/app/api/recommend/route.js`）

- **サイト全体**: 1日300回まで（`DAILY_GLOBAL_LIMIT`）
- **1ユーザー（IP）あたり**: 1日5回まで（`PER_USER_DAILY_LIMIT`）

数字は用途に合わせて調整可能。本番で大規模運用する場合は、メモリ内ストアではなくRedis（Upstash等）に置き換えることを推奨。

### Google Cloud側の予算上限

Google Cloud Console で予算アラート・上限を設定すれば、想定外の高額請求を防げます。

### コスト目安（Gemini 3.1 Pro）

- 1ユーザーあたり 約 ¥40〜50
- Google検索グラウンディングは検索クエリごとに課金（複数クエリ実行時はその数だけカウント）

> 請求は従量制で、月末締めでクレジットカードに請求されるのが基本です（API利用料を払うのは運営者）。

---

## カスタマイズ

### モデルを変える
`src/app/api/recommend/route.js` の `GEMINI_MODEL` を編集:
```js
const GEMINI_MODEL = "gemini-3.1-pro-preview"; // ここを変更
```
コスト優先なら `gemini-3.5-flash` などの軽量モデルに変更可能。

### DBに作品を追加する
`src/data/coreDB.js` の配列に、既存と同じ形式でエントリを追加するだけ。

### 質問・選択肢を変える
`src/data/questions.js` の `QUESTIONS_SIMPLE` / `QUESTIONS_DETAILED` を編集。

### DB と Web の比率を変える
`src/app/api/recommend/route.js` の `buildPrompt` 内の指示文（"Roughly 14-16 picks from the DB..."）を編集。

---

## 注意事項

- 推薦内容はAI生成です。事実関係（巻数・連載状況など）に誤りが含まれる可能性があります（特にWeb発掘分）。
- 商用利用する場合は、利用規約・プライバシーポリシー・特定商取引法表記・Cookie同意などの整備が必要です。
- あらすじは独自に記述しており、原典の文章を転載していません。

---

**モデル**: Gemini 3.1 Pro (`gemini-3.1-pro-preview`)
**フレームワーク**: Next.js 14 (App Router)
**スタイリング**: Tailwind CSS
# Matching V2 and manga metadata operations

The deterministic matching rollout is guarded by independent, safe-off flags:

```text
MATCHING_V2_ENABLED=false
MATCHING_V2_EXPANDED_PROFILES_ENABLED=false
MATCHING_V2_RANKING_ENABLED=false
MATCHING_V2_CALIBRATED_BLOCK_ENABLED=false
```

Enable them in that order. The first flag enriches the reviewed 12-title pilot. The second makes the 50-title candidate set available, while generated candidates remain `needs_review` and never claim human review. Ranking only reorders V2-scored positions; recommendations without V2 data keep their original positions. The calibrated block policy reads feature-level confidence and is separate so that threshold changes can be rolled back without disabling scores.

Diagnosis results are stored in the browser for 30 days under a versioned key. Invalid, expired, or unavailable local storage never prevents a diagnosis. Recommendation feedback is also local-only and does not mutate global manga features.

## Manga metadata dry-run

The static JavaScript manga database remains the source of truth. Metadata providers create review candidates instead of editing it directly:

```powershell
npx.cmd tsx scripts\refreshMangaMetadata.ts --limit=20
```

This is a dry-run by default. `--apply` additionally requires `MANGA_METADATA_PERSISTENCE_ENABLED=true` and a configured PostgREST-compatible PostgreSQL endpoint. Apply [db/migrations/001_manga_metadata.sql](db/migrations/001_manga_metadata.sql) before enabling persistence. Rakuten, Google Books, and openBD failures are recorded per title and do not stop the batch.

Cron and the admin endpoint are independently disabled by default. To use them, configure the database REST endpoint and tokens, then explicitly enable `MANGA_METADATA_CRON_ENABLED` or `MANGA_METADATA_ADMIN_ENABLED`. The admin page is `/admin/manga-data`; disabled or unauthenticated access is rejected. Do not expose service or admin tokens to client-side environment variables.

## Verification and rollback

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:match
npm.cmd run build
npx.cmd tsx scripts\evaluateMatchPilot.ts
npx.cmd tsx scripts\evaluateMatchExpanded.ts
npx.cmd tsx scripts\refreshMangaMetadata.ts --limit=1
```

Rollback is flag-first: turn off ranking, expanded profiles, calibrated blocks, and finally V2. Metadata persistence, Cron, and admin can be disabled independently. No rollback requires rewriting the static manga database.
