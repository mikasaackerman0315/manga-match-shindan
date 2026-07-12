# Production readiness hardening report

Generated: 2026-07-13 (JST)
Branch: `feature/matching-v2-full-rollout`
Verdict: **CONDITIONAL PASS**

## 50作品の資格分類

| Classification | Count | Default production score | Ranking | Block |
|---|---:|---|---|---|
| production | 0 | Eligible | Eligible | Feature review required |
| pilot | 12 | Disabled | Disabled | Disabled |
| review_only | 38 | Never | Never | Never |

`MATCHING_V2_PILOT_PROFILES_ENABLED=true`を明示した場合だけ、12作品のpilotスコアとランキングを利用します。未設定時はfalseです。38作品はこのフラグに関係なく、スコア・再ランキング・block判定の全てから除外されます。候補自体は従来推薦の順序で残り、`matchScore: null`として表示されます。

承認済みサイドカー情報を持つpilot特徴は27件です。block判定は、プロファイル資格に加えて、該当特徴の根拠URLと`calibration:`証拠がある場合だけ許可されます。

## 未監査38作品の品質監査

- `NEEDS_EVIDENCE`: 33
- `INVALID_CANDIDATE`: 5
- 38作品すべての`overallConfidence`が0.55で同一
- 根拠URLは未登録

要無効候補:

- `juujika_no_rokunin`: 高い`disturbingContent`に根拠URLなし
- `the_summer_hikaru_died`: 高い`disturbingContent`に根拠URLなし
- `promised_neverland`: 高い`disturbingContent`に根拠URLなし
- `demon_slayer`: 高い`disturbingContent`に根拠URLなし
- `shingeki_kyojin`: IDに対して静的DBタイトルが`Dr.STONE`で不一致

詳細は`reports/matching-v2/review-only-profile-audit.*`を参照してください。今回は人手承認やproduction昇格を行っていません。

## 相性評価

### 校正済みpilot 12作品

- 仮想ユーザー: 10
- 組み合わせ: 120
- 評価スコアあり: 111
- null: 9
- block除外: 9
- 最小 / 最大: 10 / 91
- 平均 / 中央値: 66.71 / 75
- 80点以上: 33
- 90点以上: 4
- confidence: 全120件medium

### review_only 38作品

380組み合わせは研究用にだけ計算しました。本番では352件がnull、blockは0件です。28件の参考スコアを本番品質の根拠には使用しません。

## 外部API実通信

対象: ONE PIECE、呪術廻戦、ブルーロック。

| Provider | Result |
|---|---|
| Rakuten Books | `RAKUTEN_APP_ID`未設定のため未通信 |
| Google Books | 3作品すべてHTTP 429 |
| openBD | 一次検索からISBNを得られず未照会 |
| Gemini | 実キー未設定。実成功通信は未確認 |

HTTP成功を自動承認とは扱っていません。fixtureではタイトル、作者、ISBN、巻数、発売日、版違い除外、429、キャッシュ、openBD欠損を検証済みです。詳細は`reports/manga-metadata/live-provider-dry-run.*`を参照してください。

## PostgreSQL / PostgREST

- 本番DB接続: **未確認**（環境変数なし）
- 本番DB変更: なし
- migration: `db/migrations/001_manga_metadata.sql`
- rollback: `db/migrations/001_manga_metadata.down.sql`
- モックPostgREST CRUD: 成功
- snake_case行からドメイン型への変換: 成功
- candidate upsert / approve / reject / run log: fixture成功
- 503を空成功として扱わない: 確認済み

実DB適用済みとは報告しません。

## 管理API・管理画面

- 機能フラグOFF: 404
- トークン不一致: 401
- Store未設定: 503
- cross-origin PATCH: 403
- JSON以外の更新: 403
- 一覧取得、承認、却下: コードとStore fixtureで確認
- 管理トークン: ブラウザ保存なし、レスポンス露出なし

未実装: 候補編集後の承認、画面からの再取得、管理画面dry-run、操作履歴一覧。今回は新機能を増やさない条件のため追加していません。

## Cron

- 機能フラグOFF: 404
- secret不一致: 401
- apply時に永続化OFF: 404
- dry-run 1件: 200
- 最大件数: 20へclamp
- 実行ID、candidate件数、失敗件数、needs_review件数: レスポンス確認
- run log: apply時にPostgREST保存するコードとfixtureあり
- 動的ルート: `force-dynamic`、最終ビルドで`ƒ`を確認

残課題: 二重実行防止は単一プロセス内のみです。分散ロック、途中再開、全体タイムアウトは未実装です。各providerには12秒タイムアウトがあります。

## 診断保存とフィードバック

本番ビルド相当のローカル画面で、シンプル診断6問、自由記述、Gemini失敗時フォールバック、15作品の結果表示を確認しました。未監査作品には「おすすめ候補」と表示され、相性％は出ません。詳細ページでも根拠のない％は表示されません。

確認済み:

- localStorage snapshotのversion、30日TTL、破損JSON削除: unit test成功
- フィードバック保存と、同一作品への複数回答後だけの小さな補正: unit test成功
- 画面の5種類: 読みたい、面白そう、読んで面白かった、合わなかった、今後表示しない

残課題:

- 診断結果画面はページ再読込で復元されずホームへ戻る
- 「すでに読んだ」は独立選択肢ではなく「読んで面白かった」に統合
- `personalFeedbackAdjustment`は推薦経路へ未接続
- 「今後表示しない」は保存されるが、次回推薦の除外へ未接続

## 実行結果

- Type check: PASS
- Lint: PASS（既存6 warning: `<img>` 4件、hook dependency 1件、font 1件。エラーなし）
- Unit tests: PASS, 71/71
- Build: PASS, 1,933 static/dynamic routes generated
- Metadata Cron route: dynamic (`ƒ`)
- DB audit command: PASS。1,678 unique IDs、既存データ警告570件（巻数不明466、重複タイトル候補104）
- Pilot evaluation: PASS
- Review-only audit: PASS
- 50-profile reference evaluation: PASS

## 判定

**CONDITIONAL PASS: 限定pilot公開の技術基盤は整いましたが、本番公開確定ではありません。**

公開条件:

1. 通常は`MATCHING_V2_PILOT_PROFILES_ENABLED=false`を維持する。
2. 12作品pilotを公開する場合だけ明示的にtrueにする。
3. 38作品は根拠追加と人手承認まで`review_only`を維持する。
4. 非本番資格情報でRakuten、Gemini、PostgreSQLの成功経路を再確認する。
5. 結果再読込と非表示フィードバックの制限を受容するか、公開前に修正する。

プッシュ、マージ、デプロイ、本番環境変数変更、本番DB変更は行っていません。
