import { useLocale, useTranslations } from 'next-intl'
import { DrawnFigure, StudyCover, hasDrawnFigure } from '@/components/case-study/study-figure'
import { StudyFoot } from '@/components/case-study/study-foot'
import { StudyExtras } from '@/components/case-study/study-gallery'
import { StudyHeader } from '@/components/case-study/study-header'
import { StudyClip } from '@/components/case-study/study-clip'
import { StudyDownloads } from '@/components/case-study/study-downloads'
import { StudyPoints, StudyStack } from '@/components/case-study/study-summary'
import { BackArrow } from '@/components/landing/work-entry'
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
  const drawn = hasDrawnFigure(meta.slug)

  return (
    <article lang={meta.locale} className="mx-auto max-w-[80rem] px-6 pb-20 pt-4 md:px-10 md:pb-28">
      <p lang={pageLocale}>
        <Link
          href={`/${section}`}
          className="group inline-flex min-h-11 items-center gap-2 text-small text-fg underline decoration-line underline-offset-[0.3em] hover:decoration-fg"
        >
          <BackArrow />
          {t(`back.${section}`)}
        </Link>
      </p>
      {meta.isFallback ? (
        <p role="note" lang={pageLocale} className="mb-4 border border-line px-4 py-3 text-small text-muted">
          {tFallback('notice')}
        </p>
      ) : null}
      <StudyHeader meta={meta} />
      {drawn ? (
        <div className="mt-12 grid gap-x-10 gap-y-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <DrawnFigure slug={meta.slug} />
          </div>
          <div className="lg:col-span-5">
            <StudyPoints meta={meta} stacked />
          </div>
        </div>
      ) : (
        <div className="mt-12">
          <StudyPoints meta={meta} />
        </div>
      )}
      <StudyStack meta={meta} />
      <StudyDownloads downloads={study.downloads} />
      {drawn ? null : <StudyCover cover={study.cover} alt={t('coverAlt', { title: meta.title })} />}
      <div className="mt-14 grid gap-x-10 gap-y-8 lg:grid-cols-12">
        {headings.length > 0 ? (
          <nav aria-label={t('toc')} lang={pageLocale} className="min-w-0 self-start lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:col-span-3 lg:max-h-[calc(100dvh-var(--header-height)-3rem)] lg:overflow-y-auto">
            <p aria-hidden="true" className="font-mono text-label uppercase text-subtle">
              {t('toc')}
            </p>
            <ol lang={meta.locale} className="mt-2 border-t border-line">
              {headings.map((heading) => (
                <li key={heading.id} className="border-b border-line">
                  <a href={`#${heading.id}`} className="flex min-h-11 items-center py-2 text-small text-muted hover:text-fg">
                    {heading.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
        <div className={`prose min-w-0 max-w-[56ch] ${headings.length > 0 ? 'lg:col-span-9' : 'lg:col-span-12'}`}>{study.content}</div>
      </div>
      <StudyClip clip={study.clip} lang={meta.locale} />
      <StudyExtras meta={meta} galleries={study.galleries} section={section} />
      <StudyFoot section={section} previous={study.previous} next={study.next} titleLocale={meta.locale} />
    </article>
  )
}
