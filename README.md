# 世界の相場

為替・株価指数CFD・商品・暗号資産のリアルタイムチャートと、公的機関の日次データ（国債利回り、為替、原油・天然ガス）を一覧するサイトです。情報提供を目的としたもので、投資の勧誘や助言ではありません。

## しくみ

| 場所 | 役割 |
|---|---|
| `src/index.html`、`src/top/` | トップ。標準・コンパクト・一覧・お気に入り・全画面の表示、並び替え、開場状況、発表予定 |
| `src/pages/` | 日経平均・日米金利差・経済指標などの個別ページと、運営情報のページの文章 |
| `src/daily.html`、`src/daily/` | 日次データのページ |
| `src/lib/` | 画面と組み立ての両方で使う計算（市場の一覧、開閉時刻、予定、金利差） |
| `src/base.css`、`live.css`、`style.css` | 共通、トップと個別ページ、日次ページの見た目 |
| `scripts/update.mjs` | 公的機関の公表データを `data/` に取り込む。失敗した項目は保存済みの値を残し、画面に表示する |
| `scripts/calendar.mjs` | 公式の日程を読み、`data/calendar.json` を作る（`update.mjs` から毎回実行） |
| `scripts/build.mjs` | `dist/` に全ページ、サイトマップ、構造化データを組み立てる |
| `ads.json` | 広告枠の設定。すべてOFF。AdSense の番号と広告ユニットの番号を入れて使う（手順は `docs/redesign_2026-12-20/広告の始め方.md`）。枠が出るのは `ads:true` のページ（日米金利差・米国債・日本国債・経済指標）と日次チャートだけ。TradingView のチャートがあるページは `tradingview` を true にしたときだけ、端に出る |
| `src/top/charts.js`、`widgets.js` | TradingView の埋め込みチャート。これを使うページには広告を置かない。同じページに載ると、許可のスイッチが false の間は `scripts/build.mjs` が組み立てを止める |
| `site.json` | サイト名、公開してよい運営者名と問い合わせ先、確認用の値（どれも公開される値） |
| `.github/workflows/site.yml` | 日本時間 0:43、9:53、17:17 ごろに取り込みから公開まで行う（混雑時は遅れる） |

株価指数・為替・商品・暗号資産の値は TradingView 公式の埋め込みウィジェットが表示します。ウィジェットの値は読み取らず、保存もしません。

```
npm ci --ignore-scripts
npm run update
npm test
npm run build
npm run serve      http://127.0.0.1:8790/ （このパソコンの中だけ）
```

組み立ての前に `PREVIEW=1` を付けると、アクセス計測を外し、未入力の項目を画面に出します。

## 手作業で更新するもの

`npm run check` が、取得の失敗、古くなった値、次の2つの期限を知らせます（自動処理の最後でも実行）。

- `data/calendar-manual.json` … 米労働統計局、ISM、総務省、日銀短観の予定。残り14日未満で通知
- `data/markets.json` … 6つの取引所の休場日と短縮取引。各取引所の公式の日程で確かめる。残り14日未満で通知

## データの出典

| 項目 | 出典 |
|---|---|
| 為替・ドル指数（参考） | European Central Bank, euro foreign exchange reference rates。円換算とドル指数は当サイトの計算 |
| 日本国債 | 財務省「国債金利情報」を加工して作成 |
| 米国債 | U.S. Department of the Treasury, Daily Treasury Par Yield Curve Rates / Bill Rates |
| ドイツ国債10年 | Deutsche Bundesbank |
| 英国債10年 | Bank of England |
| 原油・天然ガス | U.S. Energy Information Administration |
| 経済指標の予定 | BEA、FRB、米国勢調査局、BLS、ISM、日本銀行、総務省統計局、内閣府、ECB、Bank of England |

各機関が当サイトを推奨・承認するものではありません。

## 使用しているソフトウェア

- [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts) 5.4.0（Apache License 2.0、Copyright 2026 TradingView, Inc.）
- [esbuild](https://github.com/evanw/esbuild)（MIT、組み立てのみ）
