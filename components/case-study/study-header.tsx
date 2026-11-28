import { useLocale, useTranslations } from 'next-intl'
import { Frame } from '@/components/sheet/frame'
import type { ProjectMeta } from '@/lib/projects'

const FACTS = ['year', 'kind', 'role', 'duration', 'team', 'client'] as const
type FactId = (typeof FACTS)[number]

const valueOf = (meta: ProjectMeta): Record<FactId, string> => ({
  year: String(meta.year),
  kind: meta.category,
  role: meta.role,
  duration: meta.duration,
  team: meta.team,
  client: meta.client || meta.organization,
})

/**
 * The head of a case study, as a sheet: the title, the summary as its lead,
 * and a block of facts. A fact the study does not state has no cell. Labels
 * are in the page's language; the values keep the language of the study.
 */
export function StudyHeader({ meta }: { meta: ProjectMeta }) {
  const t = useTranslations('study.facts')
  const pageLocale = useLocale()
  const values = valueOf(meta)
  const facts = FACTS.filter((fact) => values[fact].trim() !== '')

  return (
    <Frame>
      <header className="px-4 pb-8 pt-7 md:px-5 md:pb-10">
        <h1 className="max-w-[24ch] text-title text-balance">{meta.title}</h1>
        {meta.summary ? <p className="mt-5 max-w-[54ch] text-lead text-muted text-pretty">{meta.summary}</p> : null}
      </header>
      <div role="group" aria-label={t('label')} lang={pageLocale} className="border-t border-line bg-line">
        <dl className="study-facts grid gap-px">
          {facts.map((fact) => (
            <div key={fact} data-fact={fact} className="bg-bg px-4 py-4 md:px-5">
              <dt className="font-mono text-label uppercase text-subtle">{t(fact)}</dt>
              <dd lang={meta.locale} className="mt-1.5 text-[0.9375rem] leading-snug text-fg text-pretty">
                {values[fact]}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Frame>
  )
}
