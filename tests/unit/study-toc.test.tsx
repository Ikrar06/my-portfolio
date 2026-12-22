// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { readingAt, StudyToc } from '@/components/case-study/study-toc'
import { awardBadgeOf } from '@/data/work'

describe('which part of a study is being read', () => {
  it('is the last heading that passed the reading line, and none before the first', () => {
    expect(readingAt([500, 900, 1400], 225)).toBe(-1)
    expect(readingAt([80, 900, 1400], 225)).toBe(0)
    expect(readingAt([-600, 225, 700], 225)).toBe(1)
    expect(readingAt([-900, -500, -20], 225)).toBe(2)
  })
})

describe('the table of contents', () => {
  it('is plain links until the reader reaches the text', () => {
    render(<StudyToc label="On this page" labelLang="en" lang="id" headings={[{ id: 'a', text: 'First' }, { id: 'b', text: 'Second' }]} />)
    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['#a', '#b'])
    for (const link of links) expect(link).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('navigation', { name: 'On this page' })).toHaveAttribute('lang', 'en')
    expect(screen.getByRole('list')).toHaveAttribute('lang', 'id')
  })
})

describe('the award at the head of a study', () => {
  it('is said in the words of the card, in both languages, and only for the project that won it', () => {
    expect(awardBadgeOf('tabe-lontara', 'en')).toBe('1st place, Makassar Hackathon')
    expect(awardBadgeOf('tabe-lontara', 'id')).toBe('Juara 1, Makassar Hackathon')
    expect(awardBadgeOf('sulo', 'en')).toBeUndefined()
  })
})
