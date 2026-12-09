import { dayKey, formatDay, prepItems, stepsOf, type Draft } from './edit'
import type { Dandori } from './types'

/** 全角の数字を半角に */
const half = (s: string) => s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))

const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'

/** 行のはじめの番号・記号（1) 1. １） (1) ① ・ - □ など） */
const NUMBER = new RegExp(`^(?:[(（]?[0-9０-９]{1,3}\\s*[)）.．、:：]|[${CIRCLED}]|[・\\-*●○◯□☐✓✔])\\s*`)

/** 行のはじめの番号・記号を取る。番号が無ければ null */
export function stripNumber(line: string): string | null {
  const t = line.trim()
  const m = NUMBER.exec(t)
  return m ? t.slice(m[0].length).trim() : null
}

const DATE = /(?:作成日?\s*[:：]?\s*)?(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?/

const PREP = /^(?:用意するもの|持ち物|持ちもの|準備するもの|いるもの)\s*[:：]?\s*(.*)$/

/**
 * 文章から、だんどりの下書きを作る。
 *
 *   [タイトル]　作成日 2026-12-08
 *   1) …
 *   2) …
 *     $ コマンド（$ で始まる行は、前の手順のコマンドになる）
 *     ※ 補足（番号の無い行は、前の手順の補足になる）
 */
export function parseText(text: string, now: Date): Draft {
  const lines = text.replace(/\r/g, '').split('\n')
  let title = ''
  let createdAt = dayKey(now)
  const prep: string[] = []
  const steps: { text: string; note?: string; cmd?: string }[] = []
  let inPrep = false
  let seenTitle = false
  const numbered = lines.some((l) => stripNumber(l) !== null)

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const body = stripNumber(line)

    if (!seenTitle && steps.length === 0 && (body === null || !numbered)) {
      seenTitle = true
      const h = half(line)
      const m = DATE.exec(h)
      let t = h
      if (m) {
        const p = (n: string) => n.padStart(2, '0')
        createdAt = `${m[1]}-${p(m[2])}-${p(m[3])}`
        t = h.replace(m[0], '')
      }
      t = t.replace(/作成日?\s*[:：]?\s*$/, '').trim()
      const b = /^[\[［【「『](.*?)[\]］】」』]\s*$/.exec(t)
      title = (b ? b[1] : t).replace(/^[#＃]+\s*/, '').trim()
      continue
    }

    const p = steps.length === 0 ? PREP.exec(line) : null
    if (p) {
      inPrep = true
      if (p[1]) prep.push(...p[1].split(/[、,]/).map((s) => s.trim()).filter(Boolean))
      continue
    }
    if (inPrep && steps.length === 0 && body !== null && /^[・\-*●○◯□☐]/.test(line)) {
      prep.push(body)
      continue
    }

    // $ で始まる行は、前の手順のコマンド（行のはじめの「$ 」だけを取る。中の空白は、そのまま）
    const c = steps.length ? /^[$＄](?:[ \t　](.*))?$/.exec(raw.trimStart().replace(/\s+$/, '')) : null
    if (c) {
      const last = steps[steps.length - 1]
      const cmd = c[1] ?? ''
      last.cmd = last.cmd === undefined ? cmd : `${last.cmd}\n${cmd}`
      continue
    }

    if (body !== null || !numbered) {
      inPrep = false
      const t = body ?? line
      if (t) steps.push({ text: t })
      continue
    }
    // 番号の無い行
    if (inPrep && steps.length === 0) {
      prep.push(line)
    } else if (steps.length) {
      const last = steps[steps.length - 1]
      const note = line.replace(/^[※→＊]\s*/, '')
      last.note = last.note ? `${last.note}\n${note}` : note
    }
  }
  for (const s of steps) if (s.cmd !== undefined && !s.cmd.trim()) delete s.cmd
  return { title, createdAt, ...(prep.length ? { prep: prep.join('\n') } : {}), steps }
}

/** 貼り付けた何行かを、手順の文に（番号・記号を取る。空の行は捨てる） */
export function linesToSteps(text: string): string[] {
  return text
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => stripNumber(l) ?? l.trim())
    .filter(Boolean)
}

/** だんどりを、文章に（parseText で読み戻せる形） */
export function formatText(d: Dandori): string {
  const out = [`[${d.title || '名前なし'}]　作成日 ${formatDay(d.createdAt)}`]
  const prep = prepItems(d)
  if (prep.length) out.push(`用意するもの: ${prep.join('、')}`)
  stepsOf(d).forEach((s, i) => {
    out.push(`${i + 1}) ${s.text.trim()}`)
    if (s.cmd) for (const c of s.cmd.split('\n')) out.push(`   $ ${c}`.trimEnd())
    if (s.note) for (const n of s.note.split('\n')) if (n.trim()) out.push(`   ※ ${n.trim()}`)
  })
  return out.join('\n') + '\n'
}

/** 文の一部。url があれば、そこはリンク */
export type TextPart = { text: string; url?: string }

const URL_RE = /https?:\/\/[!-~]+/g
const TAIL = /[.,;:!?'"]$/
const PAIRS: Record<string, string> = { ')': '(', ']': '[', '}': '{', '>': '<' }

/**
 * 文の中の URL（http:// と https:// で始まるもの）を見つけて、文を分ける。
 * 日本語の文字やすき間で、URL は終わる。終わりの「.」「,」や、相手のいない「)」は、URL に入れない。
 */
export function splitLinks(text: string): TextPart[] {
  const out: TextPart[] = []
  let at = 0
  for (const m of text.matchAll(URL_RE)) {
    let url = m[0]
    for (;;) {
      const last = url[url.length - 1]
      const open = PAIRS[last]
      if (TAIL.test(url)) url = url.slice(0, -1)
      else if (open && url.split(last).length > url.split(open).length) url = url.slice(0, -1)
      else break
    }
    if (!/^https?:\/\/[^/?#]/.test(url)) continue
    const start = m.index!
    if (start > at) out.push({ text: text.slice(at, start) })
    out.push({ text: url, url })
    at = start + url.length
  }
  if (at < text.length || out.length === 0) out.push({ text: text.slice(at) })
  return out
}
