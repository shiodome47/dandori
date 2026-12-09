import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  activeRun, cancelRun, dayKey, finishRun, history, isDone, lastMemo, nextStep, prepItems, progress, removeRun, startRun, stepsOf,
  toggleStep, type Dandori,
} from '../core'
import { CommandBox } from './Command'
import { mergeLabels, type Labels } from './labels'
import { LinkedText, Root, useChange, type Theme } from './shared'

/** 手順の見せ方。table は、表のように詰めて並べる。large は、1 つずつ大きく */
export type RunView = 'table' | 'large'

export type RunMenuItem = { label: string; onSelect: () => void; danger?: boolean }

export type DandoriRunProps = {
  dandori: Dandori
  /** 直したあとのだんどりを受け取る（保存はアプリ） */
  onChange: (next: Dandori) => void
  /** 見せ方。渡さなければ、部品が覚える（はじめは defaultView） */
  view?: RunView
  defaultView?: RunView
  onViewChange?: (view: RunView) => void
  /** 上の段の左（「もどる」など） */
  leading?: ReactNode
  /** 上の段の右に足すもの（「編集」「印刷」のボタンなど） */
  toolbar?: ReactNode
  /** 「…」のメニューに足す項目（複製・消す、など。帳面の操作はアプリが受け持つ） */
  menuItems?: RunMenuItem[]
  /** 渡すと、手順が無いとき・終えるときに「編集」へのボタンが出る */
  onEdit?: () => void
  /** 終えて、記録が残ったとき */
  onFinish?: (next: Dandori) => void
  /** 下の「できた」の帯。fixed は画面の下に固定、sticky は部品の下の端に張り付く、none は出さない */
  bar?: 'fixed' | 'sticky' | 'none'
  /** 題名と日付の行を出すか（アプリが自分で出すなら false） */
  showTitle?: boolean
  labels?: Partial<Labels>
  theme?: Theme
  /** いまの時刻（テストのとき） */
  now?: () => Date
  className?: string
}

/** 見る・やる。上から順に「できた」を押していく */
export function DandoriRun(props: DandoriRunProps) {
  const { dandori: d, onEdit, bar = 'fixed', showTitle = true } = props
  const L = mergeLabels(props.labels)
  const now = props.now ?? (() => new Date())
  const change = useChange(d, props.onChange)

  const steps = stepsOf(d)
  const run = activeRun(d)
  const next = nextStep(d)
  const p = progress(d)
  const allDone = !!run && p.total > 0 && p.done === p.total
  const memo = lastMemo(d)
  const past = history(d)
  const prep = prepItems(d)
  const hasNotes = steps.some((s) => s.note)

  const [menu, setMenu] = useState(false)
  const [ownView, setOwnView] = useState<RunView>(props.defaultView ?? 'table')
  const view = props.view ?? ownView
  const switchView = () => {
    const to: RunView = view === 'table' ? 'large' : 'table'
    setOwnView(to)
    props.onViewChange?.(to)
  }
  const [note, setNote] = useState('')
  const [partial, setPartial] = useState(false)
  const nextRef = useRef<HTMLLIElement & HTMLTableRowElement>(null)
  const finishRef = useRef<HTMLElement>(null)
  const noteId = useId()

  // 次の手順を、画面のまん中あたりへ
  useEffect(() => {
    if (next) nextRef.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }, [next?.id])
  useEffect(() => {
    if (allDone || partial) finishRef.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }, [allDone, partial])

  const toggle = (id: string) => change((x) => toggleStep(startRun(x, now()), id, now()))
  const finish = () => {
    const done = change((x) => finishRun(x, now(), note))
    setNote('')
    setPartial(false)
    props.onFinish?.(done)
  }

  const items: RunMenuItem[] = []
  if (run && !allDone && p.done > 0) items.push({ label: L.stopHere, onSelect: () => setPartial(true) })
  if (run)
    items.push({
      label: L.cancelRun,
      onSelect: () => {
        setPartial(false)
        change(cancelRun)
      },
    })
  const allItems = [...(props.menuItems ?? []), ...items]
  // 帳面の操作（消す）は、いちばん下に
  allItems.sort((a, b) => Number(!!a.danger) - Number(!!b.danger))

  const editLink = (text: string) =>
    onEdit ? (
      <button type="button" className="dd-link" onClick={onEdit}>
        {text}
      </button>
    ) : null

  return (
    <Root theme={props.theme} className={`dd-run${props.className ? ` ${props.className}` : ''}`} data-view={view} data-bar={bar}>
      <div className="dd-top">
        <div className="dd-top-lead">{props.leading}</div>
        <div className="dd-top-actions">
          <button type="button" className="dd-btn dd-ghost" aria-pressed={view === 'large'} onClick={switchView}>
            {view === 'table' ? L.viewLarge : L.viewTable}
          </button>
          {props.toolbar}
          {allItems.length > 0 && (
            <div className="dd-menu">
              <button type="button" className="dd-btn dd-ghost" aria-haspopup="menu" aria-expanded={menu} aria-label={L.more} onClick={() => setMenu(!menu)}>
                …
              </button>
              {menu && (
                <>
                  <div className="dd-menu-back" onClick={() => setMenu(false)} />
                  <div className="dd-menu-list" role="menu">
                    {allItems.map((it, i) => (
                      <button
                        key={i}
                        type="button"
                        role="menuitem"
                        className={it.danger ? 'dd-danger' : undefined}
                        onClick={() => {
                          setMenu(false)
                          it.onSelect()
                        }}
                      >
                        {it.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {showTitle && (
        <>
          <h1 className="dd-title">{d.title || L.untitled}</h1>
          <p className="dd-meta">
            {L.created(L.fullDay(d.createdAt))}
            {past[0] && <>・{L.last(L.shortDay(past[0].finishedAt!))}</>}
            {past.length > 0 && <>・{L.times(past.length)}</>}
          </p>
        </>
      )}

      {memo && (
        <aside className="dd-memo">
          <b>{L.lastMemo(L.shortDay(memo.finishedAt))}</b>
          <p><LinkedText text={memo.memo} /></p>
        </aside>
      )}

      {prep.length > 0 && (
        <section className="dd-prep">
          <h2>{L.prep}</h2>
          <ul>
            {prep.map((x, i) => (
              <li key={i}><LinkedText text={x} /></li>
            ))}
          </ul>
        </section>
      )}

      {steps.length === 0 ? (
        <p className="dd-empty">
          {L.noSteps} {editLink(L.edit)}
        </p>
      ) : view === 'table' ? (
        <table className="dd-grid">
          <thead>
            <tr>
              <th className="dd-c-check">{L.colDone}</th>
              <th className="dd-c-num">{L.colNo}</th>
              <th>{L.colStep}</th>
              {hasNotes && <th className="dd-c-note">{L.colNote}</th>}
            </tr>
          </thead>
          <tbody>
            {steps.map((s, i) => {
              const done = isDone(d, s.id)
              const current = next?.id === s.id
              return (
                <tr
                  key={s.id}
                  ref={current ? nextRef : undefined}
                  data-done={done ? '' : undefined}
                  data-current={current ? '' : undefined}
                  onClick={(e) => !(e.target as HTMLElement).closest('input, a, .dd-cmd') && toggle(s.id)}
                >
                  <td className="dd-c-check">
                    <input type="checkbox" checked={done} aria-label={L.markDone(i + 1)} onChange={() => toggle(s.id)} />
                  </td>
                  <td className="dd-c-num">{i + 1}</td>
                  <td className="dd-c-text">
                    <LinkedText text={s.text} />
                    {s.cmd && <CommandBox text={s.cmd} labels={props.labels} />}
                    {s.note && <span className="dd-note"><LinkedText text={s.note} /></span>}
                  </td>
                  {hasNotes && <td className="dd-c-note">{s.note && <LinkedText text={s.note} />}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : (
        <ol className="dd-steps">
          {steps.map((s, i) => {
            const done = isDone(d, s.id)
            const current = next?.id === s.id
            return (
              <li key={s.id} ref={current ? nextRef : undefined} data-done={done ? '' : undefined} data-current={current ? '' : undefined}>
                <label>
                  <input type="checkbox" checked={done} onChange={() => toggle(s.id)} />
                  <span className="dd-num">{i + 1})</span>
                  <span className="dd-body">
                    <span className="dd-text"><LinkedText text={s.text} /></span>
                    {s.note && <span className="dd-note"><LinkedText text={s.note} /></span>}
                  </span>
                </label>
                {s.cmd && <CommandBox text={s.cmd} labels={props.labels} />}
              </li>
            )
          })}
        </ol>
      )}

      {(allDone || partial) && run && (
        <section className="dd-finish" ref={finishRef}>
          <h2>{allDone ? L.allDone : L.stopAt(p.done, p.total)}</h2>
          <label htmlFor={noteId}>{L.memoLabel}</label>
          <textarea id={noteId} value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder={L.memoPlaceholder} />
          <div className="dd-actions">
            <button type="button" className="dd-btn dd-primary dd-big" onClick={finish}>
              {L.finish}
            </button>
            {partial && !allDone && (
              <button type="button" className="dd-btn" onClick={() => setPartial(false)}>
                {L.resume}
              </button>
            )}
          </div>
          {onEdit && (
            <p className="dd-hint">
              {L.editHint} {editLink(L.edit)}
            </p>
          )}
        </section>
      )}

      {past.length > 0 && (
        <details className="dd-history">
          <summary>{L.history(past.length)}</summary>
          <ul>
            {past.map((r) => (
              <li key={r.id}>
                <span className="dd-when">{L.fullDay(dayKey(new Date(r.finishedAt!)))}</span>
                <span className="dd-count">
                  {r.done.length}/{r.total ?? r.done.length}
                </span>
                <span className="dd-what">{r.memo && <LinkedText text={r.memo} />}</span>
                <button
                  type="button"
                  className="dd-x"
                  aria-label={L.removeRecord}
                  onClick={() => window.confirm(L.removeRecordConfirm) && change((x) => removeRun(x, r.id))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {bar !== 'none' && steps.length > 0 && !allDone && !partial && (
        <div className="dd-bar">
          {run && next ? (
            <>
              <div className="dd-bar-info">
                <span className="dd-bar-count">
                  {p.done + 1} / {p.total}
                </span>
                <span className="dd-bar-text">{next.text}</span>
              </div>
              <button type="button" className="dd-btn dd-primary dd-big" onClick={() => toggle(next.id)}>
                {L.did}
              </button>
            </>
          ) : (
            <>
              <div className="dd-bar-info">
                <span className="dd-bar-text">{L.startHint}</span>
              </div>
              <button type="button" className="dd-btn dd-primary dd-big" onClick={() => change((x) => startRun(x, now()))}>
                {L.start}
              </button>
            </>
          )}
        </div>
      )}
    </Root>
  )
}
