import { useLocale, useTranslations } from 'next-intl'
import { Section } from '@/components/landing/section'
import { WorkCard } from '@/components/landing/work-card'
import { WorkList } from '@/components/landing/work-list'
import { WorkRow } from '@/components/landing/work-row'
import { featuredScene } from '@/components/scene/featured'
import { Action } from '@/components/sheet/action'
import type { WorkEntry } from '@/data/work'
import type { Locale } from '@/i18n/routing'
import { localizedPath } from '@/lib/seo'

type SelectedWorkProps = {
  featured: readonly WorkEntry[]
  listed: readonly WorkEntry[]
  /** How many engineering studies there are in all, for the link to the index. */
  total: number
}

/** The work section: three projects as cards, then six more as a list, then the way to all of them. */
export function SelectedWork({ featured, listed, total }: SelectedWorkProps) {
  const t = useTranslations('work')
  const locale = useLocale() as Locale

  return (
    <Section id="work" title={t('title')} ground="page">
      <div className="grid gap-5 md:gap-8">
        {featured.map((work) => {
          const scene = featuredScene(work.slug, work.name)
          return <WorkCard key={work.slug} work={work} ground={scene?.ground ?? 'surface'} visual={scene?.visual ?? null} />
        })}
      </div>
      <WorkList label={t('moreLabel')} className="mt-16 md:mt-24">
        {listed.map((work) => (
          <WorkRow key={work.slug} work={work} />
        ))}
      </WorkList>
      <p className="pt-10">
        <Action href={localizedPath(locale, '/project')} variant="secondary">
          {t('allWork', { count: total })}
        </Action>
      </p>
    </Section>
  )
}
