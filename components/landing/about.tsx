import { useFormatter, useTranslations } from 'next-intl'
import { ActivityFigure } from '@/components/figure/activity-figure'
import { Section } from '@/components/landing/section'
import { SystemLayers } from '@/components/landing/system-layers'
import type { SkillGroup } from '@/data/about'
import { CONTACT } from '@/data/profile'
import type { Activity } from '@/lib/github/activity'

type AboutProps = {
  bio: readonly string[]
  skills: readonly SkillGroup[]
  /** A year of GitHub activity; without it the figure is left out. */
  activity?: Activity | null
}

/** Who he is, in his own words, beside the layers he works across and what he works with. */
export function About({ bio, skills, activity = null }: AboutProps) {
  const t = useTranslations('about')
  const format = useFormatter()

  return (
    <Section id="about" title={t('title')} ground="page">
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-6">
          {bio.map((paragraph, index) => (
            <p key={paragraph} data-reveal className={index === 0 ? 'max-w-[62ch] text-fg text-pretty' : 'max-w-[62ch] text-muted text-pretty'}>
              {paragraph}
            </p>
          ))}
        </div>
        <div className="lg:col-span-6">
          <SystemLayers />
          <dl aria-label={t('skillsLabel')}>
            {skills.map((group) => (
              <div key={group.id} data-reveal className="grid gap-x-6 gap-y-1 border-b border-line py-3 first:border-t sm:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="font-mono text-label uppercase text-subtle sm:pt-0.5">{group.label}</dt>
                <dd className="text-small text-fg">{group.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {activity ? (
        <div data-activity className="mt-14">
          <ActivityFigure number="FIG. 05" activity={activity} />
          <div className="mt-6 grid gap-x-10 gap-y-4 lg:grid-cols-12">
            <ul aria-label={t('activity.factsLabel')} className="grid border-t border-line sm:grid-cols-3 lg:col-span-8">
              {(
                [
                  ['contributions', activity.total],
                  ['activeDays', activity.activeDays],
                  ['repositories', activity.repositories],
                ] as const
              ).map(([name, value]) => (
                <li key={name} data-reveal className="flex items-baseline justify-between gap-6 border-b border-line py-3 sm:flex-col sm:items-start sm:gap-1 sm:border-b-0 sm:border-l sm:px-4 sm:first:border-l-0 sm:first:pl-0">
                  <span className="font-mono text-label uppercase text-subtle">{t(`activity.${name}`)}</span>
                  <span className="font-mono text-data tabular-nums text-fg sm:text-h3 sm:font-sans">{format.number(value)}</span>
                </li>
              ))}
            </ul>
            <p data-reveal className="text-small text-muted text-pretty lg:col-span-4 lg:pt-3">
              {t('activity.note')}{' '}
              <a href={CONTACT.github} className="inline-flex min-h-11 items-center text-fg underline decoration-line underline-offset-[0.3em] hover:decoration-fg">
                {t('activity.profile')}
              </a>
            </p>
          </div>
        </div>
      ) : null}
    </Section>
  )
}
