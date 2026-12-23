// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Morph } from '@/components/motion/morph'

describe('what is the same thing on two pages', () => {
  afterEach(() => vi.restoreAllMocks())

  it('gives up its name when it goes on to another project, so the card of the first one can have it', () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {})
    const peek = (slug: string) => (
      <Morph part="card" slug={slug}>
        <div>{slug}</div>
      </Morph>
    )
    // The peek beside the list goes from row to row; then a page with the card of the first row opens.
    const { rerender, unmount } = render(peek('tabe-lontara'))
    rerender(peek('sulo'))
    unmount()
    render(peek('tabe-lontara'))
    expect(said).not.toHaveBeenCalled()
  })
})
