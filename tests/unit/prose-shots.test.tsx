import { describe, expect, it } from 'vitest'
import { PROSE_SHOTS, proseShots } from '@/components/case-study/prose/remark-shots'
import { isFeatured } from '@/components/scene/featured'
import { loadStudy } from '@/lib/content/study'
import { routing } from '@/i18n/routing'

type Child = { type: string; url?: string; alt?: string; value?: string }
const image = (url: string, alt = ''): Child => ({ type: 'image', url, alt })
const paragraph = (...children: Child[]) => ({ type: 'paragraph', children })
const text = (value: string): Child => ({ type: 'text', value })
const [A, B] = ['/images/tabe-lontara/warga-bicara.webp', '/images/tabe-lontara/warga-ketik.webp']

describe('images set in the text of a study', () => {
  it('turns a paragraph of nothing but images into one figure, with the words the study has for them', async () => {
    const { plugin, placed } = proseShots({ [A]: 'By voice.' })
    const tree = await plugin()({ type: 'root', children: [paragraph(image(A), text('\n'), image(B)), paragraph(text('Words.'))] })
    expect(tree.children?.map((node) => node.type)).toEqual(['mdxJsxFlowElement', 'paragraph'])
    expect(tree.children?.[0]).toMatchObject({ name: PROSE_SHOTS, attributes: [{ type: 'mdxJsxAttribute', name: 'sources', value: `${A} ${B}` }] })
    expect(placed.get(A)).toMatchObject({ width: 780, height: 1688, caption: 'By voice.' })
    expect(placed.get(B)?.caption).toBeUndefined()
  })

  it('leaves an image among words where it is, and leaves out a file that is not there', async () => {
    const { plugin, placed } = proseShots({})
    const inline = paragraph(text('See '), image(A))
    const tree = await plugin()({ type: 'root', children: [inline, paragraph(image('/images/no-such-file.png'))] })
    expect(tree.children).toEqual([inline])
    expect(placed.size).toBe(0)
  })
})

/** The studies whose text has images of its own. */
const ILLUSTRATED = ['tabe-lontara', 'sulo', 'agent-hub', 'sinora', 'cirebon-kuring-cafe', 'iconnet-opex-dashboard', 'iconnet-sales-dashboard', 'self-driving-car-rl']

describe('the illustrated studies', () => {
  for (const slug of ILLUSTRATED) {
    it(`${slug} has the same images at the same places in both languages, each in words, and none of them twice`, async () => {
      const [en, id] = await Promise.all(routing.locales.map((locale) => loadStudy(locale, slug, 'project')))
      const placed = en!.placed.map(({ src }) => src)
      expect(placed.length).toBeGreaterThan(0)
      expect(new Set(placed).size).toBe(placed.length)
      expect(id!.placed.map(({ src }) => src)).toEqual(placed)
      for (const study of [en!, id!]) {
        for (const { caption } of study.placed) expect(caption).toMatch(/\S/)
        // The landing page's own studies open on their scene and show no cover.
        if (!isFeatured(slug)) expect(placed).not.toContain(study.cover?.src)
        const below = study.galleries.flatMap((gallery) => gallery.images.map(({ src }) => src))
        expect(below.filter((src) => placed.includes(src))).toEqual([])
      }
    })
  }
})
