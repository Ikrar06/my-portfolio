// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { proseCopy } from '@/components/case-study/prose/copy'
import { ProseTable } from '@/components/case-study/prose/prose-table'
import { PROSE_TABLE, remarkProseTables, renameTables } from '@/components/case-study/prose/remark-tables'

type Tree = { type: string; name?: string; value?: string; attributes?: unknown[]; children?: Tree[] }

const element = (name: string, children: Tree[] = [], attributes: unknown[] = []): Tree => ({
  type: 'mdxJsxFlowElement',
  name,
  attributes,
  children,
})

describe('renameTables', () => {
  it('renames a div that holds only a table, and leaves the tree it was given as it was', () => {
    const tree: Tree = { type: 'root', children: [element('div', [{ type: 'text', value: '\n  ' }, element('table')])] }
    const renamed = renameTables(tree)
    expect(renamed.children![0].name).toBe(PROSE_TABLE)
    expect(tree.children![0].name).toBe('div')
    expect(remarkProseTables()(tree)).toEqual(renamed)
  })

  it('leaves any other div alone', () => {
    const tree: Tree = {
      type: 'root',
      children: [
        element('div', [element('table'), element('p')]),
        element('div', [element('table')], [{ type: 'mdxJsxAttribute', name: 'className', value: 'x' }]),
        element('section', [element('table')]),
      ],
    }
    expect(renameTables(tree).children!.map((child) => child.name)).toEqual(['div', 'div', 'section'])
  })
})

type Watched = { callback: ResizeObserverCallback; disconnect: ReturnType<typeof vi.fn> }

function fakeResizeObserver(): Watched[] {
  const made: Watched[] = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      disconnect = vi.fn()
      constructor(callback: ResizeObserverCallback) {
        made.push({ callback, disconnect: this.disconnect })
      }
      observe() {}
    },
  )
  return made
}

function sizeBox(box: Element, scrollWidth: number, clientWidth: number) {
  Object.defineProperty(box, 'scrollWidth', { configurable: true, value: scrollWidth })
  Object.defineProperty(box, 'clientWidth', { configurable: true, value: clientWidth })
}

const table = (
  <table>
    <tbody>
      <tr>
        <td>PENDING</td>
      </tr>
    </tbody>
  </table>
)

describe('ProseTable', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('keeps the table and asks nothing of the keyboard while it fits', () => {
    fakeResizeObserver()
    const { container } = render(<ProseTable locale="en">{table}</ProseTable>)
    expect(container.querySelector('.prose-table')).toHaveAttribute('data-reveal', 'table')
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(container.querySelector('.prose-table-scroll')).not.toHaveAttribute('tabindex')
    expect(container.querySelector('.prose-table-hint')).toBeNull()
  })

  it('becomes a named, focusable region with a hint once it is wider than its column, and stops watching when gone', () => {
    const made = fakeResizeObserver()
    const { container, unmount } = render(<ProseTable locale="id">{table}</ProseTable>)
    const box = container.querySelector('.prose-table-scroll')!
    sizeBox(box, 900, 350)
    act(() => made[0].callback([], {} as ResizeObserver))
    const region = screen.getByRole('region', { name: proseCopy('id').tableLabel })
    expect(region).toHaveAttribute('tabindex', '0')
    expect(container.querySelector('.prose-table-hint')).toHaveTextContent(proseCopy('id').tableHint)
    unmount()
    expect(made[0].disconnect).toHaveBeenCalled()
  })

  it('stays a plain box where the browser cannot measure', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    const { container } = render(<ProseTable locale="en">{table}</ProseTable>)
    expect(container.querySelector('.prose-table-scroll')).not.toHaveAttribute('role')
  })
})

describe('proseCopy', () => {
  it('has the words in both languages, and English for anything else', () => {
    expect(proseCopy('en').branchFrom('PENDING')).toBe('Branches off from PENDING:')
    expect(proseCopy('id').branchFrom('PENDING')).toBe('Bercabang dari PENDING:')
    expect(proseCopy('fr' as 'en').tableHint).toBe('Scroll sideways')
  })
})
