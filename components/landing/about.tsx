import { useTranslations } from 'next-intl'
import { Section } from '@/components/landing/section'
import type { SkillGroup } from '@/data/about'

type AboutProps = {
  bio: readonly string[]
  skills: readonly SkillGroup[]
}

/** Who he is, in his own words, beside what he works with. */
export function About({ bio, skills }: AboutProps) {
  const t = useTranslations('about')

  return (
    <Section id="about" title={t('title')}>
      <div className="grid gap-x-10 gap-y-10 border-t border-line pt-10 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-6">
          {bio.map((paragraph, index) => (
            <p key={paragraph} data-reveal className={index === 0 ? 'max-w-[52ch] text-lead text-fg text-pretty' : 'max-w-[58ch] text-muted text-pretty'}>
              {paragraph}
            </p>
          ))}
        </div>
        <dl aria-label={t('skillsLabel')} className="lg:col-span-6">
          {skills.map((group) => (
            <div key={group.id} data-reveal className="grid gap-x-6 gap-y-1 border-b border-line py-3 first:border-t sm:grid-cols-[11rem_minmax(0,1fr)]">
              <dt className="font-mono text-label uppercase text-subtle sm:pt-0.5">{group.label}</dt>
              <dd className="text-[0.9375rem] text-fg">{group.items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  )
}
