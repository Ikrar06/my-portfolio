import { useLocale, useTranslations } from 'next-intl'
import type { Clip } from '@/lib/content/clips'

/**
 * A short recording of the thing working: a video the visitor starts, never
 * one that starts by itself, with a still in its place until then and nothing
 * heavy loaded before it is asked for. Its size comes from the still, so the
 * page does not jump when it loads.
 */
export function StudyClip({ clip, lang }: { clip: Clip | null; lang: string }) {
  const t = useTranslations('study.clip')
  const pageLocale = useLocale()
  if (!clip) return null

  return (
    <section className="mt-16">
      <h2 lang={pageLocale} className="border-b border-line pb-4 text-heading">
        {t('title')}
      </h2>
      <figure className="mt-6">
        <video
          controls
          playsInline
          muted
          preload="none"
          poster={clip.poster?.src}
          width={clip.poster?.width}
          height={clip.poster?.height}
          aria-label={t('label')}
          className="h-auto w-full border border-line bg-bg"
        >
          <source src={clip.src} type="video/mp4" />
        </video>
        {clip.caption ? (
          <figcaption lang={lang} className="mt-3 max-w-[70ch] text-small text-muted text-pretty">
            {clip.caption}
          </figcaption>
        ) : null}
      </figure>
    </section>
  )
}
