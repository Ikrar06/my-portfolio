import { useLocale, useTranslations } from 'next-intl'
import { ArrowTitle } from '@/components/case-study/arrow-title'
import { BackArrow } from '@/components/landing/work-entry'
import { Link } from '@/i18n/navigation'
import type { Neighbour, StudySection } from '@/lib/content/study'

type StudyFootProps = {
  section: StudySection
  previous: Neighbour | null
  next: Neighbour | null
  /** The language the neighbours' titles are written in. */
  titleLocale: string
}

/** The studies on either side of this one, in the order of the index. */
export function StudyFoot({ section, previous, next, titleLocale }: StudyFootProps) {
  const t = useTranslations('study.foot')
  const pageLocale = useLocale()
  if (!previous && !next) return null

  const cell = (direction: 'previous' | 'next', neighbour: Neighbour | null) =>
    neighbour ? (
      <Link
        href={`/${section}/${neighbour.slug}`}
        className={`group flex min-h-11 flex-col gap-1 py-5 ${direction === 'next' ? 'sm:items-end sm:text-right' : ''}`}
      >
        <span lang={pageLocale} className="font-mono text-label uppercase text-subtle">
          {t(direction)}
        </span>
        {direction === 'next' ? (
          <ArrowTitle title={neighbour.title} lang={titleLocale} />
        ) : (
          <span>
            <BackArrow className="mr-2 inline-block" />
            <span lang={titleLocale} className="text-heading underline decoration-line underline-offset-[0.25em] group-hover:decoration-fg">
              {neighbour.title}
            </span>
          </span>
        )}
      </Link>
    ) : (
      <span />
    )

  return (
    <nav aria-label={t('label')} lang={pageLocale} className="mt-20 grid gap-x-10 border-y border-line sm:grid-cols-2">
      {cell('previous', previous)}
      {cell('next', next)}
    </nav>
  )
}
