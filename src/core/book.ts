import { isBlank, newId } from './edit'
import type { Book, Dandori, Run, Step } from './types'

export function emptyBook(): Book {
  return { version: 1, items: [] }
}

export function getItem(book: Book, id: string): Dandori | undefined {
  return book.items.find((d) => d.id === id)
}

/** 一覧のいちばん上（左上）に足す */
export function addItem(book: Book, d: Dandori): Book {
  const top = book.items.reduce((m, x) => Math.min(m, x.order), 1)
  return { ...book, items: [...book.items, { ...d, order: top - 1, column: 0 }] }
}

export function replaceItem(book: Book, d: Dandori): Book {
  return { ...book, items: book.items.map((x) => (x.id === d.id ? d : x)) }
}

/** 消す。消した印を残す（ほかの端末と合わせるとき、戻ってこないように） */
export function removeItem(book: Book, id: string, now: Date): Book {
  if (!getItem(book, id)) return book
  return { ...book, items: book.items.filter((x) => x.id !== id), deleted: { ...book.deleted, [id]: now.toISOString() } }
}

/** 複製する（記録は写さない）。できたものも返す */
export function duplicateItem(book: Book, id: string, now: Date, suffix = ' のコピー'): { book: Book; item?: Dandori } {
  const src = getItem(book, id)
  if (!src) return { book }
  const { prep } = src
  const item: Dandori = {
    id: newId(),
    title: src.title + suffix,
    createdAt: src.createdAt,
    updatedAt: now.toISOString(),
    ...(prep ? { prep } : {}),
    steps: src.steps.map((s) => ({ ...s, id: newId() })),
    runs: [],
    order: 0,
  }
  const next = addItem(book, item)
  return { book: next, item: getItem(next, item.id) }
}

/** 一覧で動かしたあとの、列と順番を当てる */
export function placeItems(book: Book, places: { id: string; column?: number; order: number }[]): Book {
  const by = new Map(places.map((p) => [p.id, p]))
  return {
    ...book,
    items: book.items.map((d) => {
      const p = by.get(d.id)
      if (!p) return d
      const { column: _c, ...rest } = d
      return { ...rest, order: p.order, ...(p.column === undefined ? {} : { column: p.column }) }
    }),
  }
}

/** 何も書いていない作りかけを捨てる（keepId は残す） */
export function pruneBlank(book: Book, keepId?: string): Book {
  const items = book.items.filter((d) => d.id === keepId || !isBlank(d))
  return items.length === book.items.length ? book : { ...book, items }
}

/** 題名・手順・補足・コマンド・用意するものから探す（空白で区切った言葉を、全部ふくむもの） */
export function searchItems(book: Book, query: string): Dandori[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return book.items
  return book.items.filter((d) => {
    const hay = [d.title, d.prep ?? '', ...d.steps.flatMap((s) => [s.text, s.note ?? '', s.cmd ?? ''])].join('\n').toLowerCase()
    return words.every((w) => hay.includes(w))
  })
}

/** 一覧を並べる項目。title 題名・steps 手順の数・last 前にやった日・count やった回数・created 作成日・updated 直した日 */
export type SortKey = 'title' | 'steps' | 'last' | 'count' | 'created' | 'updated'

/** 一覧を並べ替える（元の並びは変えない）。前にやった日は、やったことの無いものを、いつも下に */
export function sortItems(items: Dandori[], key: SortKey, desc: boolean): Dandori[] {
  const last = (d: Dandori) => d.runs.reduce((m, r) => (r.finishedAt && r.finishedAt > m ? r.finishedAt : m), '')
  const count = (d: Dandori) => d.runs.filter((r) => r.finishedAt).length
  const steps = (d: Dandori) => d.steps.filter((s) => s.text.trim() !== '').length
  const sign = desc ? -1 : 1
  const cmp = (a: Dandori, b: Dandori): number => {
    switch (key) {
      case 'title':
        return sign * a.title.localeCompare(b.title, 'ja')
      case 'steps':
        return sign * (steps(a) - steps(b))
      case 'count':
        return sign * (count(a) - count(b))
      case 'created':
        return sign * a.createdAt.localeCompare(b.createdAt)
      case 'updated':
        return sign * a.updatedAt.localeCompare(b.updatedAt)
      case 'last': {
        const x = last(a)
        const y = last(b)
        if (!x || !y) return x ? -1 : y ? 1 : 0
        return sign * x.localeCompare(y)
      }
    }
  }
  // 同じなら、直した日の新しい順
  return [...items].sort((a, b) => cmp(a, b) || b.updatedAt.localeCompare(a.updatedAt))
}

// ---------- 書き出しと読み込み ----------

const str = (v: unknown): v is string => typeof v === 'string'

function readStep(v: unknown): Step | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  if (!str(o.text)) return null
  const s: Step = { id: str(o.id) && o.id ? o.id : newId(), text: o.text }
  if (str(o.note) && o.note) s.note = o.note
  if (str(o.cmd) && o.cmd) s.cmd = o.cmd
  return s
}

function readRun(v: unknown): Run | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  if (!str(o.startedAt)) return null
  const r: Run = { id: str(o.id) && o.id ? o.id : newId(), startedAt: o.startedAt, done: Array.isArray(o.done) ? o.done.filter(str) : [] }
  if (str(o.finishedAt)) r.finishedAt = o.finishedAt
  if (typeof o.total === 'number') r.total = o.total
  if (str(o.memo) && o.memo) r.memo = o.memo
  if (str(o.at)) r.at = o.at
  return r
}

function readItem(v: unknown): Dandori | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  if (!str(o.id) || !o.id || !str(o.title)) return null
  const d: Dandori = {
    id: o.id,
    title: o.title,
    createdAt: str(o.createdAt) && /^\d{4}-\d{2}-\d{2}$/.test(o.createdAt) ? o.createdAt : '1970-01-01',
    updatedAt: str(o.updatedAt) ? o.updatedAt : new Date(0).toISOString(),
    steps: (Array.isArray(o.steps) ? o.steps : []).map(readStep).filter((s): s is Step => s !== null),
    runs: (Array.isArray(o.runs) ? o.runs : []).map(readRun).filter((r): r is Run => r !== null),
    order: typeof o.order === 'number' && Number.isFinite(o.order) ? o.order : 0,
  }
  if (str(o.prep) && o.prep) d.prep = o.prep
  if (typeof o.column === 'number' && Number.isFinite(o.column)) d.column = o.column
  if (Array.isArray(o.removedRuns) && o.removedRuns.length) d.removedRuns = [...new Set(o.removedRuns.filter(str))]
  if (d.removedRuns) d.runs = d.runs.filter((r) => !d.removedRuns!.includes(r.id))
  // 途中の記録は 1 つまで
  let open = false
  d.runs = d.runs.filter((r) => r.finishedAt || (!open && (open = true)))
  return d
}

/** 保存したもの・書き出したファイルを読む。読めなければ null */
export function parseBook(json: string): Book | null {
  try {
    return readBook(JSON.parse(json))
  } catch {
    return null
  }
}

/** JSON から読んだ値を、帳面に。形が違えば null（読めない項目は捨てる） */
export function readBook(v: unknown): Book | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  if (!Array.isArray(o.items)) return null
  const seen = new Set<string>()
  const out: Dandori[] = []
  for (const it of o.items) {
    const d = readItem(it)
    if (d && !seen.has(d.id)) {
      seen.add(d.id)
      out.push(d)
    }
  }
  const book: Book = { version: 1, items: out }
  if (o.deleted && typeof o.deleted === 'object') {
    const deleted: Record<string, string> = {}
    for (const [id, at] of Object.entries(o.deleted as Record<string, unknown>)) if (str(at)) deleted[id] = at
    if (Object.keys(deleted).length) book.deleted = deleted
  }
  return book
}

export function exportBook(book: Book): string {
  return JSON.stringify(book, null, 2)
}

/**
 * 控えのファイルから読み込んだものを、今のものに足す。今のものは消さない。
 * 同じもの（id が同じ）は、中身を新しく直したほうを残し、やった記録は両方を合わせる。
 * 前に消したものがファイルにあれば、戻す（消した印を外し、直した日時を今にする）。
 */
export function importBook(book: Book, incoming: Book, now: Date): { book: Book; added: number; updated: number } {
  let added = 0
  let updated = 0
  let next = book
  for (const inc of incoming.items) {
    const cur = getItem(next, inc.id)
    if (!cur) {
      const wasDeleted = next.deleted?.[inc.id] !== undefined
      if (wasDeleted) {
        const { [inc.id]: _gone, ...deleted } = next.deleted!
        next = { ...next, deleted }
      }
      next = addItem(next, wasDeleted ? { ...inc, updatedAt: now.toISOString() } : inc)
      added++
      continue
    }
    const merged = mergeItem(cur, inc)
    if (JSON.stringify(merged) === JSON.stringify(cur)) continue
    next = replaceItem(next, merged)
    updated++
  }
  return { book: next, added, updated }
}

// ---------- 2 つの端末の中身を合わせる（同期） ----------

const runTime = (r: Run) => r.at ?? r.startedAt

/** 同じだんどりの、こちら（mine）とあちら（theirs）を合わせる。並びは、こちらのまま */
export function mergeItem(mine: Dandori, theirs: Dandori): Dandori {
  const base = theirs.updatedAt > mine.updatedAt ? theirs : mine
  const removed = new Set([...(mine.removedRuns ?? []), ...(theirs.removedRuns ?? [])])
  const byId = new Map<string, Run>()
  for (const r of [...mine.runs, ...theirs.runs]) {
    if (removed.has(r.id)) continue
    const had = byId.get(r.id)
    // 同じ記録なら、終えたほう。どちらも途中なら、あとで触ったほう
    if (!had || (!had.finishedAt && (r.finishedAt || runTime(r) > runTime(had)))) byId.set(r.id, r)
  }
  const all = [...byId.values()]
  const open = all.filter((r) => !r.finishedAt).sort((a, b) => (runTime(a) < runTime(b) ? 1 : -1))[0]
  const runs = all.filter((r) => r.finishedAt || r === open).sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1))
  const { removedRuns: _r, column: _c, ...rest } = base
  return {
    ...rest,
    runs,
    ...(removed.size ? { removedRuns: [...removed] } : {}),
    order: mine.order,
    ...(mine.column === undefined ? {} : { column: mine.column }),
  }
}

/**
 * 2 つの帳面を合わせる。片方にしか無いものは残る。同じものは、中身を新しく直したほうを残し、やった記録は両方を合わせる。
 * 消したものは、消したあとに直されていなければ、消えたまま。
 */
export function mergeBooks(mine: Book, theirs: Book): Book {
  const deleted: Record<string, string> = { ...theirs.deleted }
  for (const [id, at] of Object.entries(mine.deleted ?? {})) if (!(deleted[id] > at)) deleted[id] = at
  const items: Dandori[] = []
  const other = new Map(theirs.items.map((d) => [d.id, d]))
  const keep = (d: Dandori) => !(deleted[d.id] >= d.updatedAt)
  for (const d of mine.items) {
    const t = other.get(d.id)
    other.delete(d.id)
    const m = t ? mergeItem(d, t) : d
    if (keep(m)) items.push(m)
  }
  let out: Book = { version: 1, items }
  // あちらにしか無いものは、一覧のいちばん上に足す
  for (const d of other.values()) if (keep(d)) out = addItem(out, d)
  for (const d of out.items) delete deleted[d.id]
  return Object.keys(deleted).length ? { ...out, deleted } : out
}
