import { useLocale, useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import { StudyScene } from '@/components/case-study/study-figure'
import { StudyLinks } from '@/components/case-study/study-summary'
import { Chips } from '@/components/landing/chips'
import { TrophyGlyph } from '@/components/landing/trophy'
import { hasScene } from '@/components/scene/featured'
import { awardBadgeOf, shortNameOf } from '@/data/work'
import type { Locale } from '@/i18n/routing'
import type { ProjectMeta } from '@/lib/projects'

/** The place of a part among those that come in after the title, one after another. */
const place = (index: number) => ({ '--place': index }) as CSSProperties

/** The kind of work and the year stand over the title, so they are not said again among the facts. */
const FACTS = ['role', 'duration', 'team', 'client'] as const
type FactId = (typeof FACTS)[number]

const valueOf = (meta: ProjectMeta): Record<FactId, string> => ({
  role: meta.role,
  duration: meta.duration,
  team: meta.team,
  client: meta.client || meta.organization,
})

/**
 * The head of a case study: what it won, if it won something, and what kind of
 * work it is, with the year;
 * the title; the study in one sentence; the ways out of it;
 * and, for a project that has one, the scene the landing page shows for it.
 * Together they fill the first window on every screen, with the facts at its
 * foot, set like the strip under the hero. On a narrow screen the scene
 * follows right under that window. A fact the study
 * does not state has no cell. Labels are in the page's language; the values
 * keep the language of the study.
 */
export function StudyHeader({ meta }: { meta: ProjectMeta }) {
  const t = useTranslations('study.facts')
  const pageLocale = useLocale() as Locale
  const values = valueOf(meta)
  const facts = FACTS.filter((fact) => values[fact].trim() !== '')
  const scened = hasScene(meta.slug)
  const award = awardBadgeOf(meta.slug, pageLocale)

  const words = (
    <div className="study-words min-w-0">
      <p className="flex flex-wrap items-center gap-2">
        {award ? (
          // On a phone it has the line to itself, so the kind and the year stay side by side.
          <span className="flex basis-full sm:basis-auto">
            <span data-award lang={pageLocale} className="award-badge">
              <TrophyGlyph />
              {award}
            </span>
          </span>
        ) : null}
        {meta.category ? <Chips items={[meta.category]} /> : null}
        <span data-fact="year" className="font-mono text-data text-muted not-first:ml-2">
          {meta.year}
        </span>
      </p>
      <h1 className="section-title mt-6 text-h2 text-balance">{meta.title}</h1>
      {meta.summary ? (
        <p className="study-follow mt-6 max-w-[52ch] text-lead text-muted text-pretty" style={place(0)}>
          {meta.summary}
        </p>
      ) : null}
      <StudyLinks meta={meta} className="mt-8" />
    </div>
  )

  return (
    <header className={`study-head ${scened ? 'study-head-scened' : ''}`}>
      {/* What the page opens on. It fills one window whether or not the study states its facts; they stand at its foot. */}
      <div className="study-first">
        {words}
        {facts.length > 0 ? (
          <div role="group" aria-label={t('label')} lang={pageLocale} className="study-facts-row">
            <dl className="study-facts">
              {facts.map((fact, index) => (
                <div key={fact} data-fact={fact} className="study-follow min-w-0" style={place(index + 1)}>
                  <dt className="font-mono text-label uppercase text-subtle">{t(fact)}</dt>
                  <dd lang={meta.locale} className="mt-1.5 text-fg text-pretty">
                    {values[fact]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>
      {scened ? <StudyScene slug={meta.slug} name={shortNameOf(meta.slug, pageLocale) ?? meta.title} /> : null}
    </header>
  )
}
