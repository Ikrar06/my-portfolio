// @vitest-environment jsdom
import Link from 'next/link'
import { render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { CtaClose } from '@/components/site/cta-band'
import { Lost, LostWords } from '@/components/site/lost'
import { MotionProvider } from '@/components/motion/motion-provider'
import { featuredScene, hasScene, isFeatured } from '@/components/scene/featured'
import { STUDY_GROUNDS } from '@/components/scene/studies/registry'
import { CONTACT, CV_PATH } from '@/data/profile'
import { SEL } from '@/lib/brand/sel-geometry'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}))

const wrap = (node: React.ReactNode, locale: 'en' | 'id' = 'en') =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : id}>
      <MotionProvider>{node}</MotionProvider>
    </NextIntlClientProvider>,
  )

describe('the close of a case study', () => {
  it('asks the same question and offers the same two ways to act as the landing page, on the signal colour', () => {
    wrap(<CtaClose />, 'id')
    const close = screen.getByRole('region', { name: id.footer.statement })
    expect(close).toHaveAttribute('data-ground', 'signal')
    expect(close).toHaveTextContent(id.footer.writeNote)
    expect(within(close).getByRole('link', { name: id.footer.write })).toHaveAttribute('href', `mailto:${CONTACT.email}`)
    expect(within(close).getByRole('link', { name: id.footer.cv })).toHaveAttribute('href', CV_PATH)
  })

  it('has Sel beside the words as decoration, and neither the letter nor the poster', () => {
    const { container } = wrap(<CtaClose />)
    const sel = container.querySelector('svg[data-face]')!
    expect(sel).toHaveAttribute('aria-hidden', 'true')
    expect(sel.getAttribute('viewBox')).toBe(`${SEL.bbox.x} ${SEL.bbox.y} ${SEL.bbox.w} ${SEL.bbox.h}`)
    expect(container.querySelector('.letter, .cta-lockup, .cta-dot')).toBeNull()
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })
})

describe('the page for an address that leads nowhere', () => {
  const page = (
    <Lost>
      <LostWords title={en.notFound.title} body={en.notFound.body}>
        <Link href="/">{en.notFound.home}</Link>
      </LostWords>
      <LostWords as="p" lang="id" title={id.notFound.title} body={id.notFound.body}>
        <Link href="/id">{id.notFound.home}</Link>
      </LostWords>
    </Lost>
  )

  it('says what happened under one heading and gives the way home in each language', () => {
    wrap(page)
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(en.notFound.title)
    expect(screen.getByRole('link', { name: en.notFound.home })).toHaveAttribute('href', '/')
    const second = screen.getByRole('link', { name: id.notFound.home })
    expect(second).toHaveAttribute('href', '/id')
    expect(second.closest('[lang]')).toHaveAttribute('lang', 'id')
  })

  it('shows Sel with its brackets open by the brand pack\'s own measure, as decoration', () => {
    const { container } = wrap(page)
    const sel = container.querySelector('svg[data-pose="open"]')!
    expect(sel).toHaveAttribute('aria-hidden', 'true')
    const shifts = [...sel.querySelectorAll(':scope > g[transform]')].map((group) => group.getAttribute('transform'))
    expect(shifts).toEqual([`translate(${-SEL.openOffset} 0)`, `translate(${SEL.openOffset} 0)`])
    // The brackets themselves are the mark's own paths, untouched.
    expect(sel.querySelectorAll('path')).toHaveLength(2)
  })
})

describe('the scenes of the case studies', () => {
  it('gives every study outside the landing page\'s three a scene of its own, on one of the site\'s grounds', () => {
    expect(Object.keys(STUDY_GROUNDS)).toHaveLength(14)
    for (const [slug, ground] of Object.entries(STUDY_GROUNDS)) {
      expect(['contrast', 'signal', 'surface'], slug).toContain(ground)
      expect(hasScene(slug), slug).toBe(true)
      expect(isFeatured(slug), slug).toBe(false)
      expect(featuredScene(slug, 'name')?.ground).toBe(ground)
    }
  })

  it('keeps the landing page\'s scenes as they are, NYC 311 included after it left the cards, and has nothing for a slug it does not know', () => {
    for (const slug of ['pokja-ai-rag-assistant', 'sulo', 'nyc-311-data-mining', 'tabe-lontara']) expect(isFeatured(slug)).toBe(true)
    expect(featuredScene('tabe-lontara', 'name')?.ground).toBe('surface')
    expect(featuredScene('no-such-study', 'name')).toBeNull()
    expect(hasScene('no-such-study')).toBe(false)
  })
})
