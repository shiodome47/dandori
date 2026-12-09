import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { prepItems, stepsOf, type Dandori } from '../core'
import { mergeLabels, type Labels } from './labels'
import { Root, type Theme } from './shared'

/** 紙の見え方 */
export type PrintOptions = {
  /** 文字の大きさ。auto は、1 枚に収まるいちばん大きい文字 */
  size: 'auto' | 'l' | 'm' | 's'
  /** チェックの四角 */
  boxes: boolean
  /** 補足 */
  notes: boolean
  /** 用意するもの */
  prep: boolean
  /** 実施日を書く欄 */
  dateLine: boolean
  /** 気づきを書く欄 */
  memo: boolean
  /** とじしろ（左を広く。穴をあけてとじるとき） */
  binding: boolean
}

export const DEFAULT_PRINT_OPTIONS: PrintOptions = { size: 'auto', boxes: true, notes: true, prep: true, dateLine: true, memo: true, binding: true }

const FLAGS = ['boxes', 'notes', 'prep', 'dateLine', 'memo', 'binding'] as const

/** 保存してあった設定を読む（形の違うところは、はじめの値に） */
export function readPrintOptions(v: unknown): PrintOptions {
  const out = { ...DEFAULT_PRINT_OPTIONS }
  if (!v || typeof v !== 'object') return out
  const o = v as Partial<PrintOptions>
  if (o.size === 'auto' || o.size === 'l' || o.size === 'm' || o.size === 's') out.size = o.size
  for (const k of FLAGS) if (typeof o[k] === 'boolean') out[k] = o[k]
  return out
}

// A4（210 × 297mm）。まわりの余白は 12mm
const PAGE_W = 210
const PAGE_H = 297
const MARGIN = 12
/** 1 枚に収めるときに試す、文字の大きさ（pt）。大きいほうから */
const AUTO_SIZES = [16, 15, 14, 13, 12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5, 8]
const FIXED = { l: 14, m: 11.5, s: 9.5 }

export type DandoriPrintProps = {
  dandori: Dandori
  /** 紙の見え方。渡さなければ、部品が覚える（はじめは defaultOptions） */
  options?: PrintOptions
  defaultOptions?: PrintOptions
  onOptionsChange?: (options: PrintOptions) => void
  /** 上の段の左（「もどる」など） */
  leading?: ReactNode
  labels?: Partial<Labels>
  theme?: Theme
  className?: string
}

/**
 * A4 の紙に印刷する。画面には、紙の見本を出す。
 * 印刷のあいだは、紙だけを出す（アプリのほかの画面は、部品が隠す）
 */
export function DandoriPrint(props: DandoriPrintProps) {
  const { dandori: d } = props
  const L = mergeLabels(props.labels)
  const [own, setOwn] = useState(props.defaultOptions ?? DEFAULT_PRINT_OPTIONS)
  const opt = props.options ?? own
  const [pt, setPt] = useState(11.5)
  const [pages, setPages] = useState(1)
  const [scale, setScale] = useState(1)
  const [mounted, setMounted] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const ruler = useRef<HTMLDivElement>(null)
  const prep = prepItems(d)

  const set = (patch: Partial<PrintOptions>) => {
    const next = { ...opt, ...patch }
    setOwn(next)
    props.onOptionsChange?.(next)
  }

  useEffect(() => setMounted(true), [])

  // 文字の大きさを決める（1 枚に収まる、いちばん大きい文字）・何枚になるかを数える
  useLayoutEffect(() => {
    const el = body.current
    const r = ruler.current
    if (!el || !r) return
    const mm = r.getBoundingClientRect().height / 100
    if (!mm) return
    const room = (PAGE_H - MARGIN * 2 - 2) * mm
    let size = opt.size === 'auto' ? AUTO_SIZES[AUTO_SIZES.length - 1] : FIXED[opt.size]
    if (opt.size === 'auto') {
      for (const s of AUTO_SIZES) {
        el.style.fontSize = `${s}pt`
        if (el.offsetHeight <= room) {
          size = s
          break
        }
      }
      // いちばん小さくしても 1 枚に収まらないなら、読みやすい大きさで 2 枚以上に
      el.style.fontSize = `${size}pt`
      if (el.offsetHeight > room) size = 10.5
    }
    el.style.fontSize = `${size}pt`
    setPt(size)
    setPages(Math.max(1, Math.ceil(el.offsetHeight / room)))
  }, [d, opt])

  // 画面がせまいときは、紙を縮めて見せる
  useEffect(() => {
    const fit = () => {
      const w = wrap.current?.clientWidth
      const mm = (ruler.current?.getBoundingClientRect().height ?? 0) / 100
      if (w && mm) setScale(Math.min(1, w / (PAGE_W * mm)))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  const check = (key: (typeof FLAGS)[number], label: string) => (
    <label className="dd-check">
      <input type="checkbox" checked={opt[key]} onChange={(e) => set({ [key]: e.target.checked })} /> {label}
    </label>
  )

  return (
    <Root theme={props.theme} className={`dd-print${props.className ? ` ${props.className}` : ''}`}>
      <div className="dd-top">
        <div className="dd-top-lead">{props.leading}</div>
        <button type="button" className="dd-btn dd-primary" onClick={() => window.print()}>
          {L.print}
        </button>
      </div>
      <fieldset className="dd-print-options">
        <legend>{L.printOptions}</legend>
        <label className="dd-check">
          {L.printSize}
          <select value={opt.size} onChange={(e) => set({ size: e.target.value as PrintOptions['size'] })}>
            <option value="auto">{L.sizeAuto}</option>
            <option value="l">{L.sizeL}</option>
            <option value="m">{L.sizeM}</option>
            <option value="s">{L.sizeS}</option>
          </select>
        </label>
        {check('boxes', L.optBoxes)}
        {check('notes', L.optNotes)}
        {prep.length > 0 && check('prep', L.optPrep)}
        {check('dateLine', L.optDateLine)}
        {check('memo', L.optMemo)}
        {check('binding', L.optBinding)}
      </fieldset>
      <p className="dd-hint">{L.printHint(pages)}</p>

      <div className="dd-ruler" ref={ruler} aria-hidden="true" />
      <div className="dd-sheet-wrap" ref={wrap}>
        <div className="dd-sheet-scale" style={{ transform: `scale(${scale})`, marginBottom: `calc(${PAGE_H}mm * ${pages} * ${scale - 1})` }}>
          <div className="dd-sheet" data-binding={opt.binding ? '' : undefined} style={{ minHeight: `${PAGE_H * pages}mm` }}>
            <div className="dd-sheet-body" ref={body} style={{ fontSize: `${pt}pt` }}>
              <SheetBody d={d} opt={opt} L={L} />
            </div>
          </div>
        </div>
      </div>

      {/* 印刷のあいだだけ出る紙。body のすぐ下に置き、ほかのものを全部隠す（アプリの帯やメニューが、紙に入らないように） */}
      {mounted &&
        createPortal(
          <div className="dandori dd-print-root">
            <style>{`@page { size: A4 portrait; margin: ${MARGIN}mm; }`}</style>
            <div className="dd-sheet" data-binding={opt.binding ? '' : undefined}>
              <div className="dd-sheet-body" style={{ fontSize: `${pt}pt` }}>
                <SheetBody d={d} opt={opt} L={L} />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </Root>
  )
}

function SheetBody({ d, opt, L }: { d: Dandori; opt: PrintOptions; L: Labels }) {
  const steps = stepsOf(d)
  const prep = prepItems(d)
  // 補足の列は、補足が 1 つでもあるときだけ（無ければ、手順の列を広く）
  const showNotes = opt.notes && steps.some((x) => x.note)
  return (
    <>
      <header className="dd-sh-head">
        <h1>{d.title || L.untitled}</h1>
        <p>{L.created(L.fullDay(d.createdAt))}</p>
      </header>
      {opt.dateLine && <p className="dd-sh-date">{L.sheetDate}</p>}
      {opt.prep && prep.length > 0 && (
        <section className="dd-sh-prep">
          <h2>{L.prep}</h2>
          <ul>
            {prep.map((x, i) => (
              <li key={i}>
                {opt.boxes && <span className="dd-box" />}
                {x}
              </li>
            ))}
          </ul>
        </section>
      )}
      <table className="dd-sh-table">
        <thead>
          <tr>
            {opt.boxes && <th className="dd-c-check">{L.colDone}</th>}
            <th className="dd-c-num">{L.colNo}</th>
            <th>{L.colStep}</th>
            {showNotes && <th className="dd-c-note">{L.colNote}</th>}
          </tr>
        </thead>
        <tbody>
          {steps.map((s, i) => (
            <tr key={s.id}>
              {opt.boxes && (
                <td className="dd-c-check">
                  <span className="dd-box" />
                </td>
              )}
              <td className="dd-c-num">{i + 1}</td>
              <td className="dd-c-text">
                {s.text}
                {s.cmd && <code className="dd-sh-cmd">{s.cmd}</code>}
              </td>
              {showNotes && <td className="dd-c-note">{s.note}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {opt.memo && (
        <section className="dd-sh-memo">
          <h2>{L.sheetMemo}</h2>
          <div className="dd-line" />
          <div className="dd-line" />
        </section>
      )}
    </>
  )
}
