import { useTranslations } from 'next-intl'
import { Chips } from '@/components/landing/chips'
import { AwardPlaque } from '@/components/landing/award-plaque'
import { TrophyGlyph } from '@/components/landing/trophy'
import { Morph } from '@/components/motion/morph'
import { SceneHold } from '@/components/scene/scene-hold'
import { SlideArrow } from '@/components/sheet/arrow'
import { OutLink } from '@/components/sheet/out-link'
import type { WorkEntry } from '@/data/work'
import { Link } from '@/i18n/navigation'

type WorkCardProps = {
  work: WorkEntry
  /** What the card stands on (styles/brand.css, "Roles"). */
  ground: 'contrast' | 'signal' | 'surface'
  /** The picture beside the text: a figure drawn in code, or a mockup. */
  visual: React.ReactNode
}

/**
 * One featured project as a card across the column: what it is, its name, what
 * came of it at heading size, a short description and the way in, with its
 * picture on the right, or under the text on a phone. The whole card leads to
 * the case study. The article stays where it is and its face lifts, so the
 * card never moves out from under the pointer (styles/work.css).
 */
export function WorkCard({ work, ground, visual }: WorkCardProps) {
  const t = useTranslations('work')

  return (
    <article className="work-card">
      <Morph part="card" slug={work.slug}>
        <div data-ground={ground} data-holds className="work-card-face">
          <div className="flex items-start justify-between gap-6">
            <span className="flex flex-wrap items-start gap-2">
              {work.award ? (
                <span data-award className="award-badge">
                  <TrophyGlyph />
                  {work.award.badge}
                </span>
              ) : null}
              <Chips items={work.chips} />
            </span>
            <span className="work-card-year py-1 font-mono text-data text-muted">{work.year}</span>
          </div>
          <div className="work-card-body">
            <div className="min-w-0">
              <h3 className="text-h2 text-balance">
                <Link href={work.href} className="work-card-link">
                  {work.name}
                </Link>
              </h3>
              <p className="mt-(--card-step) text-h3 text-pretty">{work.fact}</p>
              {work.blurb ? <p className="mt-(--card-step) max-w-[56ch] text-muted text-pretty">{work.blurb}</p> : null}
              <p className="mt-(--card-step)">
                <Link
                  href={work.href}
                  aria-label={`${t('readCaseStudy')}: ${work.name}`}
                  className="relative inline-flex min-h-11 items-center gap-3 font-medium underline decoration-2 underline-offset-[0.35em]"
                >
                  {t('readCaseStudy')}
                  <SlideArrow />
                </Link>
              </p>
            </div>
            <div className="work-card-picture">
              <SceneHold name={work.name} />
              <div data-visual className="work-card-visual">
                <Morph part="scene" slug={work.slug}>
                  {visual}
                </Morph>
              </div>
            </div>
          </div>
          {work.award ? (
            <AwardPlaque award={work.award} facts={work.sheet ?? []} label={t('awardFacts')} />
          ) : work.sheet && work.sheet.length > 0 ? (
            <dl aria-label={t('leadFacts')} className="work-card-facts">
              {work.sheet.map((cell) => (
                <div key={cell.id} data-fact={cell.id} className="min-w-0">
                  <dt className="font-mono text-label uppercase text-subtle">{cell.label}</dt>
                  <dd className="mt-1.5 text-small leading-snug text-pretty">
                    {cell.href ? (
                      <span className="relative">
                        <OutLink href={cell.href}>{cell.value}</OutLink>
                      </span>
                    ) : (
                      cell.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </Morph>
    </article>
  )
}
