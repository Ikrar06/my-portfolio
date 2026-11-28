import { describe, expect, it } from 'vitest'
import { slugify } from '@/lib/content/headings'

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
