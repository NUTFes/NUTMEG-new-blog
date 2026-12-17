# NUTMEG new Blog

このリポジトリは **Next.js** で構築したNUTMEGブログのソースコードです。
Next.js **App Router** を採用しています。

## 前提条件

| ツール         | 推奨バージョン               |
| ----------- | --------------------- |
| **Node.js** | 22.23.4（[`.node-version`](./.node-version) で固定） |
| **npm**     | Node.js に同梱 (v11 以上を推奨。v10 でも動くが、`npm install` で `package-lock.json` に差分が出ることがある) |
| **Git**     | 2.34.1 以上                |

> Node.js の版は [`.node-version`](./.node-version) で固定しています。Cloudflare Pages のビルドも `.node-version` を読みます。
> [mise](https://mise.jdx.dev) を使う場合は、リポジトリの直下で `mise install` を実行すると、固定した版が入ります（設定ファイルの信頼を求められたら `mise trust` を実行してください）。
> mise を使わない場合は、[nodejs.org](https://nodejs.org) などから同じ版をインストールしてください。

## クイックスタート

```bash
# 1. リポジトリをクローン
git clone https://github.com/NUTFes/NUTMEG-new-blog.git
cd NUTMEG-new-blog

# 2. 依存パッケージをインストール
npm install

# 3. 開発サーバを起動
npm run dev
```

ブラウザで [**http://localhost:3000**](http://localhost:3000) を開くと、ライブリロード付きでサイトを確認できます。

## 利用可能なスクリプト

| コマンド            | 説明                                  |
| --------------- | ----------------------------------- |
| `npm run dev`   | 開発モードでアプリを起動 (ホットリロード対応)            |
| `npm run build` | 本番用に最適化された静的ファイルをビルド                |
| `npm start`     | `npm run build` 後に生成物をプロダクションモードで実行 |
| `npm run lint`  | ESLint による静的解析を実行 (`next lint`)     |
| `npm test`      | Notion本文取得の回帰テストを実行（外部APIへの接続不要） |
| `npm run test:smoke` | デプロイ済みの環境のページを確認（`SMOKE_BASE_URL` が必要） |

Notion本文のテストでは、初回取得を超える長い記事、後から取得する表の行、
新旧の応答形式、権限不足・不完全な応答、画像URLの署名を確認します。

### スモークテスト

デプロイ済みの URL にアクセスして、`npm test` では検知できない不具合（Cloudflare 上でだけ起きる
500 など）を確認します。確認している内容は `tests/smoke/` を参照してください。
ページの描画やルートを変える変更では、プレビュー環境に対して実行してください。

```bash
SMOKE_BASE_URL=https://<プレビューの URL> npm run test:smoke
```

`og:image` は `https://blog.nutmeg.cloud/ogp.png` であることを確認します。
確認先で `NEXT_PUBLIC_SITE_URL` を設定している場合は、同じ値を `SMOKE_SITE_URL` にも指定してください。
指定できるのは `https://` か `http://` で始まる URL です（アプリはそれ以外の値を無視して本番の URL を使うので、
その場合は `SMOKE_SITE_URL` を指定しないでください）。

```bash
SMOKE_BASE_URL=https://<プレビューの URL> SMOKE_SITE_URL=https://<設定した URL> npm run test:smoke
```

## ディレクトリ構成 (抜粋)

```
.
├── app/               # App Router 用ページ
│   └── layout.tsx
│   └── home/          # ホームページ
│       └── page.tsx
├── components/        # 再利用可能な React コンポーネント
├── public/            # 静的アセット (画像など)
├── styles/            # グローバル / モジュール CSS
└── next.config.ts     # Next.js 設定ファイル
```
