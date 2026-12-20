# 世界の相場

為替・株価指数CFD・商品・暗号資産のリアルタイムチャートと、公的機関の日次データ（国債利回り、為替、原油・天然ガス）を一覧するサイトです。情報提供を目的としたもので、投資の勧誘や助言ではありません。

## しくみ

- `src/index.html` と `src/live.js` … リアルタイムのページ。TradingView 公式の埋め込みウィジェットを並べます。ウィジェットの値は読み取らず、保存もしません。
- `src/daily.html` と `src/daily/` … 日次データのページ。
- `scripts/update.mjs` … 公的機関の公表データを `data/` に取り込みます。取得に失敗した項目は保存済みの値を残し、画面にその旨を表示します。
- `scripts/build.mjs` … `dist/` にサイトを組み立てます。
- `site.json` … サイト名、Google Search Console の確認用の値、Cloudflare Web Analytics のトークン（どれも公開ページに載る値で、秘密ではありません）。
- `.github/workflows/site.yml` … 日本時間 0:43、9:53、17:17 ごろに取り込みから公開まで行います（混雑時は遅れます）。

```
npm ci --ignore-scripts
npm run update
npm test
npm run build
```

`npm run check` は、取得の失敗、古くなった値、経済指標の予定（`data/calendar.json`）の残り7日未満を知らせます。予定表は手作業で書き足します。

## データの出典

| 項目 | 出典 |
|---|---|
| 為替・ドル指数（参考） | European Central Bank, euro foreign exchange reference rates。円換算とドル指数は当サイトの計算 |
| 日本国債 | 財務省「国債金利情報」を加工して作成 |
| 米国債 | U.S. Department of the Treasury, Daily Treasury Par Yield Curve Rates |
| 原油・天然ガス | U.S. Energy Information Administration |
| 経済指標の予定 | 総務省統計局、BEA、BLS |

各機関が当サイトを推奨・承認するものではありません。

## 使用しているソフトウェア

- [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts) 5.4.0（Apache License 2.0、Copyright 2026 TradingView, Inc.）
- [esbuild](https://github.com/evanw/esbuild)（MIT、組み立てのみ）
