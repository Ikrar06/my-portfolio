import type { CSSProperties } from 'react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import type { Downloads } from '@/lib/github/downloads'

const KINDS = ['android', 'iphone', 'extension'] as const

/**
 * How often the project's apps have been downloaded, as GitHub counts them,
 * on the signal ground Sulo has on the landing page: the total set large, one
 * bar split by how many came from each kind of app, each kind with its own
 * count, and a line saying where the numbers come from and what they leave
 * out. A kind nobody has downloaded is not listed.
 */
export function StudyDownloads({ downloads }: { downloads: Downloads | null }) {
  const t = useTranslations('study.downloads')
  const format = useFormatter()
  const pageLocale = useLocale()
  if (!downloads) return null
  const shown = KINDS.filter((kind) => downloads[kind] > 0)

  return (
    <div role="group" aria-label={t('label')} lang={pageLocale} data-downloads data-ground="signal" data-reveal className="study-downloads">
      <div className="study-downloads-grid">
        <dl>
          <dt className="font-mono text-label uppercase">{t('total')}</dt>
          <dd className="study-downloads-number tabular-nums">{format.number(downloads.total)}</dd>
        </dl>
        <div className="study-downloads-parts">
          <div aria-hidden="true" data-share className="study-downloads-bar">
            {shown.map((kind, index) => (
              <span key={kind} data-kind={kind} className="study-downloads-piece" style={{ flexGrow: downloads[kind], '--i': index } as CSSProperties} />
            ))}
          </div>
          <dl className="study-downloads-kinds">
            {shown.map((kind) => (
              <div key={kind} className="min-w-0">
                <dt className="flex items-center gap-2 font-mono text-label uppercase">
                  <span aria-hidden="true" data-kind={kind} className="study-downloads-swatch" />
                  {t(kind)}
                </dt>
                <dd className="mt-1.5 text-h3 tabular-nums">{format.number(downloads[kind])}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <p className="mt-6 max-w-[64ch] text-small text-pretty">{t('note', { count: downloads.releases })}</p>
    </div>
  )
}
