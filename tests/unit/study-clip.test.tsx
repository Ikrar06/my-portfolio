// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import { CaseStudy } from '@/components/case-study/case-study'
import { loadStudy } from '@/lib/content/study'
import { resolveClip } from '@/lib/content/clips'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
}))

describe('the clip of a study', () => {
  it('is found with its still picture when the files exist', async () => {
    const clip = await resolveClip({ src: '/videos/self-driving/training.mp4', poster: '/images/self-driving/training-split.png', caption: 'A caption.' })
    expect(clip).toMatchObject({ src: '/videos/self-driving/training.mp4', caption: 'A caption.' })
    expect(clip!.poster).toMatchObject({ src: '/images/self-driving/training-split.png', width: 2000, height: 700 })
  })

  it('is left out when the study names none, or names a file that is not there or is not a video', async () => {
    expect(await resolveClip(null)).toBeNull()
    expect(await resolveClip({ src: '/videos/self-driving/missing.mp4', poster: '', caption: '' })).toBeNull()
    expect(await resolveClip({ src: '/images/self-driving/training-split.png', poster: '', caption: '' })).toBeNull()
    expect(await resolveClip({ src: '../secrets.mp4', poster: '', caption: '' })).toBeNull()
  })

  it.each([
    ['en', en],
    ['id', id],
  ] as const)('is shown on the self-driving study (%s) as a video the visitor starts, with its caption', async (locale, messages) => {
    const study = await loadStudy(locale, 'self-driving-car-rl', 'project')
    expect(study!.clip).not.toBeNull()
    const { container } = render(
      <NextIntlClientProvider locale={locale} messages={messages}>
        <CaseStudy study={study!} section="project" />
      </NextIntlClientProvider>,
    )
    const video = container.querySelector('video')!
    expect(video).toHaveAttribute('controls')
    // It never starts by itself and loads nothing heavy until asked.
    expect(video).not.toHaveAttribute('autoplay')
    expect(video).toHaveAttribute('preload', 'none')
    expect(video).toHaveAttribute('poster')
    expect(video.querySelector('source')).toHaveAttribute('src', '/videos/self-driving/training.mp4')
    expect(video.querySelector('source')).toHaveAttribute('type', 'video/mp4')
    // Its size is known before it loads, so nothing jumps.
    expect(video).toHaveAttribute('width', '2000')
    expect(video).toHaveAttribute('height', '700')
    expect(screen.getByRole('heading', { name: messages.study.clip.title })).toBeInTheDocument()
    expect(video.closest('figure')!.querySelector('figcaption')!.textContent!.length).toBeGreaterThan(20)
    expect(video).toHaveAttribute('aria-label', messages.study.clip.label)
  })

  it('is not there on a study that names none', async () => {
    const study = await loadStudy('en', 'sulo', 'project')
    expect(study!.clip).toBeNull()
  })
})
