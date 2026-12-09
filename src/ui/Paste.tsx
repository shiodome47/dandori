import { useMemo, useState } from 'react'
import { parseText, type Draft } from '../core'
import { mergeLabels, type Labels } from './labels'
import { Root, type Theme } from './shared'

export type DandoriPasteProps = {
  /** 「この中身で作る」を押したとき。下書きを受け取る（`newDandori(now, draft)` で、だんどりにする） */
  onCreate: (draft: Draft) => void
  /** はじめに入れておく文章 */
  defaultText?: string
  labels?: Partial<Labels>
  theme?: Theme
  now?: () => Date
  className?: string
}

/** 文章（メモ帳などに書いてあるリスト）から作る。貼ると、読み取った中身が表に出る */
export function DandoriPaste(props: DandoriPasteProps) {
  const L = mergeLabels(props.labels)
  const [text, setText] = useState(props.defaultText ?? '')
  const draft = useMemo(() => parseText(text, (props.now ?? (() => new Date()))()), [text])
  const steps = draft.steps ?? []
  const ok = text.trim() !== '' && (!!draft.title || steps.length > 0)
  const hasNotes = steps.some((x) => x.note)
  const prep = draft.prep ? draft.prep.split('\n') : []

  return (
    <Root theme={props.theme} className={`dd-paste${props.className ? ` ${props.className}` : ''}`}>
      <div className="dd-paste-cols">
        <section>
          <h2 className="dd-paste-label">{L.pasteSource}</h2>
          <textarea
            className="dd-paste-input"
            aria-label={L.pasteSource}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={L.pasteExample}
            rows={14}
          />
        </section>
        <section>
          <h2 className="dd-paste-label">
            {L.pasteRead}
            {ok && L.pasteStepCount(steps.length)}
          </h2>
          <table className="dd-grid dd-paste-head">
            <tbody>
              <tr>
                <th scope="row">{L.pasteTitle}</th>
                <td>{ok ? draft.title || L.untitled : ''}</td>
              </tr>
              <tr>
                <th scope="row">{L.pasteCreated}</th>
                <td>{ok ? L.fullDay(draft.createdAt!) : ''}</td>
              </tr>
              <tr>
                <th scope="row">{L.prep}</th>
                <td>{prep.join('、')}</td>
              </tr>
            </tbody>
          </table>
          <table className="dd-grid dd-paste-steps">
            <thead>
              <tr>
                <th className="dd-c-num">{L.colNo}</th>
                <th>{L.colStep}</th>
                {hasNotes && <th className="dd-c-note">{L.colNote}</th>}
              </tr>
            </thead>
            <tbody>
              {steps.map((s, i) => (
                <tr key={i}>
                  <td className="dd-c-num">{i + 1}</td>
                  <td className="dd-c-text">
                    {s.text}
                    {s.cmd && <code className="dd-cmd-plain">{s.cmd}</code>}
                    {s.note && <span className="dd-note">{s.note}</span>}
                  </td>
                  {hasNotes && <td className="dd-c-note">{s.note}</td>}
                </tr>
              ))}
              {steps.length === 0 && (
                <tr className="dd-paste-empty">
                  <td className="dd-c-num"></td>
                  <td>{L.pasteEmpty}</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
      <div className="dd-actions">
        <button type="button" className="dd-btn dd-primary" disabled={!ok} onClick={() => props.onCreate(draft)}>
          {L.pasteCreate}
        </button>
      </div>
    </Root>
  )
}
