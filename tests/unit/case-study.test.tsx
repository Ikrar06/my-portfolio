// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { CaseStudy } from '@/components/case-study/case-study'
import { featuredScene } from '@/components/scene/featured'
import { loadStudy, type Study, type StudySection } from '@/lib/content/study'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
}))

async function renderStudy(slug: string, section: StudySection = 'project', locale: 'en' | 'id' = 'en') {
  const study = await loadStudy(locale, slug, section)
  if (!study) throw new Error(`No study ${slug}`)
  const view = render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : id}>
      <CaseStudy study={study} section={section} />
    </NextIntlClientProvider>,
  )
  return { study, ...view }
}

const t = en.study

describe('CaseStudy', () => {
  it('opens with the kind of work and the year, then the title as the one top-level heading with no mark beside it, and the summary', async () => {
    const { study, container } = await renderStudy('sulo')
    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent(study.meta.title)
    expect(screen.getByText(study.meta.summary)).toBeInTheDocument()
    const above = headings[0].previousElementSibling as HTMLElement
    expect(within(above).getByText(study.meta.category)).toBeInTheDocument()
    expect(above.querySelector('[data-fact="year"]')).toHaveTextContent(String(study.meta.year))
    // The title stands alone: Sel marks sections, not the name of a project.
    expect(headings[0].querySelector('svg')).toBeNull()
    expect(above.querySelector('svg')).toBeNull()
    expect(container.querySelector('article')).toHaveAttribute('lang', 'en')
  })

  it('leads back to the index of its section', async () => {
    await renderStudy('sulo')
    const back = screen.getByRole('link', { name: t.back.project })
    expect(back).toHaveAttribute('href', '/project')
    expect(back.className).not.toMatch(/uppercase/)
    expect(back.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
  })

  it('draws the rules of the fact block as cell borders, so an empty track is ground and not a slab of line colour', async () => {
    await renderStudy('sulo')
    const facts = screen.getByRole('group', { name: t.facts.label })
    expect(facts.className).not.toMatch(/bg-line/)
    expect(facts.querySelector('dl')?.className).not.toMatch(/gap-px/)
  })

  it('ends the way forward with the stepping arrow and starts the way back with the back arrow, each inside its title line', async () => {
    // A study from the middle of the index: the newest has nothing before it.
    const { study } = await renderStudy('nyc-311-data-mining')
    const foot = screen.getByRole('navigation', { name: t.foot.label })
    if (!study.previous || !study.next) throw new Error('this study should have one on both sides')
    const [previous, next] = within(foot).getAllByRole('link')
    const forward = next.querySelector('svg.arrow-slide') as SVGElement
    // The arrow is bound to the last word of the title, so the two wrap together.
    expect(forward.parentElement?.className).toMatch(/whitespace-nowrap/)
    expect(forward.parentElement).toHaveTextContent(study.next.title.trim().split(/\s+/).at(-1)!)
    expect(next).toHaveTextContent(study.next.title)
    const back = previous.querySelector('svg') as SVGElement
    expect(back.getAttribute('class')).toMatch(/arrow-back/)
    expect(back.parentElement).toHaveTextContent(study.previous.title)
  })

  it('shows a fact only when the study states it', async () => {
    const { study } = await renderStudy('sulo')
    const facts = screen.getByRole('group', { name: t.facts.label })
    const terms = within(facts).getAllByRole('term').map((term) => term.textContent)
    // The year and the kind of work stand over the title, so they are not said twice.
    expect(terms).toEqual([t.facts.role, t.facts.duration, t.facts.team, t.facts.client])
    expect(study.meta.role).not.toBe('')
    for (const definition of within(facts).getAllByRole('definition')) expect(definition.textContent?.trim()).not.toBe('')
  })

  it('states the problem, the approach and the result side by side, each only if written', async () => {
    const { study } = await renderStudy('sulo')
    const summary = screen.getByRole('region', { name: t.summary.label })
    expect(within(summary).getAllByRole('term').map((term) => term.textContent)).toEqual([t.summary.problem, t.summary.approach, t.summary.result])
    expect(within(summary).queryByRole('heading')).toBeNull()
    expect(within(summary).getByText(study.meta.challenges)).toBeInTheDocument()
    expect(within(summary).getByText(study.meta.solutions)).toBeInTheDocument()
    expect(within(summary).getByText(study.meta.impact)).toBeInTheDocument()
  })

  it('lists what it was built with', async () => {
    const { study } = await renderStudy('sulo')
    const stack = screen.getByRole('list', { name: t.stack })
    expect(within(stack).getAllByRole('listitem').map((item) => item.textContent)).toEqual(study.meta.tools)
  })

  it('links to the live site and the code when the study has them, in a new tab', async () => {
    const { study } = await renderStudy('sulo')
    const links = screen.getByRole('list', { name: t.links.label })
    const repo = within(links).getByRole('link', { name: t.links.repo })
    expect(repo).toHaveAttribute('href', study.meta.githubUrl)
    expect(repo).toHaveAttribute('target', '_blank')
    expect(repo).toHaveAttribute('rel', 'noopener noreferrer')
    expect(within(links).getByRole('link', { name: t.links.live })).toHaveAttribute('href', study.meta.liveUrl)
    // They are the way out of the study, so they read as actions: seeing it live is the main one.
    expect(within(links).getByRole('link', { name: t.links.live })).toHaveAttribute('data-variant', 'primary')
    expect(repo).toHaveAttribute('data-variant', 'secondary')
    // They stand at the head of the study, under its title, where a visitor looks first: not down beside the tool list.
    const head = screen.getByRole('heading', { level: 1 }).closest('header')!
    expect(head.contains(links)).toBe(true)
    expect(document.getElementById('study-stack')!.closest('[data-reveal]')!.querySelector('a')).toBeNull()
  })

  it('shows how often the apps were downloaded when GitHub has counted, and nothing when it has not', async () => {
    const study = await loadStudy('en', 'sulo', 'project')
    expect(study!.meta.releases).toBe('Ikrar06/sulo')
    const show = (downloads: Study['downloads']) =>
      render(
        <NextIntlClientProvider locale="en" messages={en}>
          <CaseStudy study={{ ...study!, downloads }} section="project" />
        </NextIntlClientProvider>,
      )
    const without = show(null)
    expect(screen.queryByRole('group', { name: t.downloads.label })).toBeNull()
    without.unmount()
    show({ total: 1742, android: 1637, iphone: 68, extension: 37, releases: 2 })
    const block = screen.getByRole('group', { name: t.downloads.label })
    expect(block).toHaveTextContent('1,742')
    expect(block).toHaveTextContent('1,637')
    expect(block).toHaveTextContent(t.downloads.android)
    // It says where the number comes from and what it leaves out.
    expect(block).toHaveTextContent('2 releases')
    expect(block).toHaveTextContent('Chrome Web Store')
  })

  it('sets the downloads on the signal ground, the total first, with one bar split by how many came from each kind', async () => {
    const study = await loadStudy('en', 'sulo', 'project')
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <CaseStudy study={{ ...study!, downloads: { total: 1200, android: 900, iphone: 300, extension: 0, releases: 3 } }} section="project" />
      </NextIntlClientProvider>,
    )
    const block = screen.getByRole('group', { name: t.downloads.label })
    expect(block).toHaveAttribute('data-ground', 'signal')
    expect(within(block).getAllByRole('definition').map((value) => value.textContent)).toEqual(['1,200', '900', '300'])
    const bar = block.querySelector('[data-share]') as HTMLElement
    expect(bar).toHaveAttribute('aria-hidden', 'true')
    // A kind nobody downloaded has no piece of the bar; the others are as long as their share.
    const pieces = [...bar.children] as HTMLElement[]
    expect(pieces.map((piece) => piece.dataset.kind)).toEqual(['android', 'iphone'])
    expect(pieces.map((piece) => piece.style.flexGrow)).toEqual(['900', '300'])
  })

  it('quotes the students who use Sulo, without names, each in the words they wrote, with a translation under it on the English page', async () => {
    const { study } = await renderStudy('sulo')
    const voices = screen.getByRole('region', { name: t.voices.label })
    const quotes = within(voices).getAllByRole('blockquote' as never)
    expect(quotes).toHaveLength(study.meta.voices.length)
    expect(study.meta.voices.length).toBeGreaterThanOrEqual(3)
    for (const [index, voice] of study.meta.voices.entries()) {
      const quote = voices.querySelectorAll('blockquote')[index]
      const original = quote.querySelector('[data-original]') as HTMLElement
      expect(original).toHaveTextContent(voice.quote)
      expect(original).toHaveAttribute('lang', voice.lang)
      expect(voice.who).toMatch(/^Student, /)
      expect(quote.closest('figure')).toHaveTextContent(voice.who)
      // A quote already in English needs no translation; one in Indonesian has it, in English, under the original.
      if (voice.lang === 'en') expect(quote.querySelector('[data-translation]')).toBeNull()
      else expect(quote.querySelector('[data-translation]')).toHaveAttribute('lang', 'en')
    }
    // No email address and no name of a student is shown.
    expect(voices.textContent).not.toMatch(/@/)
  })

  it('shows the Indonesian page the same quotes with no translation, and a study without quotes shows none', async () => {
    const { unmount } = await renderStudy('sulo', 'project', 'id')
    const voices = screen.getByRole('region', { name: id.study.voices.label })
    expect(voices.querySelectorAll('[data-translation]')).toHaveLength(0)
    expect(voices).toHaveTextContent('Mahasiswa, iPhone')
    unmount()
    await renderStudy('agent-hub')
    expect(screen.queryByRole('region', { name: t.voices.label })).toBeNull()
  })

  it('shows how helpful the students rated Sulo: the average of their scores out of the scale, how many answered, and a bar of as many cells as the scale', async () => {
    const { study } = await renderStudy('sulo')
    const { scores, scale } = study.meta.rating!
    expect(scores).toHaveLength(18)
    expect(scale).toBe(5)
    const voices = screen.getByRole('region', { name: t.voices.label })
    const rating = voices.querySelector('[data-rating]') as HTMLElement
    expect(rating).toHaveTextContent('4.7')
    expect(rating).toHaveTextContent(t.voices.outOf.replace('{scale}', '5'))
    expect(rating).toHaveTextContent('18 students')
    const cells = [...rating.querySelectorAll<HTMLElement>('[data-cell]')]
    expect(cells).toHaveLength(5)
    // Four whole cells and seven tenths of the last: 4.7.
    expect(cells.map((cell) => cell.style.getPropertyValue('--fill'))).toEqual(['1', '1', '1', '1', '0.7'])
    expect(rating.querySelector('[data-cells]')).toHaveAttribute('aria-hidden', 'true')
  })

  it('writes the average the Indonesian way on the Indonesian page', async () => {
    await renderStudy('sulo', 'project', 'id')
    const rating = document.querySelector('[data-rating]') as HTMLElement
    expect(rating).toHaveTextContent('4,7')
    expect(rating).toHaveTextContent('18 mahasiswa')
  })

  it.each(['pokja-ai-rag-assistant', 'iconnet-opex-dashboard', 'iconnet-sales-dashboard'])('offers no link for %s, whose code is private', async (slug) => {
    const { container } = await renderStudy(slug)
    expect(screen.queryByRole('list', { name: t.links.label })).toBeNull()
    expect(container.innerHTML).not.toMatch(/github\.com\/(Yanxe01\/dashboard-iconnet|Ikrar06\/iconnet-sales)/)
  })

  it('has a table of contents that points at the sections of the body', async () => {
    const { study, container } = await renderStudy('sulo')
    const toc = screen.getByRole('navigation', { name: t.toc })
    const links = within(toc).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(study.headings.map((heading) => heading.text))
    for (const link of links) expect(container.querySelector(link.getAttribute('href') ?? '')).not.toBeNull()
  })

  it('opens a featured study with the scene its card has on the landing page, in place of a cover, and shows the cover of one that has a cover', async () => {
    const featured = await renderStudy('pokja-ai-rag-assistant')
    expect(featured.container.querySelector('header [data-study-scene][data-ground="contrast"] [data-scene]')).not.toBeNull()
    expect(featured.container.querySelector('[data-cover]')).toBeNull()
    featured.unmount()
    const withCover = await renderStudy('chatbot-pustu')
    const cover = withCover.container.querySelector('[data-cover] img') as HTMLImageElement
    expect(cover).toHaveAttribute('alt', t.coverAlt.replace('{title}', withCover.study.meta.title))
    expect(Number(cover.getAttribute('width'))).toBeGreaterThan(0)
    expect(Number(cover.getAttribute('height'))).toBeGreaterThan(0)
  })

  it('shows neither figure nor cover nor gallery for a study with no images yet, and nothing broken', async () => {
    const { container } = await renderStudy('dehazing-dcp-from-scratch')
    expect(container.querySelector('[data-cover]')).toBeNull()
    expect(container.querySelector('[data-gallery]')).toBeNull()
    expect(container.querySelectorAll('img')).toHaveLength(0)
  })

  it('shows the galleries of a design study, each named, every image described and sized', async () => {
    const { study, container } = await renderStudy('gdgoc', 'design')
    const galleries = [...container.querySelectorAll('[data-gallery]')]
    expect(galleries).toHaveLength(study.galleries.length)
    expect(galleries.length).toBeGreaterThan(0)
    for (const gallery of galleries) {
      expect(within(gallery as HTMLElement).getByRole('heading', { level: 2 })).not.toBeEmptyDOMElement()
      for (const image of gallery.querySelectorAll('img')) {
        expect(image.getAttribute('alt')).toMatch(/\S/)
        expect(Number(image.getAttribute('width'))).toBeGreaterThan(0)
        expect(image).toHaveAttribute('loading', 'lazy')
      }
    }
    expect(screen.getByRole('link', { name: t.back.design })).toHaveAttribute('href', '/design')
  })

  it('shows no quotation for a study whose testimonial was left empty', async () => {
    const { container } = await renderStudy('gdgoc', 'design')
    expect(container.querySelector('blockquote')).toBeNull()
    expect(screen.queryByRole('heading', { name: t.testimonial })).toBeNull()
  })

  it('quotes a testimonial with who said it, when a study has one', async () => {
    const study = await loadStudy('en', 'gdgoc', 'design')
    const quoted = { ...study!, meta: { ...study!.meta, testimonial: { quote: 'It did what we asked.', author: 'A. Client', role: 'Lead', company: '' } } }
    const { container } = render(
      <NextIntlClientProvider locale="en" messages={en}>
        <CaseStudy study={quoted} section="design" />
      </NextIntlClientProvider>,
    )
    expect(container.querySelector('blockquote')).toHaveTextContent('It did what we asked.')
    expect(container.querySelector('blockquote + figcaption')).toHaveTextContent('A. Client, Lead')
  })

  it('ends with the studies on either side', async () => {
    const { study } = await renderStudy('sulo')
    const foot = screen.getByRole('navigation', { name: t.foot.label })
    if (study.previous) expect(within(foot).getByRole('link', { name: new RegExp(study.previous.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })).toHaveAttribute('href', `/project/${study.previous.slug}`)
    if (study.next) expect(within(foot).getByRole('link', { name: new RegExp(study.next.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })).toHaveAttribute('href', `/project/${study.next.slug}`)
    expect(study.previous ?? study.next).not.toBeNull()
  })

  it('on an Indonesian page keeps an untranslated study marked as English, with the notice and labels in Indonesian', async () => {
    // The English study, shown where an Indonesian one was asked for: what the loader returns for a study with no translation.
    const english = await loadStudy('en', 'sulo', 'project')
    const untranslated = { ...english!, meta: { ...english!.meta, isFallback: true } }
    const { container } = render(
      <NextIntlClientProvider locale="id" messages={id}>
        <CaseStudy study={untranslated} section="project" />
      </NextIntlClientProvider>,
    )
    expect(container.querySelector('article')).toHaveAttribute('lang', 'en')
    const note = screen.getByRole('note')
    expect(note).toHaveTextContent(id.fallback.notice)
    expect(note).toHaveAttribute('lang', 'id')
    const facts = screen.getByRole('group', { name: id.study.facts.label })
    expect(facts.closest('[lang="id"]')).not.toBeNull()
    expect(screen.getByRole('link', { name: id.study.back.project })).toHaveAttribute('href', '/id/project')
  })

  it('shows a translated study in Indonesian from top to bottom, with no notice', async () => {
    const { study, container } = await renderStudy('sulo', 'project', 'id')
    expect(container.querySelector('article')).toHaveAttribute('lang', 'id')
    expect(screen.queryByRole('note')).toBeNull()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sulo: Teman Belajar untuk Mahasiswa Unhas')
    expect(study.headings.map((heading) => heading.text)).toEqual(['Tugas yang tersebar di tiap halaman mata kuliah', 'Cara Sulo menjaga kepercayaan', 'Yang didapat mahasiswa'])
  })

  it('calls the images of an engineering study its screens and sets them in one row that scrolls sideways', async () => {
    const { container, study } = await renderStudy('sulo')
    const gallery = container.querySelector('[data-gallery="final"]') as HTMLElement
    expect(within(gallery).getByRole('heading', { level: 2 })).toHaveTextContent(t.galleries.screens)
    // The thirteen screens of the study, less the ones that stand in its text.
    const left = 13 - study.placed.length
    const strip = within(gallery).getByRole('region', { name: t.galleries.screens })
    // A region that scrolls must be reachable by keyboard, so the arrow keys can move it.
    expect(strip).toHaveAttribute('tabindex', '0')
    expect(within(strip).getAllByRole('listitem')).toHaveLength(left)
    expect(gallery).toHaveTextContent(String(left))
  })

  it('loads the picture it opens on at once, and the same one on a card of the landing page only when it is near', async () => {
    for (const slug of ['sulo', 'tabe-lontara']) {
      const loading = (root: Element) => [...root.querySelectorAll('[data-scene] img')].map((image) => image.getAttribute('loading'))
      const { container, unmount } = await renderStudy(slug)
      const pictures = loading(container)
      expect(pictures.length, slug).toBeGreaterThan(0)
      expect(new Set(pictures), slug).toEqual(new Set(['eager']))
      unmount()
      const card = render(
        <NextIntlClientProvider locale="en" messages={en}>
          {featuredScene(slug, slug)!.visual}
        </NextIntlClientProvider>,
      )
      expect(new Set(loading(card.container)), slug).toEqual(new Set(['lazy']))
      card.unmount()
    }
  })

  it('keeps calling the images of a design study its final designs', async () => {
    const { container } = await renderStudy('saung-waste-management-design', 'design')
    const gallery = container.querySelector('[data-gallery="final"]') as HTMLElement
    expect(within(gallery).getByRole('heading', { level: 2 })).toHaveTextContent(t.galleries.final)
  })

  it('says what each screen is, in the words of the study, and uses those words to describe the image', async () => {
    const { study, container } = await renderStudy('sulo')
    const images = study.galleries[0].images
    expect(images.every((image) => (image.caption ?? '').length > 10)).toBe(true)
    const first = container.querySelector('[data-gallery="final"] li') as HTMLElement
    expect(first).toHaveTextContent(images[0].caption!)
    // The caption is on the page as text, so the image itself is not described a second time.
    expect(first.querySelector('img')).toHaveAttribute('alt', '')
  })

  it('has the same screens, with captions in Indonesian, on the Indonesian site', async () => {
    const english = await loadStudy('en', 'sulo', 'project')
    const indonesian = await loadStudy('id', 'sulo', 'project')
    const [a, b] = [english!.galleries[0].images, indonesian!.galleries[0].images]
    expect(b.map((image) => image.src)).toEqual(a.map((image) => image.src))
    expect(b.every((image, index) => image.caption && image.caption !== a[index].caption)).toBe(true)
  })
})

