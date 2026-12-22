import { useLocale, useTranslations } from 'next-intl'
import { StudyCover } from '@/components/case-study/study-figure'
import { StudyFoot } from '@/components/case-study/study-foot'
import { StudyExtras } from '@/components/case-study/study-gallery'
import { StudyHeader } from '@/components/case-study/study-header'
import { StudyClip } from '@/components/case-study/study-clip'
import { StudyDownloads } from '@/components/case-study/study-downloads'
import { StudyVoices } from '@/components/case-study/study-voices'
import { StudyPoints, StudyStack } from '@/components/case-study/study-summary'
import { Lightbox } from '@/components/lightbox/lightbox'
import { isFeatured } from '@/components/scene/featured'
import { BackArrow } from '@/components/sheet/arrow'
import { Link } from '@/i18n/navigation'
import type { Study, StudySection } from '@/lib/content/study'

type CaseStudyProps = {
  study: Study
  section: StudySection
}

/**
 * One template for engineering and design case studies: the way back, the
 * head (chip, title, the study in a sentence, its scene if it has one, its
 * facts), the study in short, what it was built with, its cover, then the long
 * text beside its table of contents, the galleries and the neighbouring
 * studies.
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
    <article lang={meta.locale} data-ground="page" className="study-page">
      <div className="page-column pb-section pt-6 md:pt-8">
        <p lang={pageLocale}>
          <Link href={`/${section}`} className="study-back">
            <BackArrow />
            {t(`back.${section}`)}
          </Link>
        </p>
        {meta.isFallback ? (
          <p role="note" lang={pageLocale} className="mt-4 rounded-button border border-line px-4 py-3 text-small text-muted">
            {tFallback('notice')}
          </p>
        ) : null}
        <StudyHeader meta={meta} />
        <StudyPoints meta={meta} />
        <StudyStack meta={meta} />
        <StudyDownloads downloads={study.downloads} />
        <StudyVoices voices={meta.voices} rating={meta.rating} />
        {isFeatured(meta.slug) ? null : <StudyCover cover={study.cover} alt={t('coverAlt', { title: meta.title })} />}
        <div className="study-body">
          {headings.length > 0 ? (
            <nav aria-label={t('toc')} lang={pageLocale} className="study-toc">
              <p aria-hidden="true" className="font-mono text-label uppercase text-subtle">
                {t('toc')}
              </p>
              <ol lang={meta.locale} className="mt-2">
                {headings.map((heading) => (
                  <li key={heading.id}>
                    <a href={`#${heading.id}`}>{heading.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <div className="prose min-w-0">{study.content}</div>
        </div>
        <StudyClip clip={study.clip} lang={meta.locale} />
        <StudyExtras meta={meta} galleries={study.galleries} section={section} />
        <StudyFoot section={section} previous={study.previous} next={study.next} titleLocale={meta.locale} />
      </div>
      <Lightbox labels={{ close: t('shots.close'), previous: t('shots.previous'), next: t('shots.next') }} />
    </article>
  )
}
