# このリポジトリについて（AI へ）

`@shiodome47/dandori` は、だんどり（くり返す作業の手順書）の**計算だけ**の部品です。画面はありません。

- 関数は、新しいデータを返すだけ（元のデータを書き換えない）。保存はアプリが受け持つ
- いまの時刻は、引数 `now` で受け取る（中で時計を見ない）
- React・ブラウザの画面のしくみ（`document`・`localStorage` など）を使わない
- データの形（`Step`・`Run`・`Dandori`・`Book`）を変えるときは、前の形のデータも読めるようにする（使っているアプリに、もうデータがある）
- 本物の手順（人の名前・場所・電話番号など）を、テスト・見本に入れない
- 直したら `npm run typecheck` と `npm test`。公開の手順は `PUBLISHING.md`（公開は持ち主が行う）
- 公開・版を上げたら、[catalog](https://github.com/shiodome47/catalog) の `CATALOG.md` と `map.html` も直す
