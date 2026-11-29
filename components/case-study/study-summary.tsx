import { useLocale, useTranslations } from 'next-intl'
import { Action } from '@/components/sheet/action'
import type { ProjectMeta } from '@/lib/projects'

const LINKS = [
  ['live', 'liveUrl'],
  ['repo', 'githubUrl'],
  ['report', 'reportUrl'],
  ['behance', 'behanceUrl'],
  ['dribbble', 'dribbbleUrl'],
] as const

/** A report kept on this site opens in place; anything else is another site. */
const isExternal = (href: string) => /^https?:\/\//.test(href)

type StudySummaryProps = {
  meta: ProjectMeta
  /** One column, for the space beside a figure; otherwise three across on a wide screen. */
  stacked?: boolean
}

/**
 * The problem, the approach and the result, each only if the study states it.
 * The last one draws no rule under itself: the stack that follows brings its
 * own, and two would sit on each other as one thick line.
 */
export function StudyPoints({ meta, stacked = false }: StudySummaryProps) {
  const t = useTranslations('study.summary')
  const pageLocale = useLocale()
  const points = (
    [
      ['problem', meta.challenges],
      ['approach', meta.solutions],
      ['result', meta.impact],
    ] as const
  ).filter(([, text]) => text.trim() !== '')
  if (points.length === 0) return null

  return (
    <section aria-label={t('label')}>
      <dl className={`grid gap-x-10 border-t border-line ${stacked ? '' : 'lg:grid-cols-3'}`}>
        {points.map(([id, text]) => (
          <div key={id} data-reveal className={`border-b border-line py-6 last:border-b-0 ${stacked ? '' : 'lg:border-b-0'}`}>
            <dt lang={pageLocale} className="font-mono text-label uppercase text-subtle">
              {t(id)}
            </dt>
            <dd className="mt-3 max-w-[48ch] text-small text-fg text-pretty">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** What the study was built with and where to see it. A study with no public code simply has no link. */
export function StudyStack({ meta }: { meta: ProjectMeta }) {
  const t = useTranslations('study')
  const pageLocale = useLocale()
  const links = LINKS.map(([id, field]) => ({ id, href: meta[field] })).filter((link) => link.href.trim() !== '')
  if (meta.tools.length === 0 && links.length === 0) return null

  return (
    <div data-reveal className="grid gap-x-10 gap-y-4 border-y border-line py-5 lg:grid-cols-3">
      {meta.tools.length > 0 ? (
        <div className="lg:col-span-2">
          <p lang={pageLocale} id="study-stack" className="font-mono text-label uppercase text-subtle">
            {t('stack')}
          </p>
          <ul aria-labelledby="study-stack" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-data text-fg">
            {meta.tools.map((tool, index) => (
              <li key={`${tool}-${index}`}>{tool}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {links.length > 0 ? (
        // The ways out of the study read as actions, not as text: seeing the thing live is the main one.
        <ul aria-label={t('links.label')} lang={pageLocale} className="flex flex-wrap content-start gap-3 lg:justify-end">
          {links.map((link) => (
            <li key={link.id}>
              <Action href={link.href} variant={link.id === 'live' ? 'primary' : 'secondary'} external={isExternal(link.href)}>
                {t(`links.${link.id}`)}
              </Action>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
