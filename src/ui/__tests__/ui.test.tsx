import { useState } from 'react'
import { vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { history, newDandori, type Dandori, type Draft } from '../../core'
import { DandoriEditor } from '../../editor'
import { DandoriList, DandoriPaste, DandoriPrint, DandoriRun, EN_LABELS, type ListSort } from '../index'

const now = new Date(2026, 11, 9, 10, 0, 0)
const sample = () =>
  newDandori(now, {
    title: '会場の設営',
    prep: '名札',
    steps: [{ text: '鍵を受け取る', note: '受付は 9 時から' }, { text: '記録を見る', cmd: 'tail -n 50 app.log' }, { text: '机を並べる' }],
  })

function Run({ onFinish, start = sample() }: { onFinish?: (d: Dandori) => void; start?: Dandori }) {
  const [d, setD] = useState(start)
  return <DandoriRun dandori={d} onChange={setD} onFinish={onFinish} now={() => now} />
}

describe('<DandoriRun>', () => {
  it('はじめる → できた → 終える、で記録が残る', async () => {
    const user = userEvent.setup()
    const onFinish = vi.fn()
    render(<Run onFinish={onFinish} />)
    expect(screen.getByRole('heading', { name: '会場の設営' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'はじめる' }))
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '✓ できた' }))
    await user.click(screen.getByRole('button', { name: '✓ できた' }))
    await user.click(screen.getByRole('button', { name: '✓ できた' }))
    expect(screen.getByText('全部できました')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/気づき/), '次は早めに')
    await user.click(screen.getByRole('button', { name: '終える（記録する）' }))
    const done = onFinish.mock.calls[0][0] as Dandori
    expect(history(done)[0].memo).toBe('次は早めに')
    expect(screen.getAllByText('次は早めに').length).toBeGreaterThan(0)
  })

  it('コマンドをコピーしても、済みにならない', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const { container } = render(<Run />)
    await user.click(screen.getByRole('button', { name: 'コマンドをコピー' }))
    expect(writeText).toHaveBeenCalledWith('tail -n 50 app.log')
    expect(await screen.findByText('コピーした')).toBeInTheDocument()
    expect(container.querySelectorAll('tr[data-done]')).toHaveLength(0)
    // 行を押すと、済みになる
    await user.click(screen.getByText('机を並べる'))
    expect(container.querySelectorAll('tr[data-done]')).toHaveLength(1)
  })

  it('アプリの足したメニューと、英語の言葉', async () => {
    const user = userEvent.setup()
    const remove = vi.fn()
    render(<DandoriRun dandori={sample()} onChange={() => {}} labels={EN_LABELS} menuItems={[{ label: 'Delete', onSelect: remove, danger: true }]} />)
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'More' }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    expect(remove).toHaveBeenCalled()
  })
})

describe('<DandoriEditor>', () => {
  function Edit({ start }: { start: Dandori }) {
    const [d, setD] = useState(start)
    return (
      <>
        <DandoriEditor dandori={d} onChange={setD} now={() => now} />
        <output data-testid="steps">{JSON.stringify(d.steps.map((s) => [s.text, s.cmd ?? '', s.note ?? '']))}</output>
      </>
    )
  }
  const steps = () => JSON.parse(screen.getByTestId('steps').textContent ?? '[]') as string[][]

  it('題名から Enter で手順へ。Enter で次の手順。続けて打っても、字が落ちない', async () => {
    const user = userEvent.setup()
    render(<Edit start={newDandori(now)} />)
    await user.keyboard('月のはじめ{Enter}家計簿をしめる{Enter}通帳を記帳する')
    expect(screen.getByDisplayValue('月のはじめ')).toBeInTheDocument()
    expect(steps().map((s) => s[0])).toEqual(['家計簿をしめる', '通帳を記帳する'])
  })

  it('コマンドの欄は、ボタンで出す。コマンドがあれば、いつも出る', async () => {
    const user = userEvent.setup()
    render(<Edit start={newDandori(now, { title: 'a', steps: [{ text: '入る' }] })} />)
    expect(screen.queryByLabelText('1 番の手順のコマンド')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'コマンドの欄を出す' }))
    await user.type(screen.getByLabelText('1 番の手順のコマンド'), 'ls')
    expect(steps()[0][1]).toBe('ls')
    expect(screen.queryByRole('button', { name: 'コマンドの欄をしまう' })).toBeNull()
  })

  it('何行かを貼ると、手順になる', () => {
    render(<Edit start={newDandori(now, { title: 'a', steps: [{ text: '' }] })} />)
    fireEvent.paste(screen.getByLabelText('1 番の手順'), { clipboardData: { getData: () => '1) 鍵\n2) 書類\n3) 机' } })
    expect(steps().map((s) => s[0])).toEqual(['鍵', '書類', '机'])
  })
})

describe('<DandoriList>', () => {
  it('並べ替えの見出しと、行を押して開く', async () => {
    const user = userEvent.setup()
    const a = { ...sample(), id: 'a', title: 'あ' }
    const b = { ...sample(), id: 'b', title: 'い' }
    const onOpen = vi.fn()
    function List() {
      const [sort, setSort] = useState<ListSort>({ key: 'title', desc: false })
      return <DandoriList items={[b, a]} sort={sort} onSortChange={setSort} onOpen={onOpen} />
    }
    render(<List />)
    const titles = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[0].textContent)
    expect(titles()).toEqual(['あ', 'い'])
    await user.click(screen.getByRole('button', { name: /題名/ }))
    expect(titles()).toEqual(['い', 'あ'])
    await user.click(screen.getByRole('button', { name: 'い' }))
    expect(onOpen).toHaveBeenCalledWith('b')
  })
})

describe('<DandoriPaste>', () => {
  it('貼ると表に出て、下書きを渡す', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    render(<DandoriPaste onCreate={onCreate} now={() => now} />)
    expect(screen.getByRole('button', { name: 'この中身で作る' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('貼り付ける文章'), { target: { value: '[月のはじめ]\n1) しめる\n  $ ls\n2) 記帳する' } })
    expect(screen.getByText('月のはじめ')).toBeInTheDocument()
    expect(screen.getByText('ls')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'この中身で作る' }))
    const draft = onCreate.mock.calls[0][0] as Draft
    expect(draft.steps).toEqual([{ text: 'しめる', cmd: 'ls' }, { text: '記帳する' }])
  })
})

describe('<DandoriPrint>', () => {
  it('紙の見本と、印刷のときだけ出る紙。設定を変えると知らせる', async () => {
    const user = userEvent.setup()
    const onOptionsChange = vi.fn()
    const { unmount } = render(<DandoriPrint dandori={sample()} onOptionsChange={onOptionsChange} />)
    expect(document.body.querySelectorAll(':scope > .dd-print-root .dd-sh-table tbody tr')).toHaveLength(3)
    expect(document.querySelectorAll('.dd-sh-cmd')[0].textContent).toBe('tail -n 50 app.log')
    await user.click(screen.getByLabelText('気づきの欄'))
    expect(onOptionsChange.mock.calls[0][0].memo).toBe(false)
    unmount()
    expect(document.body.querySelector('.dd-print-root')).toBeNull()
  })
})

describe('文の中の URL', () => {
  it('見る画面で、押せるリンクになる。押しても「できた」にはならない', () => {
    const d = newDandori(now, { title: 'テスト', steps: [{ text: 'https://example.com/a を開く', note: '説明は https://example.com/b' }] })
    const onChange = vi.fn()
    render(<DandoriRun dandori={d} onChange={onChange} />)
    const links = screen.getAllByRole('link', { name: 'https://example.com/a' })
    expect(links[0].getAttribute('href')).toBe('https://example.com/a')
    expect(links[0].getAttribute('target')).toBe('_blank')
    expect(links[0].getAttribute('rel')).toContain('noopener')
    fireEvent.click(links[0])
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getAllByRole('link', { name: 'https://example.com/b' }).length).toBeGreaterThan(0)
  })
})
