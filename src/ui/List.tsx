import { useMemo, type ReactNode } from 'react'
import { activeRun, history, progress, sortItems, type Dandori, type SortKey } from '../core'
import { mergeLabels, type Labels } from './labels'
import { Root, type Theme } from './shared'

/** 一覧の並べ方（どの列で・大きい順か） */
export type ListSort = { key: SortKey; desc: boolean }

export type DandoriListProps = {
  /** 出すだんどり（さがした結果など。並べ替えは部品がする） */
  items: Dandori[]
  sort: ListSort
  onSortChange: (sort: ListSort) => void
  /** 行を押したとき */
  onOpen: (id: string) => void
  /** 渡すと、題名がリンクになる（新しいタブで開く・長押し、ができる） */
  hrefOf?: (id: string) => string
  labels?: Partial<Labels>
  theme?: Theme
  className?: string
}

/** だんどりの一覧の表。列の見出しを押すと、並べ替える */
export function DandoriList(props: DandoriListProps) {
  const { sort } = props
  const L = mergeLabels(props.labels)
  const rows = useMemo(() => sortItems(props.items, sort.key, sort.desc), [props.items, sort.key, sort.desc])
  // 同じ列をもう一度押すと、向きが逆に。はじめの向きは、題名だけ小さい順（あ→ん）、ほかは大きい・新しい順
  const sortBy = (key: SortKey) => props.onSortChange({ key, desc: sort.key === key ? !sort.desc : key !== 'title' })

  const th = (k: SortKey, text: ReactNode, className?: string) => {
    const on = sort.key === k
    return (
      <th className={className} aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : undefined}>
        <button type="button" className="dd-th-sort" onClick={() => sortBy(k)}>
          {text}
          <span aria-hidden="true">{on ? (sort.desc ? ' ▼' : ' ▲') : ''}</span>
        </button>
      </th>
    )
  }

  return (
    <Root theme={props.theme} className={`dd-list${props.className ? ` ${props.className}` : ''}`}>
      <table className="dd-grid dd-list-grid">
        <thead>
          <tr>
            {th('title', L.listTitle)}
            <th className="dd-c-state dd-c-wide">{L.listState}</th>
            {th('steps', L.listSteps, 'dd-c-n')}
            {th('last', L.listLast, 'dd-c-day')}
            {th('count', L.listCount, 'dd-c-n dd-c-wide')}
            {th('created', L.listCreated, 'dd-c-day dd-c-wide')}
            {th('updated', L.listUpdated, 'dd-c-day dd-c-wide')}
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => {
            const run = activeRun(d)
            const p = progress(d)
            const past = history(d)
            const title = d.title || L.untitled
            return (
              <tr key={d.id} data-running={run ? '' : undefined} onClick={(e) => !(e.target as HTMLElement).closest('a, button') && props.onOpen(d.id)}>
                <td className="dd-c-title">
                  {props.hrefOf ? (
                    <a href={props.hrefOf(d.id)}>{title}</a>
                  ) : (
                    <button type="button" className="dd-row-open" onClick={() => props.onOpen(d.id)}>
                      {title}
                    </button>
                  )}
                  {run && <span className="dd-badge dd-badge-narrow">{L.running(p.done, p.total)}</span>}
                </td>
                <td className="dd-c-state dd-c-wide">{run && <span className="dd-badge">{L.running(p.done, p.total)}</span>}</td>
                <td className="dd-c-n">{p.total}</td>
                <td className="dd-c-day">{past[0] ? L.shortDay(past[0].finishedAt!) : '—'}</td>
                <td className="dd-c-n dd-c-wide">{past.length || ''}</td>
                <td className="dd-c-day dd-c-wide">{L.shortDay(d.createdAt + 'T00:00:00')}</td>
                <td className="dd-c-day dd-c-wide">{L.shortDay(d.updatedAt)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Root>
  )
}
