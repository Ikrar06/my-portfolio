import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { ArrowTitle } from '@/components/case-study/arrow-title'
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

/** The design archive: the case studies as covers, then the single pieces. */
export function DesignArchive({ title, lead, archive }: DesignArchiveProps) {
  const t = useTranslations('index')

  return (
    <div className="mx-auto max-w-[80rem] px-6 pb-20 pt-10 md:px-10 md:pb-28 md:pt-14">
      <h1 className="text-title">{title}</h1>
      <p className="mt-4 max-w-[58ch] text-lead text-muted text-pretty">{lead}</p>

      <h2 id="archive-studies" className="mt-14 border-b border-line pb-4 text-heading">
        {t('studies')}
      </h2>
      <ul aria-labelledby="archive-studies" className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {archive.studies.map((study, index) => (
          <li key={study.slug}>
            <Link href={`/design/${study.slug}`} lang={study.locale} className="group block">
              {study.cover ? (
                <Image
                  data-resolve
                  src={study.cover.src}
                  alt=""
                  width={study.cover.width}
                  height={study.cover.height}
                  // The first row is what the page opens on; the rest load as they come near.
                  preload={index < FIRST_ROW}
                  loading={index < FIRST_ROW ? undefined : 'lazy'}
                  sizes="(min-width: 64rem) 25rem, (min-width: 40rem) 50vw, 100vw"
                  className={`aspect-[4/3] w-full border border-line object-cover ${groundClass(study.cover)}`}
                />
              ) : null}
              <span className="mt-3 flex items-baseline justify-between gap-4">
                <ArrowTitle title={study.title} />
                <span className="font-mono text-data text-muted">{study.year}</span>
              </span>
              {study.category ? <span className="mt-1 block font-mono text-data text-muted">{study.category}</span> : null}
            </Link>
          </li>
        ))}
      </ul>

      {archive.shots.length > 0 ? (
        <>
          <h2 id="archive-shots" className="mt-20 border-b border-line pb-4 text-heading">
            {t('shots')}
          </h2>
          <ul aria-labelledby="archive-shots" className="mt-6 gap-6 sm:columns-2 lg:columns-3">
            {archive.shots.map((shot) => (
              <li key={shot.image.src} lang={shot.locale} className="mb-8 break-inside-avoid">
                <Image
                  data-resolve
                  src={shot.image.src}
                  alt={t('shotAlt', { title: shot.title })}
                  width={shot.image.width}
                  height={shot.image.height}
                  loading="lazy"
                  sizes="(min-width: 64rem) 25rem, (min-width: 40rem) 50vw, 100vw"
                  className={`h-auto w-full border border-line ${groundClass(shot.image)}`}
                />
                <p className="mt-3 flex items-baseline justify-between gap-4">
                  <span className="text-small font-medium text-fg">{shot.title}</span>
                  <span className="font-mono text-data text-muted">{shot.year}</span>
                </p>
                {shot.caption ? <p className="mt-1 text-small text-muted text-pretty">{shot.caption}</p> : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  )
}
