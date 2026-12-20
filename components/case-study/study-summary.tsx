import { useLocale, useTranslations } from 'next-intl'
import { Action } from '@/components/sheet/action'
import type { ProjectMeta } from '@/lib/projects'

const LINKS = [
  ['live', 'liveUrl'],
  ['repo', 'githubUrl'],
  ['report', 'reportUrl'],
  ['slides', 'slidesUrl'],
  ['behance', 'behanceUrl'],
  ['dribbble', 'dribbbleUrl'],
] as const

/** A report kept on this site opens in place; anything else is another site. */
const isExternal = (href: string) => /^https?:\/\//.test(href)

/**
 * The problem, the approach and the result, each only if the study states it,
 * side by side on one card: the study in short, before the long text.
 */
export function StudyPoints({ meta }: { meta: ProjectMeta }) {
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
    <section aria-label={t('label')} data-ground="surface" data-reveal className="study-points">
      <dl className="grid gap-x-10 gap-y-8 lg:grid-cols-3">
        {points.map(([id, text]) => (
          <div key={id} data-point={id}>
            <dt lang={pageLocale} className="font-mono text-label uppercase text-subtle">
              {t(id)}
            </dt>
            <dd className="mt-3 max-w-[48ch] text-fg text-pretty">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * The ways out of a study (the live thing, its code, a report), as actions:
 * seeing it live is the main one. They stand at the head of the study. A
 * study with no public link has none.
 */
export function StudyLinks({ meta, className = '' }: { meta: ProjectMeta; className?: string }) {
  const t = useTranslations('study')
  const pageLocale = useLocale()
  const links = LINKS.map(([id, field]) => ({ id, href: meta[field] })).filter((link) => link.href.trim() !== '')
  if (links.length === 0) return null

  return (
    <ul aria-label={t('links.label')} lang={pageLocale} className={`flex flex-wrap gap-3 ${className}`}>
      {links.map((link) => (
        <li key={link.id}>
          <Action href={link.href} variant={link.id === 'live' ? 'primary' : 'secondary'} external={isExternal(link.href)}>
            {t(`links.${link.id}`)}
          </Action>
        </li>
      ))}
    </ul>
  )
}

/**
 * What the study was built with: the label, then a chip for each tool, so a
 * long stack wraps as an even block instead of a ragged line of words.
 */
export function StudyStack({ meta }: { meta: ProjectMeta }) {
  const t = useTranslations('study')
  const pageLocale = useLocale()
  if (meta.tools.length === 0) return null

  return (
    <div data-reveal className="mt-10 grid gap-x-10 gap-y-4 lg:grid-cols-[11rem_minmax(0,1fr)] lg:items-baseline">
      <p lang={pageLocale} id="study-stack" className="font-mono text-label uppercase text-subtle">
        {t('stack')}
      </p>
      <ul aria-labelledby="study-stack" className="flex flex-wrap gap-2 text-fg">
        {meta.tools.map((tool, index) => (
          <li key={`${tool}-${index}`} data-chip className="rounded-chip border border-current px-3 py-1 font-mono text-data">
            {tool}
          </li>
        ))}
      </ul>
    </div>
  )
}
