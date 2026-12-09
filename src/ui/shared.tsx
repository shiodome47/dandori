import { forwardRef, useEffect, useLayoutEffect, useRef, type HTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { splitLinks } from '../core'

/** 色の決め方。auto は、端末の設定（明るい・暗い）に合わせる */
export type Theme = 'auto' | 'light' | 'dark'

/** 部品のいちばん外の枠。色の変数（--dd-…）は、ここに付く */
export const Root = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & { theme?: Theme }>(function Root(
  { theme = 'auto', className, ...rest },
  ref,
) {
  return <div {...rest} ref={ref} className={`dandori${className ? ` ${className}` : ''}`} data-theme={theme === 'auto' ? undefined : theme} />
})

/** 変換の途中（日本語入力で、まだ決めていない）の Enter か */
export function isComposing(e: React.KeyboardEvent): boolean {
  return e.nativeEvent.isComposing || e.keyCode === 229
}

/** 中身に合わせて、高さが伸びる入力欄 */
export function AutoTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [props.value])
  return <textarea rows={1} {...props} ref={ref} />
}

/**
 * だんどりを直す窓口。続けて 2 回直しても、1 回目が消えないように、いちばん新しいものを覚えておく。
 * （アプリには、直したあとのだんどりを、そのまま渡す）
 */
export function useChange<T>(value: T, onChange: (next: T) => void): (f: (x: T) => T) => T {
  const latest = useRef(value)
  useEffect(() => {
    latest.current = value
  }, [value])
  return (f) => {
    const next = f(latest.current)
    if (next !== latest.current) {
      latest.current = next
      onChange(next)
    }
    return next
  }
}

/** 文をそのまま出す。中の URL（https://…）は、押せるリンクにする（新しいタブで開く） */
export function LinkedText({ text }: { text: string }) {
  const parts = splitLinks(text)
  if (parts.length === 1 && !parts[0].url) return <>{text}</>
  return (
    <>
      {parts.map((p, i) =>
        p.url ? (
          <a key={i} className="dd-link" href={p.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
            {p.text}
          </a>
        ) : (
          p.text
        ),
      )}
    </>
  )
}
