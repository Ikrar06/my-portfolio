import { useFormatter, useLocale, useTranslations } from 'next-intl'
import type { Downloads } from '@/lib/github/downloads'

const KINDS = ['total', 'android', 'iphone', 'extension'] as const

/**
 * How often the project's apps have been downloaded, as GitHub counts them:
 * the same ruled cells as the facts at the top of the study, with a line
 * saying where the numbers come from and what they leave out. A kind nobody
 * has downloaded is not listed.
 */
export function StudyDownloads({ downloads }: { downloads: Downloads | null }) {
  const t = useTranslations('study.downloads')
  const format = useFormatter()
  const pageLocale = useLocale()
  if (!downloads) return null
  const shown = KINDS.filter((kind) => downloads[kind] > 0)

  return (
    <div role="group" aria-label={t('label')} lang={pageLocale} data-downloads data-reveal className="mt-10">
      <div className="overflow-hidden border-y border-line">
        <dl className="-ml-px -mt-px flex flex-wrap">
          {shown.map((kind) => (
            <div key={kind} className="study-fact border-l border-t border-line px-4 py-4 md:px-5">
              <dt className="font-mono text-label uppercase text-subtle">{t(kind)}</dt>
              <dd className="mt-1.5 font-mono text-data tabular-nums text-fg">{format.number(downloads[kind])}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-3 max-w-[70ch] text-small text-muted text-pretty">{t('note', { count: downloads.releases })}</p>
    </div>
  )
}
