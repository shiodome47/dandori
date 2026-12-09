import { useEffect, useState } from 'react'
import { mergeLabels, type Labels } from './labels'

/**
 * コマンド。等幅の字で出し、「コピー」を押すとクリップボードに入る。
 * `.dandori` の中（<DandoriRun> など）か、自分で `className="dandori"` を付けた枠の中に置く
 */
export function CommandBox({ text, labels }: { text: string; labels?: Partial<Labels> }) {
  const L = mergeLabels(labels)
  const [state, setState] = useState<'' | 'ok' | 'ng'>('')
  const copy = () =>
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(
        () => setState('ok'),
        () => setState('ng'),
      )
  useEffect(() => {
    if (!state) return
    const t = setTimeout(() => setState(''), 1600)
    return () => clearTimeout(t)
  }, [state])
  return (
    <span className="dd-cmd">
      <code>{text}</code>
      <button type="button" className="dd-cmd-copy" data-state={state || undefined} onClick={copy} aria-label={L.copyCommand}>
        {state === 'ok' ? L.copied : state === 'ng' ? L.copyFailed : L.copy}
      </button>
    </span>
  )
}
