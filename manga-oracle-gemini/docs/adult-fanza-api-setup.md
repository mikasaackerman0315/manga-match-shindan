# FANZA/DMM API Setup

このメモは `/adult` の成人向け別館だけに関係します。通常のAI漫画診断、全年齢向け漫画DB、AdSenseページには影響しません。

## 1. 環境変数

APIが発行されたら、Vercelの Environment Variables とローカルの `.env.local` に以下を入れます。

```txt
DMM_API_ID=発行されたAPI ID
DMM_AFFILIATE_ID=発行されたアフィリエイトID
```

もし管理画面の名称が FANZA 表記なら、こちらでも動きます。

```txt
FANZA_API_ID=発行されたAPI ID
FANZA_AFFILIATE_ID=発行されたアフィリエイトID
```

## 2. 商品取得先

初期値は以下です。

```txt
FANZA_API_ENDPOINT=https://api.dmm.com/affiliate/v3/ItemList
FANZA_SITE=FANZA
FANZA_SERVICE=ebook
FANZA_FLOOR=comic
```

もし商品が出ない場合は、DMM/FANZA APIの管理画面にある対象サービス・フロアに合わせて `FANZA_SERVICE` と `FANZA_FLOOR` を調整します。

## 3. 動作確認URL

ローカルまたは本番で以下を開きます。

```txt
/api/adult/catalog?category=popular&hits=12
```

`configured: false` の場合はAPIキー未設定です。

`items` が空の場合は、APIキーは読めていますが `FANZA_SERVICE` / `FANZA_FLOOR` が違う可能性があります。

## 4. ページ側

`/adult` は年齢確認後に `/api/adult/catalog` を呼び出します。

商品URLはAPI由来の `affiliateURL` を優先して使います。外部リンクには `rel="nofollow sponsored noopener noreferrer"` を付けています。

## 5. 注意

- `/adult` は `noindex` です。
- `/adult` ではAdSenseスクリプトを出しません。
- FANZA/DMMの商品データは通常の漫画DBには混ぜません。
- 商品画像は保存せず、API由来URLをそのまま表示します。
