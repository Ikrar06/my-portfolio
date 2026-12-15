import { useLocale, useTranslations } from 'next-intl'
import { StudyRating } from '@/components/case-study/study-rating'
import type { Rating, Voice } from '@/lib/mdx'

/**
 * What students who use the work wrote about it, unnamed: their words as they
 * wrote them in plain quotation marks, who they are in a word and the device,
 * and, on a page in another language than the quote, a translation under it.
 * When the study has a rating, how helpful they scored the work comes first.
 */
export function StudyVoices({ voices, rating = null }: { voices: readonly Voice[]; rating?: Rating | null }) {
  const t = useTranslations('study.voices')
  const pageLocale = useLocale()
  if (voices.length === 0) return null

  return (
    <section aria-labelledby="study-voices" data-reveal className="study-voices">
      <p lang={pageLocale} id="study-voices" className="font-mono text-label uppercase text-subtle">
        {t('label')}
      </p>
      {rating ? <StudyRating rating={rating} /> : null}
      <div className="study-voices-list">
        {voices.map((voice) => (
          <figure key={voice.quote} className="study-voice">
            <blockquote>
              <p data-original lang={voice.lang} className="study-voice-quote">
                “{voice.quote}”
              </p>
              {voice.lang !== pageLocale && voice.translation ? (
                <p data-translation lang={pageLocale} className="mt-3 text-small text-muted text-pretty">
                  {voice.translation}
                </p>
              ) : null}
            </blockquote>
            <figcaption lang={pageLocale} className="mt-6 font-mono text-label uppercase text-subtle">
              {voice.who}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
