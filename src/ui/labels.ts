import { formatDay } from '../core'

/** 2026-11-03T… → 11月3日（年が今年と違えば 2025年11月3日） */
export function shortDayJa(iso: string, now = new Date()): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const md = `${d.getMonth() + 1}月${d.getDate()}日`
  return d.getFullYear() === now.getFullYear() ? md : `${d.getFullYear()}年${md}`
}

/** 画面の言葉。一部だけ差し替えるときは、`labels={{ done: 'OK' }}` のように渡す */
export type Labels = {
  // 日付
  shortDay: (iso: string) => string
  fullDay: (dayKey: string) => string
  untitled: string
  // 見る・やる
  viewLarge: string
  viewTable: string
  more: string
  stopHere: string
  cancelRun: string
  created: (day: string) => string
  last: (day: string) => string
  times: (n: number) => string
  lastMemo: (day: string) => string
  prep: string
  noSteps: string
  edit: string
  colDone: string
  colNo: string
  colStep: string
  colNote: string
  colCommand: string
  markDone: (n: number) => string
  allDone: string
  stopAt: (done: number, total: number) => string
  memoLabel: string
  memoPlaceholder: string
  finish: string
  resume: string
  editHint: string
  history: (n: number) => string
  removeRecord: string
  removeRecordConfirm: string
  did: string
  start: string
  startHint: string
  // コマンド
  copy: string
  copied: string
  copyFailed: string
  copyCommand: string
  // 一覧
  listTitle: string
  listState: string
  listSteps: string
  listLast: string
  listCount: string
  listCreated: string
  listUpdated: string
  running: (done: number, total: number) => string
  // 文章から作る
  pasteSource: string
  pasteRead: string
  pasteStepCount: (n: number) => string
  pasteTitle: string
  pasteCreated: string
  pasteEmpty: string
  pasteExample: string
  pasteCreate: string
  // 印刷
  print: string
  printOptions: string
  printSize: string
  sizeAuto: string
  sizeL: string
  sizeM: string
  sizeS: string
  optBoxes: string
  optNotes: string
  optPrep: string
  optDateLine: string
  optMemo: string
  optBinding: string
  printHint: (pages: number) => string
  sheetDate: string
  sheetMemo: string
  // 書く
  titleField: string
  titlePlaceholder: string
  createdField: string
  prepField: string
  prepPlaceholder: string
  editorHint: string
  editorCommandHint: string
  colNoteLong: string
  colCommandLong: string
  stepPlaceholder: string
  notePlaceholder: string
  notePlaceholderShort: string
  commandPlaceholder: string
  commandPlaceholderShort: string
  stepLabel: (n: number) => string
  noteLabel: (n: number) => string
  commandLabel: (n: number) => string
  moveStep: (n: number) => string
  removeStep: (n: number) => string
  addStep: string
  showCommands: string
  hideCommands: string
}

export const JA_LABELS: Labels = {
  shortDay: (iso) => shortDayJa(iso),
  fullDay: formatDay,
  untitled: '（名前なし）',
  viewLarge: '大きく',
  viewTable: '表で',
  more: 'そのほか',
  stopHere: 'ここで終える（記録する）',
  cancelRun: 'やめる（記録しない）',
  created: (day) => `作成日 ${day}`,
  last: (day) => `前回 ${day}`,
  times: (n) => `これまで ${n} 回`,
  lastMemo: (day) => `前回（${day}）の気づき`,
  prep: '用意するもの',
  noSteps: 'まだ手順がありません。1) から順に書いてください。',
  edit: '編集',
  colDone: '済',
  colNo: 'No.',
  colStep: '手順',
  colNote: '補足',
  colCommand: 'コマンド',
  markDone: (n) => `${n} 番を済みにする`,
  allDone: '全部できました',
  stopAt: (done, total) => `ここまで（${done}/${total}）で終える`,
  memoLabel: '次にやるときのための気づき（書かなくてもよい）',
  memoPlaceholder: '例: 鍵の受付は 9 時から。8) の前に、延長コードを借りる',
  finish: '終える（記録する）',
  resume: 'つづける',
  editHint: '手順そのものを直すときは、編集へ。',
  history: (n) => `これまでの記録（${n} 回）`,
  removeRecord: 'この記録を消す',
  removeRecordConfirm: 'この記録を消しますか？',
  did: '✓ できた',
  start: 'はじめる',
  startHint: '上から順に、1 つずつ',
  copy: 'コピー',
  copied: 'コピーした',
  copyFailed: 'できません',
  copyCommand: 'コマンドをコピー',
  listTitle: '題名',
  listState: '状態',
  listSteps: '手順',
  listLast: '前回',
  listCount: '回数',
  listCreated: '作成日',
  listUpdated: '直した日',
  running: (done, total) => `途中 ${done}/${total}`,
  pasteSource: '貼り付ける文章',
  pasteRead: 'こう読み取りました',
  pasteStepCount: (n) => `（手順 ${n} 個）`,
  pasteTitle: '題名',
  pasteCreated: '作成日',
  pasteEmpty: '文章を貼ると、ここに手順が並びます。',
  pasteExample: `[月のはじめ]　作成日 2026-12-08
1) 先月の家計簿をしめる
2) 通帳を記帳する
   ※ 駅前の ATM
3) 今月の予定を、手帳に写す

（コマンドは、手順の下に「$ 」で始めて書きます）`,
  pasteCreate: 'この中身で作る',
  print: '印刷する',
  printOptions: '紙の見え方',
  printSize: '文字',
  sizeAuto: '自動（1 枚に収める）',
  sizeL: '大きい',
  sizeM: 'ふつう',
  sizeS: '小さい',
  optBoxes: 'チェックの四角',
  optNotes: '補足',
  optPrep: '用意するもの',
  optDateLine: '実施日の欄',
  optMemo: '気づきの欄',
  optBinding: 'とじしろ（左を広く）',
  printHint: (pages) =>
    `A4・たて。${pages > 1 ? `${pages} 枚になります。` : '1 枚に収まります。'}印刷の画面では、用紙を A4、倍率を 100%（「ページに合わせる」ではなく）にしてください。`,
  sheetDate: '実施日　　　　　年　　　月　　　日（　　）',
  sheetMemo: '気づき（次にやるときのために）',
  titleField: '題名（どんな作業か）',
  titlePlaceholder: '例: ◯◯講座の会場の設営',
  createdField: '作成日',
  prepField: '用意するもの（持ち物など。1 行に 1 つ。無ければ空のまま）',
  prepPlaceholder: '例: 定例の書類',
  editorHint: '1 つの手順には、1 つの動作だけ。「どこで・何を・どうする」まで書くと、次に迷いません。Enter で次の手順、Tab で右の欄、↑↓ で上下の行へ。',
  editorCommandHint: 'コマンドの欄に書いたものは、見る画面でコピーのボタンが付きます。',
  colNoteLong: '補足（場所・電話番号・気をつけること）',
  colCommandLong: 'コマンド（そのまま打つ文字）',
  stepPlaceholder: '例: 1F の受付で、会場の鍵を受け取る',
  notePlaceholder: '例: 受付は 9 時から',
  notePlaceholderShort: '補足',
  commandPlaceholder: '例: ls -la',
  commandPlaceholderShort: 'コマンド',
  stepLabel: (n) => `${n} 番の手順`,
  noteLabel: (n) => `${n} 番の手順の補足`,
  commandLabel: (n) => `${n} 番の手順のコマンド`,
  moveStep: (n) => `${n} 番の手順を動かす`,
  removeStep: (n) => `${n} 番の手順を消す`,
  addStep: '＋ 手順を足す',
  showCommands: 'コマンドの欄を出す',
  hideCommands: 'コマンドの欄をしまう',
}

function shortDayEn(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const same = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('en', same ? { month: 'short', day: 'numeric' } : { year: 'numeric', month: 'short', day: 'numeric' })
}

export const EN_LABELS: Labels = {
  shortDay: shortDayEn,
  fullDay: (key) => {
    const d = new Date(`${key}T00:00:00`)
    return Number.isNaN(d.getTime()) ? key : d.toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' })
  },
  untitled: '(untitled)',
  viewLarge: 'Large',
  viewTable: 'Table',
  more: 'More',
  stopHere: 'Finish here (save a record)',
  cancelRun: 'Cancel (no record)',
  created: (day) => `Created ${day}`,
  last: (day) => `Last ${day}`,
  times: (n) => `${n} ${n === 1 ? 'time' : 'times'} so far`,
  lastMemo: (day) => `Note from last time (${day})`,
  prep: 'Things to prepare',
  noSteps: 'No steps yet. Write them in order, from 1).',
  edit: 'Edit',
  colDone: 'Done',
  colNo: 'No.',
  colStep: 'Step',
  colNote: 'Note',
  colCommand: 'Command',
  markDone: (n) => `Mark step ${n} as done`,
  allDone: 'All done',
  stopAt: (done, total) => `Finish here (${done}/${total})`,
  memoLabel: 'A note for next time (optional)',
  memoPlaceholder: 'e.g. The front desk opens at 9. Borrow an extension cord before step 8',
  finish: 'Finish (save a record)',
  resume: 'Continue',
  editHint: 'To change the steps themselves, go to Edit.',
  history: (n) => `Past records (${n})`,
  removeRecord: 'Remove this record',
  removeRecordConfirm: 'Remove this record?',
  did: '✓ Done',
  start: 'Start',
  startHint: 'From the top, one at a time',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Failed',
  copyCommand: 'Copy the command',
  listTitle: 'Title',
  listState: 'State',
  listSteps: 'Steps',
  listLast: 'Last',
  listCount: 'Times',
  listCreated: 'Created',
  listUpdated: 'Edited',
  running: (done, total) => `In progress ${done}/${total}`,
  pasteSource: 'Text to paste',
  pasteRead: 'Read as',
  pasteStepCount: (n) => ` (${n} ${n === 1 ? 'step' : 'steps'})`,
  pasteTitle: 'Title',
  pasteCreated: 'Created',
  pasteEmpty: 'Paste text, and the steps appear here.',
  pasteExample: `[Start of the month]  2026-12-08
1) Close last month's accounts
2) Update the bankbook
   * ATM by the station
3) Copy this month's plans into the planner

(Write a command under a step, starting with "$ ")`,
  pasteCreate: 'Create with this',
  print: 'Print',
  printOptions: 'Sheet options',
  printSize: 'Text',
  sizeAuto: 'Auto (fit on one sheet)',
  sizeL: 'Large',
  sizeM: 'Medium',
  sizeS: 'Small',
  optBoxes: 'Check boxes',
  optNotes: 'Notes',
  optPrep: 'Things to prepare',
  optDateLine: 'Date line',
  optMemo: 'Notes box',
  optBinding: 'Binding margin (wider left)',
  printHint: (pages) => `A4, portrait. ${pages > 1 ? `${pages} sheets.` : 'Fits on one sheet.'} In the print dialog, choose A4 paper and 100% scale (not "fit to page").`,
  sheetDate: 'Date:        /      /',
  sheetMemo: 'Notes (for next time)',
  titleField: 'Title (what is the task?)',
  titlePlaceholder: 'e.g. Setting up the room for the class',
  createdField: 'Created',
  prepField: 'Things to prepare (one per line; leave empty if none)',
  prepPlaceholder: 'e.g. The usual documents',
  editorHint: 'One action per step. Write where, what and how, so you will not have to think next time. Enter: next step. Tab: next cell. ↑↓: move between rows.',
  editorCommandHint: 'Commands get a copy button on the run screen.',
  colNoteLong: 'Note (place, phone number, cautions)',
  colCommandLong: 'Command (typed as is)',
  stepPlaceholder: 'e.g. Get the room key at the front desk on 1F',
  notePlaceholder: 'e.g. The desk opens at 9',
  notePlaceholderShort: 'Note',
  commandPlaceholder: 'e.g. ls -la',
  commandPlaceholderShort: 'Command',
  stepLabel: (n) => `Step ${n}`,
  noteLabel: (n) => `Note for step ${n}`,
  commandLabel: (n) => `Command for step ${n}`,
  moveStep: (n) => `Move step ${n}`,
  removeStep: (n) => `Remove step ${n}`,
  addStep: '+ Add a step',
  showCommands: 'Show the command column',
  hideCommands: 'Hide the command column',
}

export function mergeLabels(labels?: Partial<Labels>): Labels {
  return labels ? { ...JA_LABELS, ...labels } : JA_LABELS
}
