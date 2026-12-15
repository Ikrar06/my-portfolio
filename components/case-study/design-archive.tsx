import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { ArrowTitle } from '@/components/case-study/arrow-title'
import { IndexBack } from '@/components/case-study/index-back'
import { Chips } from '@/components/landing/chips'
import { MarkedTitle } from '@/components/site/marked-title'
import { Link } from '@/i18n/navigation'
import { groundClass } from '@/lib/content/images'
import type { DesignArchiveData } from '@/lib/content/archive'

type DesignArchiveProps = {
  title: string
  lead: string
  archive: DesignArchiveData
}

/** Covers in the first row of the grid on a wide screen. */
const FIRST_ROW = 3

/**
 * The design archive: the case studies as cards that lead into them, then the
 * single pieces. Each of the two is a section with its number, as on the
 * landing page.
 */
export function DesignArchive({ title, lead, archive }: DesignArchiveProps) {
  const t = useTranslations('index')

  return (
    <div data-ground="page" className="study-page">
      <div className="page-column pb-section pt-6 md:pt-8">
        <IndexBack />
        <div className="index-head">
          <MarkedTitle as="h1">{title}</MarkedTitle>
        </div>
        <p data-reveal className="mt-6 max-w-[58ch] text-lead text-muted text-pretty">
          {lead}
        </p>
        <section aria-labelledby="archive-studies" className="mt-16 md:mt-24">
          <MarkedTitle id="archive-studies" number={1}>
            {t('studies')}
          </MarkedTitle>
          <ul aria-labelledby="archive-studies" className="mt-10 grid gap-5 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
            {archive.studies.map((study, index) => (
              <li key={study.slug} data-reveal>
                <Link href={`/design/${study.slug}`} lang={study.locale} className="archive-card">
                  {study.cover ? (
                    <Image
                      src={study.cover.src}
                      alt=""
                      width={study.cover.width}
                      height={study.cover.height}
                      // The first row is what the page opens on; the rest load as they come near.
                      preload={index < FIRST_ROW}
                      loading={index < FIRST_ROW ? undefined : 'lazy'}
                      sizes="(min-width: 64rem) 25rem, (min-width: 40rem) 50vw, 100vw"
                      className={`archive-card-cover ${groundClass(study.cover)}`}
                    />
                  ) : null}
                  <span className="archive-card-words">
                    <span className="flex items-start justify-between gap-4">
                      {study.category ? <Chips items={[study.category]} /> : <span />}
                      <span className="py-1 font-mono text-data text-muted">{study.year}</span>
                    </span>
                    <ArrowTitle title={study.title} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {archive.shots.length > 0 ? (
          <section aria-labelledby="archive-shots" className="mt-20 md:mt-28">
            <MarkedTitle id="archive-shots" number={2}>
              {t('shots')}
            </MarkedTitle>
            <ul aria-labelledby="archive-shots" className="mt-10 gap-5 sm:columns-2 md:gap-8 lg:columns-3">
              {archive.shots.map((shot) => (
                <li key={shot.image.src} lang={shot.locale} data-reveal className="mb-8 break-inside-avoid">
                  <Image
                    src={shot.image.src}
                    alt={t('shotAlt', { title: shot.title })}
                    width={shot.image.width}
                    height={shot.image.height}
                    loading="lazy"
                    sizes="(min-width: 64rem) 25rem, (min-width: 40rem) 50vw, 100vw"
                    className={`study-picture h-auto w-full ${groundClass(shot.image)}`}
                  />
                  <p className="mt-3 flex items-baseline justify-between gap-4">
                    <span className="text-body font-semibold text-fg">{shot.title}</span>
                    <span className="font-mono text-data text-muted">{shot.year}</span>
                  </p>
                  {shot.caption ? <p className="mt-1 text-small text-muted text-pretty">{shot.caption}</p> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  )
}
