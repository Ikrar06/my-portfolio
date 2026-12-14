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
  it('draws a flow as an ordered list of its steps, the lines hidden from a screen reader', () => {
    const { container } = render(fenced(RESTAURANT))
    const list = screen.getByRole('list')
    expect(list.tagName).toBe('OL')
    const steps = within(list).getAllByRole('listitem')
    expect(steps.map((step) => step.textContent)).toEqual([
      'PENDING',
      'CONFIRMED',
      'PREPARING',
      'READY',
      'COMPLETED',
      'Branches off from PENDING:CANCELLED',
    ])
    expect(container.querySelector('pre')).toBeNull()
    for (const wire of container.querySelectorAll('.flow-wire, .flow-rail')) expect(wire).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('.flow')).toHaveAttribute('data-reveal', 'flow')
  })

  it('says where a branch comes from in Indonesian on an Indonesian study', () => {
    render(
      <FencedBlock locale="id">
        <code>{RESTAURANT}</code>
      </FencedBlock>,
    )
    expect(screen.getByText('Bercabang dari PENDING:')).toHaveClass('sr-only')
  })

  it('sets things that happen together as chips of one step, without the dot', () => {
    const { container } = render(fenced(CAFE_END))
    const chips = [...container.querySelectorAll('.flow-chip')].map((chip) => chip.textContent)
    expect(chips).toEqual(['Ingredients auto-deducted', 'Receipt printed', 'Customer can rate'])
    expect(container.textContent).not.toContain('·')
  })

  it('leaves code as code: a block with a language, or one that is not a flow', () => {
    const { container: tagged } = render(fenced('a → b\n', 'language-text'))
    expect(tagged.querySelector('pre > code')).toHaveTextContent('a → b')
    const { container: plain } = render(fenced('npm install\nnpm run dev\n'))
    expect(plain.querySelector('pre > code')).toBeInTheDocument()
    expect(plain.querySelector('.flow')).toBeNull()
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

  it('draws the flows of the Indonesian studies as well', async () => {
    for (const slug of ['iconnet-opex-dashboard', 'cirebon-kuring-cafe']) {
      const study = await getProjectBySlug('id', slug)
      const { container } = render(study!.content)
      expect(container.querySelectorAll('.flow'), slug).toHaveLength(1)
      expect(container.querySelector('.flow')!.textContent, slug).not.toContain('·')
    }
  })
})
