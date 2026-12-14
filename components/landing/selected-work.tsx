import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { ComplaintGraphFigure } from '@/components/figure/complaint-graph-figure'
import { PipelineFigure } from '@/components/figure/pipeline-figure'
import { Section } from '@/components/landing/section'
import { WorkCard } from '@/components/landing/work-card'
import { WorkRow } from '@/components/landing/work-row'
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

/** Artwork on a transparent ground: a laptop with a phone before it. */
const SULO_MOCKUP = { src: '/images/sulo/hero.png', width: 1720, height: 1070 }

/** Sulo on its two kinds of screen, the cover of its case study. */
function SuloMockup({ name }: { name: string }) {
  const t = useTranslations('study')
  return <Image {...SULO_MOCKUP} alt={t('coverAlt', { title: name })} sizes="(min-width: 64rem) 40rem, 100vw" className="h-auto w-full" />
}

type Card = { ground: React.ComponentProps<typeof WorkCard>['ground']; visual: (work: WorkEntry) => React.ReactNode }

/** The ground of each featured project and the picture on it, by slug. */
const CARDS: Record<string, Card> = {
  'pokja-ai-rag-assistant': { ground: 'contrast', visual: () => <PipelineFigure number="FIG. 01" /> },
  sulo: { ground: 'signal', visual: (work) => <SuloMockup name={work.name} /> },
  'nyc-311-data-mining': { ground: 'surface', visual: () => <ComplaintGraphFigure number="FIG. 03" /> },
}
const PLAIN: Card = { ground: 'surface', visual: () => null }

/** The work section: three projects as cards, then six more as a list, then the way to all of them. */
export function SelectedWork({ featured, listed, total }: SelectedWorkProps) {
  const t = useTranslations('work')
  const locale = useLocale() as Locale

  return (
    <Section id="work" title={t('title')} ground="page">
      <div className="grid gap-5 md:gap-8">
        {featured.map((work) => {
          const { ground, visual } = CARDS[work.slug] ?? PLAIN
          return <WorkCard key={work.slug} work={work} ground={ground} visual={visual(work)} />
        })}
      </div>
      <ol aria-label={t('moreLabel')} className="mt-16 border-t border-line md:mt-24">
        {listed.map((work) => (
          <WorkRow key={work.slug} work={work} />
        ))}
      </ol>
      <p className="pt-10">
        <Action href={localizedPath(locale, '/project')} variant="secondary">
          {t('allWork', { count: total })}
        </Action>
      </p>
    </Section>
  )
}
