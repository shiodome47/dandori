/** 手順の 1 つ。1 つの手順は、1 つの動作 */
export type Step = {
  id: string
  text: string
  /** 補足（場所・電話番号・気をつけることなど） */
  note?: string
  /** コマンド（そのまま打つ文字。何行でもよい）。画面では、コピーのボタンが付く */
  cmd?: string
}

/** 1 回やった記録。終えていないもの（finishedAt が無い）は、いま進めている途中 */
export type Run = {
  id: string
  /** 始めた日時（ISO） */
  startedAt: string
  /** 終えた日時（ISO） */
  finishedAt?: string
  /** 済ませた手順の id */
  done: string[]
  /** 終えたときの、手順の数（あとで手順を直しても、記録は変わらないように） */
  total?: number
  /** 次にやるときのための気づき */
  memo?: string
  /** 最後にチェックを付けた・外した日時（ISO）。2 つの端末で途中のものがあるとき、新しいほうを残すため */
  at?: string
}

/** だんどり（手順書）1 つ */
export type Dandori = {
  id: string
  title: string
  /** 作成日（YYYY-MM-DD） */
  createdAt: string
  /** 中身を直した日時（ISO）。チェックでは変わらない */
  updatedAt: string
  /** 用意するもの（持ち物など。1 行に 1 つ） */
  prep?: string
  steps: Step[]
  runs: Run[]
  /** 消した・やめた記録の id（ほかの端末と合わせるとき、戻ってこないように） */
  removedRuns?: string[]
  /** 一覧での並び（linkshelf の CardBoard と同じ形） */
  order: number
  column?: number
}

export type Book = {
  version: 1
  items: Dandori[]
  /** 消しただんどりの id と、消した日時（ISO）。ほかの端末と合わせるとき、戻ってこないように */
  deleted?: Record<string, string>
}
