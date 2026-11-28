import { useLocale, useTranslations } from 'next-intl'
import { StudyFigure } from '@/components/case-study/study-figure'
import { StudyFoot } from '@/components/case-study/study-foot'
import { StudyExtras } from '@/components/case-study/study-gallery'
import { StudyHeader } from '@/components/case-study/study-header'
import { StudySummary } from '@/components/case-study/study-summary'
import { Link } from '@/i18n/navigation'
import type { Study, StudySection } from '@/lib/content/study'

type CaseStudyProps = {
  study: Study
  section: StudySection
}

/**
 * One template for engineering and design case studies: a sheet with the
 * title and facts, the study in short, a figure or cover, the text beside its
 * table of contents, then galleries and the neighbouring studies.
 *
 * `lang` follows the language of the text that was loaded, so an untranslated
 * study is announced as English even on an Indonesian page; the template's
 * own labels carry the page's language.
 */
export function CaseStudy({ study, section }: CaseStudyProps) {
  const t = useTranslations('study')
  const tFallback = useTranslations('fallback')
  const pageLocale = useLocale()
  const { meta, headings } = study

  return (
    <article lang={meta.locale} className="mx-auto max-w-[80rem] px-6 pb-20 pt-4 md:px-10 md:pb-28">
      <p lang={pageLocale}>
        <Link href={`/${section}`} className="inline-flex min-h-11 items-center font-mono text-label uppercase text-muted hover:text-fg">
          {t(`back.${section}`)}
        </Link>
      </p>
      {meta.isFallback ? (
        <p role="note" lang={pageLocale} className="mb-4 border border-line px-4 py-3 text-[0.9375rem] text-muted">
          {tFallback('notice')}
        </p>
      ) : null}
      <StudyHeader meta={meta} />
      <StudySummary meta={meta} />
      <StudyFigure slug={meta.slug} cover={study.cover} coverAlt={t('coverAlt', { title: meta.title })} />
      <div className="mt-14 grid gap-x-10 gap-y-8 lg:grid-cols-12">
        {headings.length > 0 ? (
          <nav aria-label={t('toc')} lang={pageLocale} className="min-w-0 self-start lg:sticky lg:top-6 lg:col-span-3">
            <p aria-hidden="true" className="font-mono text-label uppercase text-subtle">
              {t('toc')}
            </p>
            <ol lang={meta.locale} className="mt-2 border-t border-line">
              {headings.map((heading) => (
                <li key={heading.id} className="border-b border-line">
                  <a href={`#${heading.id}`} className="flex min-h-11 items-center py-2 text-[0.9375rem] text-muted hover:text-fg">
                    {heading.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
        <div className={`prose min-w-0 max-w-[56ch] ${headings.length > 0 ? 'lg:col-span-9' : 'lg:col-span-12'}`}>{study.content}</div>
      </div>
      <StudyExtras meta={meta} galleries={study.galleries} />
      <StudyFoot section={section} previous={study.previous} next={study.next} titleLocale={meta.locale} />
    </article>
  )
}
