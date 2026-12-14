import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { ActivityCalendar, MAX_WEEKS } from '@/components/figure/activity-calendar'
import { BioLines } from '@/components/landing/bio-lines'
import { Section } from '@/components/landing/section'
import { SkillBlocks } from '@/components/landing/skill-blocks'
import { SystemLayers } from '@/components/landing/system-layers'
import { Stage } from '@/components/scene/stage'
import type { SkillGroup } from '@/data/about'
import { CONTACT } from '@/data/profile'
import type { Activity } from '@/lib/github/activity'

type AboutProps = {
  bio: readonly string[]
  skills: readonly SkillGroup[]
  /** A year of GitHub activity; without it the figure is left out. */
  activity?: Activity | null
}

/** Who he is, in his own words, beside the stack of what he works with, and under them his year on GitHub. */
export function About({ bio, skills, activity = null }: AboutProps) {
  const t = useTranslations('about')
  const format = useFormatter()
  const locale = useLocale()

  return (
    <Section id="about" title={t('title')} ground="page">
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          {bio.map((paragraph, index) => (
            <BioLines key={paragraph} text={paragraph} className={index === 0 ? 'max-w-[62ch] text-lead text-fg text-pretty' : 'max-w-[62ch] text-muted text-pretty'} />
          ))}
        </div>
        <div className="lg:col-span-5">
          <SystemLayers />
        </div>
      </div>
      <div className="mt-12">
        <SkillBlocks groups={skills} label={t('skillsLabel')} />
      </div>
      {activity ? (
        <Stage story="activity" input={{ weeks: Math.min(activity.weeks.length, MAX_WEEKS), total: activity.total, locale }} className="mt-16">
          <div data-activity>
            <ActivityCalendar activity={activity} />
            <div className="mt-8 grid gap-x-10 gap-y-4 lg:grid-cols-12">
              <ul aria-label={t('activity.factsLabel')} className="activity-facts lg:col-span-8">
                {(
                  [
                    ['contributions', activity.total],
                    ['activeDays', activity.activeDays],
                    ['repositories', activity.repositories],
                  ] as const
                ).map(([name, value]) => (
                  <li key={name} data-reveal>
                    <span className="font-mono text-label uppercase text-subtle">{t(`activity.${name}`)}</span>
                    <span data-part={name === 'contributions' ? 'count' : undefined} className="activity-fact">
                      {format.number(value)}
                    </span>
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
        </Stage>
      ) : null}
    </Section>
  )
}
