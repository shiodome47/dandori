# @shiodome47/dandori

**だんどり**: くり返すけれど、たまにしかやらない作業（確定申告・イベントの準備・月のはじめ…）の手順を、
`1)` から順にたどるための**計算**です。画面はありません（React も要りません）。

[だんどり帳](https://github.com/shiodome47/dandori-cho)（https://dandori.shiodome47.com）の中心の部分を、ほかのアプリでも使えるように取り出したものです。

```bash
npm install @shiodome47/dandori
```

```ts
import { newDandori, parseText, startRun, toggleStep, nextStep, finishRun } from '@shiodome47/dandori/core'

const now = new Date()
let d = newDandori(now, parseText(`[月のはじめ]　作成日 2026-12-08
1) 先月の家計簿をしめる
2) 通帳を記帳する
   ※ 駅前の ATM
3) 記録を見る
   $ tail -n 50 app.log`, now))

d = startRun(d, now)                    // はじめる
d = toggleStep(d, d.steps[0].id, now)   // 1 番を済みにする
nextStep(d)?.text                       // → '通帳を記帳する'
d = finishRun(d, now, '次は通帳を先に') // 終える。気づきを残す
```

## 考え方

- **関数は、新しいデータを返すだけ**です。元のデータは書き換えません。保存（localStorage・サーバーなど）は、アプリが受け持ちます
- **いまの時刻は、引数 `now` で渡します**（中で時計を見ません。テストしやすくするため）
- **データは、そのまま JSON にできます**（`Book` → `exportBook`・`parseBook`）
- 文言（`名前なし`・` のコピー`・`2026年12月8日` の形・`用意するもの`）は日本語です

## データの形

| 型 | 中身 |
| --- | --- |
| `Step` | 手順の 1 つ。`text`（1 つの動作）・`note`（補足）・`cmd`（そのまま打つコマンド。何行でもよい） |
| `Run` | 1 回やった記録。`done`（済ませた手順の id）・`finishedAt`（無ければ、いま途中）・`memo`（次のための気づき） |
| `Dandori` | 手順書 1 つ。`title`・`createdAt`（YYYY-MM-DD）・`prep`（用意するもの）・`steps`・`runs`・`order`／`column`（一覧での並び。linkshelf の `<CardBoard>` と同じ形） |
| `Book` | 帳面。`items`（だんどりの集まり）と `deleted`（消した印） |

## できること

### 手順を書く・直す

`newDandori`・`setTitle`・`setCreatedAt`・`setPrep`・`addStep`・`addSteps`・`updateStep`（補足・コマンドを `''` にすると消える）・`removeStep`・`moveStep`

見るとき: `stepsOf`（中身のある手順だけ）・`prepItems`（用意するものを 1 行ずつ）・`isBlank`・`dayKey`・`formatDay`

### 上から順にやる

`startRun` → `toggleStep` → `finishRun`（気づきを残せる）。途中でやめるのは `cancelRun`。

`activeRun`・`isDone`・`nextStep`（次にやる手順）・`progress`（`{ done, total }`）・`history`（終えた記録を新しい順に）・`lastMemo`（前の気づき）・`removeRun`

### 文章の読み書き

メモ帳などに書いてある、次の形の文章を読みます（`parseText`）。だんどりを同じ形の文章にも戻せます（`formatText`）。

```
[題名]　作成日 2026-12-08
用意するもの: 通帳、手帳
1) 手順
   $ コマンド（$ で始まる行は、前の手順のコマンド。字下げは、そのまま残る）
   ※ 補足（番号の無い行は、前の手順の補足）
2) 手順
```

- 番号は `1)` `1.` `１）` `(1)` `①` `・` `-` `□` などを読みます。番号が 1 つも無ければ、1 行が 1 つの手順です
- `linesToSteps`: 貼り付けた何行かを、手順の文に（番号・記号を取る）。`stripNumber`: 行のはじめの番号を取る

### 帳面（だんどりの集まり）

`emptyBook`・`getItem`・`addItem`・`replaceItem`・`removeItem`（消した印を残す）・`duplicateItem`・`placeItems`（一覧で動かしたあとの並び）・`pruneBlank`（作りかけを捨てる）

`searchItems`（題名・手順・補足・コマンド・用意するものから探す）・`sortItems`（題名・手順の数・前にやった日・やった回数・作成日・直した日）

### 控えと、端末どうしを合わせる

- `exportBook`・`parseBook`・`readBook`: 書き出しと読み込み。形の違う項目は捨てます
- `importBook(book, incoming, now)`: 控えを、今のものに**足す**（今のものは消さない）
- `mergeBooks(mine, theirs)`・`mergeItem`: 2 つの端末の帳面を合わせる。**どちらかを選ばせません**
  - 片方にしか無いものは残る
  - 同じだんどりは、中身を新しく直したほうを残し、やった記録は両方を合わせる
  - 消したものは、消したあとに直されていなければ、消えたまま（消した印 `deleted`・`removedRuns`）

[shiodome-sync](https://github.com/shiodome47/shiodome-sync) と組み合わせるときは、ぶつかったときに `mergeBooks(手元, サーバー)` を呼びます（使い方の例は、だんどり帳の `src/sync.ts`）。

## 開発

```bash
npm install
npm run typecheck
npm test
npm run build
```

公開の手順は [`PUBLISHING.md`](PUBLISHING.md)。

## ライセンス

MIT
