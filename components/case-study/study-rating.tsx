import type { CSSProperties } from 'react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import type { Rating } from '@/lib/mdx'

/** The average, to one decimal, as it is said: 4.6. */
export const averageOf = ({ scores }: Rating) => Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10

/** How much of each cell of the scale the average fills, from 0 to 1. */
export const fillsOf = (rating: Rating) => {
  const average = averageOf(rating)
  return Array.from({ length: rating.scale }, (_, index) => Math.round(Math.min(1, Math.max(0, average - index)) * 100) / 100)
}

/**
 * How helpful the students who answered a survey say the work is: the
 * average out of the scale, a row of cells it fills, and how many answered.
 * The cells repeat the number for the eye only.
 */
export function StudyRating({ rating }: { rating: Rating }) {
  const t = useTranslations('study.voices')
  const format = useFormatter()
  const pageLocale = useLocale()

  return (
    <div data-rating lang={pageLocale} className="study-rating">
      <p className="font-mono text-label uppercase text-subtle">{t('question')}</p>
      <div className="study-rating-row">
        <p className="study-rating-score">
          <span className="study-rating-number tabular-nums">{format.number(averageOf(rating), { maximumFractionDigits: 1 })}</span>{' '}
          <span className="text-muted">{t('outOf', { scale: rating.scale })}</span>
        </p>
        <div aria-hidden="true" data-cells className="study-rating-cells">
          {fillsOf(rating).map((fill, index) => (
            <span key={index} data-cell className="study-rating-cell" style={{ '--fill': String(fill), '--i': index } as CSSProperties} />
          ))}
        </div>
      </div>
      <p className="mt-2 text-small text-muted">{t('count', { count: rating.scores.length })}</p>
    </div>
  )
}
