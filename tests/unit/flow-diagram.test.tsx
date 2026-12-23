// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { bareText, FencedBlock } from '@/components/case-study/flow/fenced-block'
import { getProjectBySlug } from '@/lib/mdx'

const RESTAURANT = 'PENDING → CONFIRMED → PREPARING → READY → COMPLETED\n    ↓\nCANCELLED\n'
const CAFE_END = 'Cashier verifies → Completed\n      ↓\nIngredients auto-deducted · Receipt printed · Customer can rate\n'

const fenced = (text: string, className?: string) => (
  <FencedBlock locale="en">
    <code className={className}>{text}</code>
  </FencedBlock>
)

describe('FencedBlock', () => {
  it('draws a flow as an ordered list of its steps, everything that is only drawing hidden from a screen reader', () => {
    const { container } = render(fenced('Recording → Transcript → Minutes\n'))
    const list = screen.getByRole('list')
    expect(list.tagName).toBe('OL')
    expect(within(list).getAllByRole('listitem').map((step) => step.textContent)).toEqual(['Recording', 'Transcript', 'Minutes'])
    expect(container.querySelector('pre')).toBeNull()
    for (const drawing of container.querySelectorAll('.flow-wire, .flow-station, .flow-ball, .flow-elbow')) {
      expect(drawing.closest('[aria-hidden="true"]')).not.toBeNull()
    }
    expect(container.querySelector('.flow')).toHaveAttribute('data-reveal', 'flow')
  })

  it('reads a branch right after the step it leaves, and says so', () => {
    const { container } = render(fenced(RESTAURANT))
    const stops = [...container.querySelectorAll('.flow-stop')]
    expect(stops.map((stop) => stop.textContent)).toEqual([
      'PENDINGBranches off from PENDING:CANCELLED',
      'CONFIRMED',
      'PREPARING',
      'READY',
      'COMPLETED',
    ])
    expect(within(stops[0] as HTMLElement).getByRole('list')).toHaveTextContent('CANCELLED')
  })

  it('says where a branch comes from in Indonesian on an Indonesian study', () => {
    render(
      <FencedBlock locale="id">
        <code>{RESTAURANT}</code>
      </FencedBlock>,
    )
    expect(screen.getByText('Bercabang dari PENDING:')).toHaveClass('sr-only')
  })

  it('sets things that happen together as one stop with a list, without the dot', () => {
    const { container } = render(fenced(CAFE_END))
    const last = [...container.querySelectorAll('.flow-stop')].at(-1)! as HTMLElement
    expect(within(last).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Ingredients auto-deducted',
      'Receipt printed',
      'Customer can rate',
    ])
    expect(container.textContent).not.toContain('·')
    // The ball stands on the last stop, so it has no dots that would look out from under the ball.
    expect(last.querySelector('.flow-dot')).toBeNull()
    const { container: midway } = render(fenced('Ward · Urgency → Sent\n'))
    expect(midway.querySelectorAll('.flow-stop[data-first] .flow-dot')).toHaveLength(2)
  })

  it('sets what stands in brackets back a step, every letter kept, and a state in the letters of code', () => {
    const { container } = render(fenced('Review → confirm (status: confirmed) → DONE\n'))
    const [, confirm, done] = container.querySelectorAll('.flow-label')
    expect(confirm.textContent).toBe('confirm (status: confirmed)')
    expect(confirm.querySelector('.flow-note')).toHaveTextContent('(status: confirmed)')
    expect(confirm).not.toHaveAttribute('data-code')
    expect(done).toHaveAttribute('data-code')
  })

  it('has one ball that waits at the first stop and one that has arrived at the last', () => {
    const { container } = render(fenced('a → b → c\n'))
    const stops = container.querySelectorAll('.flow-stop')
    expect(stops[0]).toHaveAttribute('data-first')
    expect(stops[2]).toHaveAttribute('data-last')
    expect(stops[2].querySelector('.flow-ball[data-parked]')).not.toBeNull()
    expect(container.querySelectorAll('.flow-ball[data-parked]')).toHaveLength(1)
    // No track runs on from the last stop.
    expect(stops[2].querySelector('.flow-out')).toBeNull()
  })

  it('leaves code as code: a block with a language, or one that is not a flow', () => {
    const { container: tagged } = render(fenced('a → b\n', 'language-text'))
    expect(tagged.querySelector('pre > code')).toHaveTextContent('a → b')
    const { container: plain } = render(fenced('npm install\nnpm run dev\n'))
    expect(plain.querySelector('pre > code')).toBeInTheDocument()
    expect(plain.querySelector('.flow')).toBeNull()
    // A fork on a branch cannot be drawn truly, so it stays the text it is.
    const { container: forked } = render(fenced('A → B\n↓\nC → D\n↓\nE\n'))
    expect(forked.querySelector('pre > code')).toBeInTheDocument()
  })

  it('reads only a plain string inside one code element', () => {
    expect(bareText('loose text')).toBeNull()
    expect(bareText(<code>{['a', 'b']}</code>)).toBeNull()
    expect(bareText(<code>a → b</code>)).toBe('a → b')
  })
})

describe('a compiled study', () => {
  it('draws its text flow and gives its tables their own box, every word kept', async () => {
    const study = await getProjectBySlug('en', 'restaurant-management-system-api')
    const { container } = render(study!.content)
    expect(container.querySelectorAll('.flow')).toHaveLength(1)
    expect(container.querySelectorAll('.prose-table > .prose-table-scroll > table')).toHaveLength(2)
    expect(container.textContent).toContain('Cancel PENDING orders')
    expect(container.querySelector('pre')).toBeNull()
  })

  it('draws the flow of every study that has one, in both languages', async () => {
    const stops = { 'iconnet-opex-dashboard': 7, 'cirebon-kuring-cafe': 9, 'restaurant-management-system-api': 5, sinora: 8, 'tabe-lontara': 8 }
    for (const locale of ['en', 'id'] as const) {
      for (const [slug, count] of Object.entries(stops)) {
        const study = await getProjectBySlug(locale, slug)
        const { container, unmount } = render(study!.content)
        expect(container.querySelectorAll('.flow'), `${locale} ${slug}`).toHaveLength(1)
        expect(container.querySelectorAll('.flow-stop'), `${locale} ${slug}`).toHaveLength(count)
        expect(container.querySelector('.flow')!.textContent, `${locale} ${slug}`).not.toContain('·')
        unmount()
      }
    }
  })
})
