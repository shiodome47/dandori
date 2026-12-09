import { newId, stepsOf } from './edit'
import type { Dandori, Run, Step } from './types'

/** いま進めている途中の記録 */
export function activeRun(d: Dandori): Run | undefined {
  return d.runs.find((r) => !r.finishedAt)
}

/** 始める。もう途中のものがあれば、何もしない */
export function startRun(d: Dandori, now: Date): Dandori {
  if (activeRun(d)) return d
  return { ...d, runs: [...d.runs, { id: newId(), startedAt: now.toISOString(), done: [] }] }
}

const mapActive = (d: Dandori, f: (r: Run) => Run): Dandori => ({ ...d, runs: d.runs.map((r) => (r.finishedAt ? r : f(r))) })

/** 手順のチェックを付ける・外す（途中の記録が無ければ、何もしない） */
export function toggleStep(d: Dandori, stepId: string, now: Date): Dandori {
  return mapActive(d, (r) => ({ ...r, at: now.toISOString(), done: r.done.includes(stepId) ? r.done.filter((x) => x !== stepId) : [...r.done, stepId] }))
}

export function isDone(d: Dandori, stepId: string): boolean {
  return activeRun(d)?.done.includes(stepId) ?? false
}

/** 次にやる手順（上から見て、まだのもの）。途中でない・全部済んだときは undefined */
export function nextStep(d: Dandori): Step | undefined {
  const run = activeRun(d)
  if (!run) return undefined
  return stepsOf(d).find((s) => !run.done.includes(s.id))
}

export function progress(d: Dandori): { done: number; total: number } {
  const steps = stepsOf(d)
  const run = activeRun(d)
  return { done: run ? steps.filter((s) => run.done.includes(s.id)).length : 0, total: steps.length }
}

/** 終える。気づき（memo）を残せる */
export function finishRun(d: Dandori, now: Date, memo = ''): Dandori {
  const ids = new Set(stepsOf(d).map((s) => s.id))
  return mapActive(d, (r) => {
    const next: Run = { ...r, finishedAt: now.toISOString(), done: r.done.filter((x) => ids.has(x)), total: ids.size }
    if (memo.trim()) next.memo = memo.trim()
    return next
  })
}

const forget = (d: Dandori, ids: string[]): Dandori =>
  ids.length ? { ...d, runs: d.runs.filter((r) => !ids.includes(r.id)), removedRuns: [...(d.removedRuns ?? []), ...ids] } : d

/** 途中のものを、記録せずにやめる */
export function cancelRun(d: Dandori): Dandori {
  return forget(d, d.runs.filter((r) => !r.finishedAt).map((r) => r.id))
}

export function removeRun(d: Dandori, runId: string): Dandori {
  return forget(d, d.runs.some((r) => r.id === runId) ? [runId] : [])
}

/** 終えた記録を、新しい順に */
export function history(d: Dandori): Run[] {
  return d.runs.filter((r) => r.finishedAt).sort((a, b) => (a.finishedAt! < b.finishedAt! ? 1 : -1))
}

/** いちばん新しい気づき（前にやったときに残したもの） */
export function lastMemo(d: Dandori): { memo: string; finishedAt: string } | undefined {
  const r = history(d).find((x) => x.memo)
  return r ? { memo: r.memo!, finishedAt: r.finishedAt! } : undefined
}
