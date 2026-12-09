import { describe, expect, it } from 'vitest'
import {
  activeRun, addItem, addStep, cancelRun, duplicateItem, emptyBook, exportBook, finishRun, formatText, history, importBook,
  isBlank, lastMemo, linesToSteps, mergeBooks, moveStep, newDandori, nextStep, parseBook, parseText, placeItems, progress, pruneBlank,
  removeItem, removeRun, removeStep, searchItems, sortItems, setPrep, splitLinks, startRun, stepsOf, stripNumber, toggleStep, updateStep,
} from './index'

const now = new Date(2026, 11, 8, 10, 0, 0)
const later = new Date(2026, 11, 9, 10, 0, 0)
const much = new Date(2026, 11, 20, 10, 0, 0)

const sample = () =>
  newDandori(now, { title: '会場の設営', steps: [{ text: '鍵を受け取る' }, { text: '書類を出す' }, { text: 'エアコンをつける', note: '25 度' }] })

describe('文章から作る', () => {
  it('題名・作成日・番号つきの手順を読む', () => {
    const d = parseText('[会場の設営]　作成日 2026/3/5\n1) 鍵を受け取る\n2）書類を出す\n３. エアコンをつける\n   ※ 25 度にする\n④ 机を並べる', now)
    expect(d.title).toBe('会場の設営')
    expect(d.createdAt).toBe('2026-03-05')
    expect(d.steps).toEqual([{ text: '鍵を受け取る' }, { text: '書類を出す' }, { text: 'エアコンをつける', note: '25 度にする' }, { text: '机を並べる' }])
  })
  it('日付が無ければ今日。番号が無ければ、1 行が 1 つの手順', () => {
    const d = parseText('月のはじめ\n家計簿をしめる\n\n通帳を記帳する', now)
    expect(d.title).toBe('月のはじめ')
    expect(d.createdAt).toBe('2026-12-08')
    expect(d.steps?.map((s) => s.text)).toEqual(['家計簿をしめる', '通帳を記帳する'])
  })
  it('用意するものを読む', () => {
    const d = parseText('大阪へ出張 2026年4月1日\n持ち物: 名刺、充電器\n1. 切符を買う', now)
    expect(d.title).toBe('大阪へ出張')
    expect(d.prep).toBe('名刺\n充電器')
    expect(d.steps).toEqual([{ text: '切符を買う' }])
  })
  it('番号・記号を取る', () => {
    expect(stripNumber('(12) あいう')).toBe('あいう')
    expect(stripNumber('・あいう')).toBe('あいう')
    expect(stripNumber('2026年の予定')).toBe(null)
    expect(linesToSteps('1) a\n\n- b\nc')).toEqual(['a', 'b', 'c'])
  })
  it('文章にして、読み戻せる', () => {
    const d = setPrep(sample(), '名札\n延長コード', now)
    const back = parseText(formatText(d), later)
    expect(back.title).toBe(d.title)
    expect(back.createdAt).toBe(d.createdAt)
    expect(back.prep).toBe('名札\n延長コード')
    expect(back.steps).toEqual(d.steps.map(({ text, note }) => (note ? { text, note } : { text })))
  })
  it('$ で始まる行は、前の手順のコマンドになる', () => {
    const d = parseText('[サーバーの更新]\n1) サーバーに入る\n   $ ssh example-server\n   ※ 社内から\n2) 更新する\n  $ cd /srv/app\n  $ git pull  --ff-only\n3) $HOME を見る', now)
    expect(d.steps).toEqual([
      { text: 'サーバーに入る', cmd: 'ssh example-server', note: '社内から' },
      { text: '更新する', cmd: 'cd /srv/app\ngit pull  --ff-only' },
      { text: '$HOME を見る' },
    ])
  })
  it('コマンドも、文章にして読み戻せる。直して消せる', () => {
    const d = newDandori(now, { title: '更新', steps: [{ text: '入る', cmd: 'for f in *; do\n  echo $f\ndone', note: '注意' }] })
    expect(parseText(formatText(d), later).steps).toEqual([{ text: '入る', cmd: 'for f in *; do\n  echo $f\ndone', note: '注意' }])
    const id = d.steps[0].id
    expect(updateStep(d, id, { text: '入った' }, later).steps[0].cmd).toContain('echo')
    expect(updateStep(d, id, { cmd: '' }, later).steps[0]).toEqual({ id, text: '入る', note: '注意' })
    expect(parseBook(exportBook({ version: 1, items: [d] }))?.items[0].steps[0].cmd).toContain('echo')
  })
})

describe('手順を直す', () => {
  it('足す・直す・移す・消す', () => {
    let d = sample()
    const [a, b, c] = d.steps
    const r = addStep(d, later, a.id, '受付に声をかける')
    d = r.dandori
    expect(d.steps.map((s) => s.text)).toEqual(['鍵を受け取る', '受付に声をかける', '書類を出す', 'エアコンをつける'])
    expect(d.updatedAt).toBe(later.toISOString())
    d = updateStep(d, b.id, { text: '3F に書類を出す' }, later)
    expect(d.steps[2].text).toBe('3F に書類を出す')
    d = moveStep(d, c.id, 0, later)
    expect(d.steps[0].id).toBe(c.id)
    expect(d.steps[0].note).toBe('25 度')
    d = removeStep(d, r.step.id, later)
    expect(d.steps).toHaveLength(3)
  })
  it('空の手順は、見るときは数えない', () => {
    const d = addStep(sample(), now).dandori
    expect(d.steps).toHaveLength(4)
    expect(stepsOf(d)).toHaveLength(3)
    expect(isBlank(newDandori(now))).toBe(true)
    expect(isBlank(d)).toBe(false)
  })
})

describe('やる', () => {
  it('上から順に、次の手順が決まる', () => {
    let d = sample()
    expect(nextStep(d)).toBeUndefined()
    d = startRun(d, now)
    expect(startRun(d, later)).toBe(d)
    expect(nextStep(d)?.text).toBe('鍵を受け取る')
    d = toggleStep(d, d.steps[0].id, now)
    expect(nextStep(d)?.text).toBe('書類を出す')
    expect(progress(d)).toEqual({ done: 1, total: 3 })
    d = toggleStep(d, d.steps[2].id, now)
    expect(nextStep(d)?.text).toBe('書類を出す')
    d = toggleStep(d, d.steps[1].id, now)
    expect(nextStep(d)).toBeUndefined()
    expect(d.updatedAt).toBe(now.toISOString())
  })
  it('終えると記録になり、気づきが次に出る', () => {
    let d = startRun(sample(), now)
    d = toggleStep(d, d.steps[0].id, now)
    d = finishRun(d, later, ' 鍵は 9 時から ')
    expect(activeRun(d)).toBeUndefined()
    expect(history(d)).toHaveLength(1)
    expect(history(d)[0]).toMatchObject({ total: 3, memo: '鍵は 9 時から' })
    expect(lastMemo(d)?.memo).toBe('鍵は 9 時から')
    d = cancelRun(startRun(d, later))
    expect(d.runs).toHaveLength(1)
  })
  it('途中で手順を消すと、チェックからも消える', () => {
    let d = startRun(sample(), now)
    d = toggleStep(d, d.steps[0].id, now)
    d = removeStep(d, d.steps[0].id, later)
    expect(progress(d)).toEqual({ done: 0, total: 2 })
  })
})

describe('帳面', () => {
  it('足す・探す・複製・並べ替え・作りかけを捨てる', () => {
    let book = addItem(emptyBook(), sample())
    book = addItem(book, newDandori(now, { title: '確定申告', steps: [{ text: '領収書を集める' }] }))
    book = addItem(book, newDandori(now))
    expect(book.items[1].order).toBeLessThan(book.items[0].order)
    expect(searchItems(book, 'エアコン 設営').map((d) => d.title)).toEqual(['会場の設営'])
    expect(searchItems(book, '25')).toHaveLength(1)
    book = pruneBlank(book)
    expect(book.items).toHaveLength(2)
    const dup = duplicateItem(book, book.items[0].id, later)
    expect(dup.item?.title).toBe('会場の設営 のコピー')
    expect(dup.item?.steps[0].id).not.toBe(book.items[0].steps[0].id)
    book = placeItems(dup.book, [{ id: book.items[0].id, column: 2, order: 5 }])
    expect(book.items[0]).toMatchObject({ column: 2, order: 5 })
  })
  it('一覧を並べ替える', () => {
    const a = finishRun(startRun(sample(), now), now)
    const b = newDandori(later, { title: 'あさの支度', steps: [{ text: '顔を洗う' }] })
    const c = finishRun(startRun(newDandori(much, { title: 'かぎの返却' }), much), much)
    const items = [a, b, c]
    const t = (key: Parameters<typeof sortItems>[1], desc: boolean) => sortItems(items, key, desc).map((d) => d.title)
    expect(t('updated', true)).toEqual(['かぎの返却', 'あさの支度', '会場の設営'])
    expect(t('steps', true)).toEqual(['会場の設営', 'あさの支度', 'かぎの返却'])
    expect(t('count', false)[0]).toBe('あさの支度')
    // やったことの無いものは、どちら向きでも下
    expect(t('last', true)).toEqual(['かぎの返却', '会場の設営', 'あさの支度'])
    expect(t('last', false)).toEqual(['会場の設営', 'かぎの返却', 'あさの支度'])
    expect(t('title', false)[0]).toBe('あさの支度')
    expect(items[0]).toBe(a)
  })
  it('書き出して、読み込める。今のものは消さない', () => {
    const a = finishRun(startRun(sample(), now), now)
    const book = addItem(emptyBook(), a)
    const file = parseBook(exportBook(book))!
    expect(file.items[0]).toEqual(book.items[0])
    expect(parseBook('こんにちは')).toBeNull()
    expect(parseBook('{"items":[{"id":"x"},{"id":"y","title":"t","steps":[{"text":"a"},3]}]}')?.items).toHaveLength(1)

    // 別の端末で、手順を直して、もう 1 回やった
    let other = updateStep(file.items[0], a.steps[0].id, { text: '守衛室で鍵を受け取る' }, later)
    other = finishRun(startRun(other, later), later)
    const mine = addItem(book, newDandori(now, { title: '確定申告' }))
    const r = importBook(mine, { version: 1, items: [other, newDandori(now, { title: '出張' })] }, later)
    expect(r).toMatchObject({ added: 1, updated: 1 })
    expect(r.book.items).toHaveLength(3)
    const merged = r.book.items.find((d) => d.id === a.id)!
    expect(merged.steps[0].text).toBe('守衛室で鍵を受け取る')
    expect(merged.runs).toHaveLength(2)
    expect(importBook(r.book, { version: 1, items: [other] }, later)).toMatchObject({ added: 0, updated: 0 })
  })

  it('消したものを、控えから戻せる', () => {
    const a = sample()
    const file = addItem(emptyBook(), a)
    const gone = removeItem(file, a.id, later)
    expect(gone.deleted?.[a.id]).toBe(later.toISOString())
    const r = importBook(gone, file, much)
    expect(r.added).toBe(1)
    expect(r.book.deleted?.[a.id]).toBeUndefined()
    expect(r.book.items[0].updatedAt).toBe(much.toISOString())
  })
})

describe('2 つの端末を合わせる', () => {
  const base = () => addItem(addItem(emptyBook(), sample()), newDandori(now, { title: '確定申告', steps: [{ text: '領収書を集める' }] }))
  const copy = (b: ReturnType<typeof base>) => parseBook(exportBook(b))!

  it('片方にしか無いものは、両方に残る', () => {
    const start = base()
    const a = addItem(start, newDandori(later, { title: '出張' }))
    const b = addItem(copy(start), newDandori(later, { title: '月のはじめ' }))
    const titles = (x: typeof a) => x.items.map((d) => d.title).sort()
    expect(titles(mergeBooks(a, b))).toEqual(titles(mergeBooks(b, a)))
    expect(mergeBooks(a, b).items).toHaveLength(4)
  })
  it('中身は新しく直したほう、記録は両方', () => {
    const start = base()
    const id = start.items[0].id
    const edit = (b: typeof start, f: (d: (typeof start.items)[0]) => (typeof start.items)[0]) => ({ ...b, items: b.items.map((d) => (d.id === id ? f(d) : d)) })
    const a = edit(start, (d) => finishRun(startRun(d, now), now, 'A の気づき'))
    const b = edit(copy(start), (d) => finishRun(startRun(updateStep(d, d.steps[0].id, { text: '守衛室で鍵を受け取る' }, later), later), later))
    for (const m of [mergeBooks(a, b), mergeBooks(b, a)]) {
      const d = m.items.find((x) => x.id === id)!
      expect(d.steps[0].text).toBe('守衛室で鍵を受け取る')
      expect(history(d)).toHaveLength(2)
      expect(lastMemo(d)?.memo).toBe('A の気づき')
    }
  })
  it('途中のものは、あとで触ったほう。終えていれば、終えたほう', () => {
    const start = base()
    const id = start.items[0].id
    const on = (b: typeof start, f: (d: (typeof start.items)[0]) => (typeof start.items)[0]) => ({ ...b, items: b.items.map((d) => (d.id === id ? f(d) : d)) })
    const running = on(start, (d) => toggleStep(startRun(d, now), d.steps[0].id, now))
    const a = on(running, (d) => toggleStep(d, d.steps[1].id, later))
    const b = copy(running)
    expect(progress(mergeBooks(b, a).items.find((d) => d.id === id)!)).toEqual({ done: 2, total: 3 })
    const fin = on(copy(running), (d) => finishRun(d, later))
    const m = mergeBooks(a, fin).items.find((d) => d.id === id)!
    expect(activeRun(m)).toBeUndefined()
    expect(history(m)).toHaveLength(1)
    // 別の端末で始めた、別の途中のもの: 途中は 1 つだけ
    const c = on(copy(start), (d) => startRun(d, much))
    expect(mergeBooks(a, c).items.find((d) => d.id === id)!.runs.filter((r) => !r.finishedAt)).toHaveLength(1)
  })
  it('消したもの・消した記録は、戻ってこない。消したあとに直したものは残る', () => {
    const start = base()
    const [x, y] = start.items
    const a = removeItem(removeItem(start, x.id, later), y.id, later)
    const b = copy(start)
    b.items = b.items.map((d) => (d.id === y.id ? updateStep(d, d.steps[0].id, { text: '直した' }, much) : d))
    for (const m of [mergeBooks(a, b), mergeBooks(b, a)]) {
      expect(m.items.map((d) => d.id)).toEqual([y.id])
      expect(m.deleted).toEqual({ [x.id]: later.toISOString() })
    }
    const done = { ...start, items: start.items.map((d) => (d.id === x.id ? finishRun(startRun(d, now), now) : d)) }
    const cut = { ...done, items: done.items.map((d) => (d.id === x.id ? removeRun(d, d.runs[0].id) : d)) }
    expect(mergeBooks(copy(done), cut).items.find((d) => d.id === x.id)!.runs).toHaveLength(0)
    expect(parseBook(exportBook(cut))).toEqual(cut)
  })
})

describe('splitLinks', () => {
  it('URL が無ければ、そのまま 1 つ', () => {
    expect(splitLinks('ふたを開ける')).toEqual([{ text: 'ふたを開ける' }])
    expect(splitLinks('')).toEqual([{ text: '' }])
  })
  it('文の中の URL を分ける。日本語の文字で終わる', () => {
    expect(splitLinks('まず https://example.com/a?b=1#c を開く')).toEqual([
      { text: 'まず ' },
      { text: 'https://example.com/a?b=1#c', url: 'https://example.com/a?b=1#c' },
      { text: ' を開く' },
    ])
    expect(splitLinks('https://example.com/aを開く')[0]).toEqual({ text: 'https://example.com/a', url: 'https://example.com/a' })
  })
  it('終わりの点や、相手のいないかっこは、URL に入れない', () => {
    expect(splitLinks('(https://example.com/a).')[1].url).toBe('https://example.com/a')
    expect(splitLinks('https://example.com/a_(b)')[0].url).toBe('https://example.com/a_(b)')
    expect(splitLinks('https://example.com/a, https://example.com/b').filter((p) => p.url).length).toBe(2)
  })
  it('http と https だけ。中身の無いものは、リンクにしない', () => {
    expect(splitLinks('javascript:alert(1) ftp://example.com https://')).toEqual([{ text: 'javascript:alert(1) ftp://example.com https://' }])
  })
})
