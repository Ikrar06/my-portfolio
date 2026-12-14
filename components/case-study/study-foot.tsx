import { useLocale, useTranslations } from 'next-intl'
import { ArrowTitle } from '@/components/case-study/arrow-title'
import { BackArrow } from '@/components/sheet/arrow'
import { Link } from '@/i18n/navigation'
import type { Neighbour, StudySection } from '@/lib/content/study'

type StudyFootProps = {
  section: StudySection
  previous: Neighbour | null
  next: Neighbour | null
  /** The language the neighbours' titles are written in. */
  titleLocale: string
}

/**
 * The studies on either side of this one, in the order of the index: two
 * cards, the earlier one on the left and the later one on the right. A study
 * at the end of the index has one.
 */
export function StudyFoot({ section, previous, next, titleLocale }: StudyFootProps) {
  const t = useTranslations('study.foot')
  const pageLocale = useLocale()
  if (!previous && !next) return null

  return (
    <nav aria-label={t('label')} lang={pageLocale} className="mt-20 grid gap-5 sm:grid-cols-2 md:mt-28 md:gap-8">
      {previous ? (
        <Link href={`/${section}/${previous.slug}`} data-way="previous" className="study-way">
          <span className="font-mono text-label uppercase text-subtle">{t('previous')}</span>
          <span lang={titleLocale} className="text-h3 text-balance">
            <BackArrow className="mr-3 inline-block" />
            {previous.title}
          </span>
        </Link>
      ) : (
        <span className="max-sm:hidden" />
      )}
      {next ? (
        <Link href={`/${section}/${next.slug}`} data-way="next" className="study-way sm:items-end sm:text-right">
          <span className="font-mono text-label uppercase text-subtle">{t('next')}</span>
          <ArrowTitle title={next.title} lang={titleLocale} />
        </Link>
      ) : null}
    </nav>
  )
}
