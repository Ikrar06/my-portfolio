import { useFormatter, useLocale, useTranslations } from 'next-intl'
import type { Downloads } from '@/lib/github/downloads'

const KINDS = ['total', 'android', 'iphone', 'extension'] as const

/**
 * How often the project's apps have been downloaded, as GitHub counts them:
 * set like the facts at the top of the study, with a line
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
      <div>
        <dl className="study-facts">
          {shown.map((kind) => (
            <div key={kind} className="min-w-0">
              <dt className="font-mono text-label uppercase text-subtle">{t(kind)}</dt>
              <dd className="mt-1.5 text-h3 tabular-nums text-fg">{format.number(downloads[kind])}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-3 text-small text-muted text-pretty">{t('note', { count: downloads.releases })}</p>
    </div>
  )
}
