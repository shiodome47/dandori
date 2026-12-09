# @shiodome47/dandori

**だんどり**: くり返すけれど、たまにしかやらない作業（確定申告・イベントの準備・月のはじめ…）の手順を、
`1)` から順にたどるための部品です。

[だんどり帳](https://github.com/shiodome47/dandori-cho)（https://dandori.shiodome47.com）の中身を、ほかのアプリでも使えるように取り出したものです。

```bash
npm install @shiodome47/dandori
```

| 入り口 | 中身 |
| --- | --- |
| `@shiodome47/dandori/core` | **計算だけ**（画面なし。React も要らない）。データの形・手順を直す・上から順にやる・文章の読み書き・控え・端末どうしを合わせる |
| `@shiodome47/dandori` | **画面**（React 18・19）。見る・やる `<DandoriRun>`、一覧の表 `<DandoriList>`、文章から作る `<DandoriPaste>`、A4 の印刷 `<DandoriPrint>`、コピーのボタン付きのコマンド `<CommandBox>` |
| `@shiodome47/dandori/editor` | **書く画面** `<DandoriEditor>`（並べ替えに @dnd-kit を使う。一緒に入る） |
| `@shiodome47/dandori/style.css` | 見た目。画面を使うときに、1 回読み込む |

## 画面を使う

```tsx
import { useState } from 'react'
import { DandoriRun } from '@shiodome47/dandori'
import { DandoriEditor } from '@shiodome47/dandori/editor'
import { newDandori } from '@shiodome47/dandori/core'
import '@shiodome47/dandori/style.css'

function Page() {
  const [d, setD] = useState(() => newDandori(new Date(), { title: '月のはじめ', steps: [{ text: '家計簿をしめる' }] }))
  const [editing, setEditing] = useState(false)
  // 保存はアプリが受け持つ（setD のところで、localStorage やサーバーへ）
  return editing ? (
    <DandoriEditor dandori={d} onChange={setD} />
  ) : (
    <DandoriRun dandori={d} onChange={setD} onEdit={() => setEditing(true)} />
  )
}
```

どの画面も、**だんどりを受け取り、直したあとのだんどりを `onChange` で返すだけ**です。保存・画面の行き来（ルーティング）・帳面の操作（複製・消す）は、アプリが受け持ちます。

### `<DandoriRun>` — 見る・やる

上から順に「✓ できた」を押していく画面です。表（詰めて並べる）と、大きく見る、の 2 つの見せ方があります。終えると、次のための気づきを残せます。

| props | 中身 |
| --- | --- |
| `dandori`・`onChange` | だんどりと、直したあとの受け取り口 |
| `view`・`defaultView`・`onViewChange` | 見せ方（`'table'`・`'large'`）。渡さなければ、部品が覚える |
| `leading`・`toolbar` | 上の段の左（「もどる」など）と、右に足すもの（「編集」「印刷」のボタンなど） |
| `menuItems` | 「…」のメニューに足す項目（`{ label, onSelect, danger? }`）。複製・消す、など |
| `onEdit` | 渡すと、「編集」へのボタンが出る |
| `onFinish` | 終えて、記録が残ったとき |
| `bar` | 下の「できた」の帯。`'fixed'`（画面の下に固定。はじめの値）・`'sticky'`（部品の下の端）・`'none'` |
| `showTitle` | 題名と日付を出すか（はじめは出す） |

手順・補足・用意するもの・気づきに書いた URL（`https://…`）は、**押せるリンク**になります（新しいタブで開く。押しても「できた」にはなりません）。書くときは、URL をそのまま貼るだけです。印刷では、URL の文字がそのまま出ます。自分の画面で同じことをしたいときは `<LinkedText text={…} />`、計算だけなら `/core` の `splitLinks(text)` を使います。

アプリに、もう下の帯（メニューなど）があるときは、`bar="sticky"` にするか、CSS で `.dd-run[data-bar='fixed'] .dd-bar { bottom: 56px }` のように上げます。

### `<DandoriEditor>` — 書く（`/editor`）

表のマスのように並んだ入力欄です。Enter で次の手順、Tab で右の欄、↑↓ で上下の行、Alt＋↑↓ で手順を動かす。何行かを貼ると、手順に分かれます。

| props | 中身 |
| --- | --- |
| `dandori`・`onChange` | だんどりと、直したあとの受け取り口（1 文字ごとに呼ばれる） |
| `commands` | コマンドの欄。`'auto'`（ボタンで出す。コマンドのある手順があれば、いつも出る。はじめの値）・`'always'`・`'never'` |
| `showFields` | 題名・作成日・用意するものの欄を出すか（はじめは出す） |

### `<DandoriList>` — 一覧の表

列の見出しを押すと、並べ替えます。せまい画面では、題名・手順の数・前回だけになります。

```tsx
<DandoriList items={book.items} sort={sort} onSortChange={setSort} onOpen={(id) => open(id)} hrefOf={(id) => `#/d/${id}`} />
```

`sort` は `{ key, desc }`（`key` は `'title'`・`'steps'`・`'last'`・`'count'`・`'created'`・`'updated'`）。さがすのは、`/core` の `searchItems` で絞ってから渡します。

### `<DandoriPaste>` — 文章から作る

貼ると、読み取った中身（題名・作成日・用意するもの・手順・コマンド・補足）が表に出ます。「この中身で作る」で、下書き（`Draft`）を `onCreate` に渡します。

```tsx
<DandoriPaste onCreate={(draft) => add(newDandori(new Date(), draft))} />
```

### `<DandoriPrint>` — A4 の紙に印刷

画面に紙の見本を出し、**1 枚に収まるいちばん大きい文字**を自動で選びます（収まらなければ、読みやすい大きさで 2 枚以上に）。チェックの四角・補足・実施日の欄・気づきの欄・とじしろ、を選べます。

```tsx
<DandoriPrint dandori={d} options={opt} onOptionsChange={save} leading={<a href="…">もどる</a>} />
```

- `options` を渡さなければ、部品が覚えます。保存してあった設定は `readPrintOptions(v)` で読みます（形の違うところは、はじめの値 `DEFAULT_PRINT_OPTIONS` に）
- **印刷のあいだは、紙だけが出ます。** 部品が、紙を `<body>` のすぐ下に置き、アプリのほかのもの（帯・メニューなど）を隠します。用紙の大きさ（A4・余白 12mm）も、この画面を出しているあいだだけ指定します

### `<CommandBox>` — コピーのボタン付きのコマンド

```tsx
<div className="dandori"><CommandBox text="git pull --ff-only" /></div>
```

### 色と言葉を変える

- **色**: 部品のいちばん外の枠 `.dandori` に、変数があります。アプリの CSS で上書きします

  ```css
  .dandori {
    --dd-accent: #7a4fd0;      /* 主な色（ボタン・次の手順） */
    --dd-accent-ink: #fff;     /* 主な色の上の字 */
    --dd-accent-soft: #efe8fb; /* 主な色のうすい地 */
    --dd-paper: #fff;          /* 表・入力欄の地 */
    --dd-bg: #f7f7f9;          /* 下の帯の地（アプリの背景の色に合わせる） */
    --dd-ink: #222; --dd-sub: #666; --dd-line: #ddd;
    --dd-done: #3b8a62; --dd-warm: #c9621c; --dd-warm-soft: #fbefe2; --dd-danger: #b3372f;
  }
  ```

- **明るい・暗い**: `theme="light"`・`"dark"`・`"auto"`（端末の設定に合わせる。はじめの値）。紙は、いつも白です
- **言葉**: 日本語が既定です。`labels={{ did: 'OK！' }}` のように一部だけ差し替えられます。英語は `labels={EN_LABELS}`
- 中の名前は、すべて `dd-` で始まります（アプリの CSS とぶつかりません）

## 計算だけを使う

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
- 計算の中の文言（`名前なし`・` のコピー`・`2026年12月8日` の形・`用意するもの`）は日本語です

## データの形（`/core`）

| 型 | 中身 |
| --- | --- |
| `Step` | 手順の 1 つ。`text`（1 つの動作）・`note`（補足）・`cmd`（そのまま打つコマンド。何行でもよい） |
| `Run` | 1 回やった記録。`done`（済ませた手順の id）・`finishedAt`（無ければ、いま途中）・`memo`（次のための気づき） |
| `Dandori` | 手順書 1 つ。`title`・`createdAt`（YYYY-MM-DD）・`prep`（用意するもの）・`steps`・`runs`・`order`／`column`（一覧での並び。linkshelf の `<CardBoard>` と同じ形） |
| `Book` | 帳面。`items`（だんどりの集まり）と `deleted`（消した印） |

## 計算でできること（`/core`）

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
- `splitLinks`: 文の中の URL（`http://`・`https://`）を見つけて、文を分ける（`[{ text, url? }]`）。日本語の文字やすき間で、URL は終わる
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
