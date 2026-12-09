import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS as DndCSS } from '@dnd-kit/utilities'
import { addStep, addSteps, linesToSteps, moveStep, removeStep, setCreatedAt, setPrep, setTitle, updateStep, type Dandori, type Step } from '../core'
import { mergeLabels, type Labels } from '../ui/labels'
import { AutoTextarea, Root, isComposing, useChange, type Theme } from '../ui/shared'

export type DandoriEditorProps = {
  dandori: Dandori
  /** 直したあとのだんどりを受け取る（保存はアプリ。1 文字ごとに呼ばれる） */
  onChange: (next: Dandori) => void
  /** コマンドの欄。auto は、使うときだけ（ボタンで出す。コマンドのある手順があれば、いつも出る） */
  commands?: 'auto' | 'always' | 'never'
  /** 題名・作成日・用意するものの欄を出すか（アプリが自分で出すなら false） */
  showFields?: boolean
  labels?: Partial<Labels>
  theme?: Theme
  now?: () => Date
  className?: string
}

/** その手順の入力欄へ、カーソルを移す */
function focusStep(root: HTMLElement | null, id: string, caret: number): void {
  const el = root?.querySelector<HTMLTextAreaElement>(`textarea[data-step-id="${CSS.escape(id)}"]`)
  if (!el) return
  el.focus()
  const at = Math.min(caret, el.value.length)
  el.setSelectionRange(at, at)
}

/** 書く・直す。表のマスのように並べ、Enter で次の手順へ */
export function DandoriEditor(props: DandoriEditorProps) {
  const { dandori: d, commands = 'auto', showFields = true } = props
  const L = mergeLabels(props.labels)
  const now = props.now ?? (() => new Date())
  const change = useChange(d, props.onChange)
  const rootRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  // 新しく作ったばかりなら、題名から書き始める
  useEffect(() => {
    if (!d.title && d.steps.length === 0) titleRef.current?.focus()
  }, [])

  // コマンドの欄は、使う人だけに出す（コマンドのある手順が 1 つでもあれば、いつも出す）
  const anyCmd = d.steps.some((s) => s.cmd)
  const [wantCmd, setWantCmd] = useState(false)
  const showCmd = commands === 'always' || (commands === 'auto' && (anyCmd || wantCmd))

  // すぐに続けて打てるように、画面をその場で描き直してから、カーソルを移す
  const changeNow = (f: (x: Dandori) => Dandori) => flushSync(() => void change(f))
  const focus = (id: string, caret: number) => focusStep(rootRef.current, id, caret)

  const insertAfter = (afterId: string | undefined, text = '') => {
    let made = ''
    changeNow((x) => {
      const r = addStep(x, now(), afterId, text)
      made = r.step.id
      return r.dandori
    })
    focus(made, 0)
  }

  const onEnter = (s: Step, el: HTMLTextAreaElement) => {
    const head = s.text.slice(0, el.selectionStart)
    const tail = s.text.slice(el.selectionEnd)
    if (head !== s.text) changeNow((x) => updateStep(x, s.id, { text: head }, now()))
    insertAfter(s.id, tail)
  }

  const onBackspaceEmpty = (s: Step) => {
    const i = d.steps.findIndex((x) => x.id === s.id)
    const prev = d.steps[i - 1]
    changeNow((x) => removeStep(x, s.id, now()))
    if (prev) focus(prev.id, prev.text.length)
    else titleRef.current?.focus()
  }

  const onPaste = (s: Step, e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData('text/plain')
    if (!text.includes('\n')) return
    const lines = linesToSteps(text)
    if (lines.length < 2) return
    e.preventDefault()
    const empty = s.text.trim() === ''
    let last = ''
    changeNow((x) => {
      const first = empty ? lines[0] : null
      const base = first === null ? x : updateStep(x, s.id, { text: first }, now())
      const r = addSteps(base, now(), s.id, first === null ? lines : lines.slice(1))
      last = r.steps[r.steps.length - 1]?.id ?? s.id
      return r.dandori
    })
    focus(last, 1e6)
  }

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return
    const to = d.steps.findIndex((s) => s.id === e.over!.id)
    if (to >= 0) change((x) => moveStep(x, String(e.active.id), to, now()))
  }

  return (
    <Root ref={rootRef} theme={props.theme} className={`dd-editor${props.className ? ` ${props.className}` : ''}`} data-cmd={showCmd ? '' : undefined}>
      {showFields && (
        <>
          <div className="dd-field-row">
            <label className="dd-field">
              <span>{L.titleField}</span>
              <input
                ref={titleRef}
                className="dd-title-input"
                type="text"
                value={d.title}
                placeholder={L.titlePlaceholder}
                onChange={(e) => change((x) => setTitle(x, e.target.value, now()))}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || isComposing(e)) return
                  e.preventDefault()
                  if (d.steps[0]) focus(d.steps[0].id, 1e6)
                  else insertAfter(undefined)
                }}
              />
            </label>
            <label className="dd-field dd-field-date">
              <span>{L.createdField}</span>
              <input type="date" value={d.createdAt} onChange={(e) => change((x) => setCreatedAt(x, e.target.value, now()))} />
            </label>
          </div>

          <label className="dd-field">
            <span>{L.prepField}</span>
            <AutoTextarea value={d.prep ?? ''} placeholder={L.prepPlaceholder} onChange={(e) => change((x) => setPrep(x, e.target.value, now()))} />
          </label>
        </>
      )}

      <p className="dd-hint dd-edit-hint">
        {L.editorHint}
        {showCmd && ` ${L.editorCommandHint}`}
      </p>

      <div className="dd-edit-head" aria-hidden="true">
        <span />
        <span className="dd-num">{L.colNo}</span>
        <span>{L.colStep}</span>
        {showCmd && <span className="dd-h-cmd">{L.colCommandLong}</span>}
        <span className="dd-h-note">{L.colNoteLong}</span>
        <span />
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={d.steps.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <ol className="dd-edit-steps">
            {d.steps.map((s, i) => (
              <StepRow
                key={s.id}
                step={s}
                showCmd={showCmd}
                index={i}
                L={L}
                onText={(text) => change((x) => updateStep(x, s.id, { text }, now()))}
                onNote={(note) => change((x) => updateStep(x, s.id, { note }, now()))}
                onCmd={(cmd) => change((x) => updateStep(x, s.id, { cmd }, now()))}
                onEnter={(el) => onEnter(s, el)}
                onBackspaceEmpty={() => onBackspaceEmpty(s)}
                onPaste={(e) => onPaste(s, e)}
                onRemove={() => change((x) => removeStep(x, s.id, now()))}
                onMove={(delta) => {
                  changeNow((x) => moveStep(x, s.id, i + delta, now()))
                  focus(s.id, 1e6)
                }}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      <div className="dd-actions">
        <button type="button" className="dd-btn" onClick={() => insertAfter(undefined)}>
          {L.addStep}
        </button>
        {commands === 'auto' && !anyCmd && (
          <button type="button" className="dd-btn" onClick={() => setWantCmd(!wantCmd)}>
            {wantCmd ? L.hideCommands : L.showCommands}
          </button>
        )}
      </div>
    </Root>
  )
}

/** 上・下の行の、同じ列の入力欄へ移る。移れたら true */
function moveCell(el: HTMLTextAreaElement, delta: number): boolean {
  const attr = el.dataset.stepId ? 'data-step-id' : el.dataset.cmdId ? 'data-cmd-id' : 'data-note-id'
  const list = el.closest('.dd-edit-steps')
  if (!list) return false
  const cells = [...list.querySelectorAll<HTMLTextAreaElement>(`textarea[${attr}]`)]
  const to = cells[cells.indexOf(el) + delta]
  if (!to) return false
  to.focus()
  const at = to.value.length
  to.setSelectionRange(at, at)
  return true
}

/** 矢印キーで、上・下の行へ。2 行以上ある欄では、端の行にいるときだけ */
function arrowMove(e: React.KeyboardEvent<HTMLTextAreaElement>): boolean {
  if ((e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || e.shiftKey || e.altKey || e.metaKey || e.ctrlKey) return false
  const el = e.currentTarget
  const oneLine = el.clientHeight < 48 && !el.value.includes('\n')
  const up = e.key === 'ArrowUp'
  if (!oneLine && !(up ? el.selectionStart === 0 : el.selectionEnd === el.value.length)) return false
  if (moveCell(el, up ? -1 : 1)) e.preventDefault()
  return true
}

function StepRow(props: {
  step: Step
  showCmd: boolean
  index: number
  L: Labels
  onText: (text: string) => void
  onNote: (note: string) => void
  onCmd: (cmd: string) => void
  onEnter: (el: HTMLTextAreaElement) => void
  onBackspaceEmpty: () => void
  onPaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void
  onRemove: () => void
  onMove: (delta: number) => void
}) {
  const { step, index, L } = props
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: step.id })
  const n = index + 1

  return (
    <li ref={setNodeRef} style={{ transform: DndCSS.Translate.toString(transform), transition }} data-dragging={isDragging ? '' : undefined}>
      {/* Tab は、手順 → コマンド → 補足 → 次の手順、と進むように、つかむところ・× には止まらない（キーボードでは Alt＋↑↓ で動かす） */}
      <button type="button" className="dd-grip" aria-label={L.moveStep(n)} {...attributes} {...listeners} tabIndex={-1}>
        ⋮⋮
      </button>
      <span className="dd-num">{n}</span>
      <AutoTextarea
        data-step-id={step.id}
        className="dd-cell dd-step-input"
        value={step.text}
        placeholder={index === 0 ? L.stepPlaceholder : ''}
        aria-label={L.stepLabel(n)}
        enterKeyHint="next"
        onChange={(e) => props.onText(e.target.value.replace(/\n/g, ' '))}
        onPaste={props.onPaste}
        onKeyDown={(e) => {
          if (isComposing(e)) return
          if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
            e.preventDefault()
            props.onMove(e.key === 'ArrowUp' ? -1 : 1)
          } else if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            props.onEnter(e.currentTarget)
          } else if (e.key === 'Backspace' && step.text === '' && !step.note && !step.cmd) {
            e.preventDefault()
            props.onBackspaceEmpty()
          } else {
            arrowMove(e)
          }
        }}
      />
      {props.showCmd && (
        <AutoTextarea
          data-cmd-id={step.id}
          className="dd-cell dd-cmd-input"
          value={step.cmd ?? ''}
          placeholder={index === 0 ? L.commandPlaceholder : L.commandPlaceholderShort}
          aria-label={L.commandLabel(n)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          onChange={(e) => props.onCmd(e.target.value)}
          onKeyDown={(e) => {
            if (!isComposing(e)) arrowMove(e)
          }}
        />
      )}
      <AutoTextarea
        data-note-id={step.id}
        className="dd-cell dd-note-input"
        value={step.note ?? ''}
        placeholder={index === 0 ? L.notePlaceholder : L.notePlaceholderShort}
        aria-label={L.noteLabel(n)}
        onChange={(e) => props.onNote(e.target.value)}
        onKeyDown={(e) => {
          if (!isComposing(e)) arrowMove(e)
        }}
      />
      <button type="button" className="dd-x" aria-label={L.removeStep(n)} tabIndex={-1} onClick={props.onRemove}>
        ×
      </button>
    </li>
  )
}
