# このリポジトリについて（AI へ）

`@shiodome47/dandori` は、だんどり（くり返す作業の手順書）の部品です。計算（`src/core`）と、画面（`src/ui`・`src/editor`）があります。

## 計算（`src/core` → `@shiodome47/dandori/core`）

- 関数は、新しいデータを返すだけ（元のデータを書き換えない）。保存はアプリが受け持つ
- いまの時刻は、引数 `now` で受け取る（中で時計を見ない）
- React・ブラウザの画面のしくみ（`document`・`localStorage` など）を使わない。`src/ui`・`src/editor` を読み込まない
- データの形（`Step`・`Run`・`Dandori`・`Book`）を変えるときは、前の形のデータも読めるようにする（使っているアプリに、もうデータがある）

## 画面（`src/ui` → `@shiodome47/dandori`、`src/editor` → `/editor`）

- だんどりを受け取り、直したあとのだんどりを `onChange` で返すだけ。保存・画面の行き来・帳面の操作（複製・消す）を入れない（アプリが props で渡す）
- 見た目は `src/style.css` だけ。名前は、すべて `dd-` で始める。色は `.dandori` の変数（`--dd-…`）を使い、じかに色を書かない（紙 `.dd-sheet` は別。いつも白と黒）
- 画面の言葉は、`src/ui/labels.ts` の `Labels` に足す（日本語 `JA_LABELS` と英語 `EN_LABELS` の両方）。部品の中に、じかに書かない
- @dnd-kit を使うのは `src/editor` だけ（`src/ui` に入れると、書く画面を使わないアプリにも入ってしまう）

## どちらも

- 本物の手順（人の名前・場所・電話番号など）を、テスト・見本に入れない
- 直したら `npm run typecheck` と `npm test`。公開の手順は `PUBLISHING.md`（公開は持ち主が行う）
- 公開・版を上げたら、[catalog](https://github.com/shiodome47/catalog) の `CATALOG.md` と `map.html` も直す
