import { useLocale, useTranslations } from 'next-intl'
import { Frame } from '@/components/sheet/frame'
import type { ProjectMeta } from '@/lib/projects'
import { StudyLinks } from '@/components/case-study/study-summary'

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
      <header className="grid gap-x-10 gap-y-5 px-4 pb-8 pt-7 md:px-5 md:pb-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <h1 className="text-title text-balance">{meta.title}</h1>
          <StudyLinks meta={meta} className="mt-6" />
        </div>
        {meta.summary ? <p className="max-w-[54ch] text-lead text-muted text-pretty lg:col-span-5">{meta.summary}</p> : null}
      </header>
      {/* Cells wrap and stretch, so a short last row still spans the block; each draws its top and left rule and the block clips the outer ones. */}
      <div role="group" aria-label={t('label')} lang={pageLocale} className="overflow-hidden border-t border-line">
        <dl className="-ml-px -mt-px flex flex-wrap">
          {facts.map((fact) => (
            <div key={fact} data-fact={fact} className="study-fact border-l border-t border-line px-4 py-4 md:px-5">
              <dt className="font-mono text-label uppercase text-subtle">{t(fact)}</dt>
              <dd lang={meta.locale} className="mt-1.5 text-small leading-snug text-fg text-pretty">
                {values[fact]}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Frame>
  )
}
