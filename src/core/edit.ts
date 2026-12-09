import type { Dandori, Step } from './types'

export function newId(): string {
  return crypto.randomUUID()
}

/** その日の YYYY-MM-DD（端末の時刻で） */
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 2026-12-08 → 2026年12月8日。読めない形は、そのまま返す */
export function formatDay(key: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(key)
  return m ? `${m[1]}年${Number(m[2])}月${Number(m[3])}日` : key
}

export type Draft = { title?: string; createdAt?: string; prep?: string; steps?: { text: string; note?: string; cmd?: string }[] }

export function newDandori(now: Date, draft: Draft = {}): Dandori {
  return {
    id: newId(),
    title: draft.title ?? '',
    createdAt: draft.createdAt ?? dayKey(now),
    updatedAt: now.toISOString(),
    ...(draft.prep ? { prep: draft.prep } : {}),
    steps: (draft.steps ?? []).map((s) => ({ id: newId(), text: s.text, ...(s.note ? { note: s.note } : {}), ...(s.cmd ? { cmd: s.cmd } : {}) })),
    runs: [],
    order: 0,
  }
}

const touch = (d: Dandori, now: Date): Dandori => ({ ...d, updatedAt: now.toISOString() })

export function setTitle(d: Dandori, title: string, now: Date): Dandori {
  return touch({ ...d, title }, now)
}

export function setCreatedAt(d: Dandori, createdAt: string, now: Date): Dandori {
  return /^\d{4}-\d{2}-\d{2}$/.test(createdAt) ? touch({ ...d, createdAt }, now) : d
}

export function setPrep(d: Dandori, prep: string, now: Date): Dandori {
  const { prep: _old, ...rest } = d
  return touch(prep.trim() ? { ...rest, prep } : rest, now)
}

/** 手順を足す。afterId の次に（無ければ、いちばん下に）。足した手順も返す */
export function addStep(d: Dandori, now: Date, afterId?: string, text = ''): { dandori: Dandori; step: Step } {
  const step: Step = { id: newId(), text }
  const at = afterId ? d.steps.findIndex((s) => s.id === afterId) : -1
  const steps = at < 0 ? [...d.steps, step] : [...d.steps.slice(0, at + 1), step, ...d.steps.slice(at + 1)]
  return { dandori: touch({ ...d, steps }, now), step }
}

/** いくつかの手順を、afterId の次にまとめて足す（貼り付けたとき） */
export function addSteps(d: Dandori, now: Date, afterId: string | undefined, texts: string[]): { dandori: Dandori; steps: Step[] } {
  const added: Step[] = texts.map((text) => ({ id: newId(), text }))
  const at = afterId ? d.steps.findIndex((s) => s.id === afterId) : -1
  const steps = at < 0 ? [...d.steps, ...added] : [...d.steps.slice(0, at + 1), ...added, ...d.steps.slice(at + 1)]
  return { dandori: touch({ ...d, steps }, now), steps: added }
}

/** 手順の文・補足・コマンドを直す。補足・コマンドを空（''）にすると、それが消える */
export function updateStep(d: Dandori, id: string, patch: { text?: string; note?: string; cmd?: string }, now: Date): Dandori {
  const steps = d.steps.map((s) => {
    if (s.id !== id) return s
    const next: Step = { id: s.id, text: patch.text ?? s.text }
    const note = patch.note === undefined ? s.note : patch.note
    if (note) next.note = note
    const cmd = patch.cmd === undefined ? s.cmd : patch.cmd
    if (cmd) next.cmd = cmd
    return next
  })
  return touch({ ...d, steps }, now)
}

export function removeStep(d: Dandori, id: string, now: Date): Dandori {
  return touch(
    {
      ...d,
      steps: d.steps.filter((s) => s.id !== id),
      runs: d.runs.map((r) => (r.finishedAt ? r : { ...r, done: r.done.filter((x) => x !== id) })),
    },
    now,
  )
}

/** 手順を、to 番目（0 から）へ移す */
export function moveStep(d: Dandori, id: string, to: number, now: Date): Dandori {
  const from = d.steps.findIndex((s) => s.id === id)
  if (from < 0) return d
  const steps = d.steps.filter((s) => s.id !== id)
  const at = Math.max(0, Math.min(steps.length, to))
  steps.splice(at, 0, d.steps[from])
  return touch({ ...d, steps }, now)
}

/** 中身が書いてある手順だけ（見る・やる・印刷で使う） */
export function stepsOf(d: Dandori): Step[] {
  return d.steps.filter((s) => s.text.trim() !== '')
}

/** 用意するものを、1 行ずつに */
export function prepItems(d: Dandori): string[] {
  return (d.prep ?? '')
    .split('\n')
    .map((s) => s.replace(/^[\s・\-*□☐]+/, '').trim())
    .filter(Boolean)
}

/** 何も書いていない（作りかけで置いたままの）もの */
export function isBlank(d: Dandori): boolean {
  return d.title.trim() === '' && stepsOf(d).length === 0 && !d.prep?.trim() && d.runs.length === 0
}
