import { useLocale, useTranslations } from 'next-intl'
import type { ProjectMeta } from '@/lib/projects'

const LINKS = [
  ['live', 'liveUrl'],
  ['repo', 'githubUrl'],
  ['report', 'reportUrl'],
  ['behance', 'behanceUrl'],
  ['dribbble', 'dribbbleUrl'],
] as const

const LINK = 'inline-flex min-h-11 items-center underline decoration-line underline-offset-[0.3em] hover:decoration-fg'

/** A report kept on this site opens in place; anything else is another site. */
const isExternal = (href: string) => /^https?:\/\//.test(href)

/**
 * The case study in short: the problem, the approach and the result, then what
 * it was built with and where to see it. Each part appears only if the study
 * has it, so a study with no public code simply has no link.
 */
export function StudySummary({ meta }: { meta: ProjectMeta }) {
  const t = useTranslations('study')
  const pageLocale = useLocale()
  const points = (
    [
      ['problem', meta.challenges],
      ['approach', meta.solutions],
      ['result', meta.impact],
    ] as const
  ).filter(([, text]) => text.trim() !== '')
  const links = LINKS.map(([id, field]) => ({ id, href: meta[field] })).filter((link) => link.href.trim() !== '')

  return (
    <>
      {points.length > 0 ? (
        <section aria-label={t('summary.label')} className="mt-12 grid gap-x-10 border-t border-line md:grid-cols-3">
          {points.map(([id, text]) => (
            <div key={id} className="border-b border-line py-6 md:border-b-0">
              <h2 lang={pageLocale} className="font-mono text-label uppercase text-subtle">
                {t(`summary.${id}`)}
              </h2>
              <p className="mt-3 max-w-[48ch] text-[0.9375rem] text-fg text-pretty">{text}</p>
            </div>
          ))}
        </section>
      ) : null}
      {meta.tools.length > 0 || links.length > 0 ? (
        <div className="grid gap-x-10 gap-y-4 border-y border-line py-5 md:grid-cols-3">
          {meta.tools.length > 0 ? (
            <div className="md:col-span-2">
              <p lang={pageLocale} id="study-stack" className="font-mono text-label uppercase text-subtle">
                {t('stack')}
              </p>
              <ul aria-labelledby="study-stack" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-data text-fg">
                {meta.tools.map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {links.length > 0 ? (
            <ul aria-label={t('links.label')} lang={pageLocale} className="flex flex-col text-[0.9375rem]">
              {links.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    target={isExternal(link.href) ? '_blank' : undefined}
                    rel={isExternal(link.href) ? 'noopener noreferrer' : undefined}
                    className={LINK}
                  >
                    {t(`links.${link.id}`)}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
