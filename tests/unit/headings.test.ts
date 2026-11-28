import { describe, expect, it } from 'vitest'
import { extractHeadings, slugify } from '@/lib/content/headings'

describe('slugify', () => {
  it.each([
    ['The problem', 'the-problem'],
    ['What I built, and why', 'what-i-built-and-why'],
    ['  Results: 86.67% accuracy  ', 'results-86-67-accuracy'],
    ['DQN vs. PPO', 'dqn-vs-ppo'],
    ['Hasil & dampak', 'hasil-dampak'],
    ['Élan vital', 'elan-vital'],
  ])('turns %j into %j', (text, slug) => {
    expect(slugify(text)).toBe(slug)
  })

  it('never returns an empty id', () => {
    expect(slugify('!!!')).toBe('section')
  })
})

describe('extractHeadings', () => {
  it('lists the level-2 headings in order, and nothing deeper or shallower', () => {
    const source = '# Title\n\n## The problem\n\ntext\n\n### A detail\n\n## The approach\n'
    expect(extractHeadings(source)).toEqual([
      { id: 'the-problem', text: 'The problem' },
      { id: 'the-approach', text: 'The approach' },
    ])
  })

  it('skips the frontmatter and anything inside a code fence', () => {
    const source = '---\ntitle: "x"\n---\n\n## Real\n\n```md\n## Not a heading\n```\n\n~~~\n## Nor this\n~~~\n\n## Also real\n'
    expect(extractHeadings(source).map((heading) => heading.text)).toEqual(['Real', 'Also real'])
  })

  it('gives repeated headings ids that differ', () => {
    const source = '## Results\n\n## Results\n\n## Results\n'
    expect(extractHeadings(source).map((heading) => heading.id)).toEqual(['results', 'results-2', 'results-3'])
  })

  it('reads the text of a heading without its inline markup or a trailing hash run', () => {
    const source = '## The **shared** `core` and [its apps](https://example.com) ##\n'
    expect(extractHeadings(source)).toEqual([{ id: 'the-shared-core-and-its-apps', text: 'The shared core and its apps' }])
  })

  it('is empty for a text with no sections', () => {
    expect(extractHeadings('Just a paragraph.')).toEqual([])
  })
})
