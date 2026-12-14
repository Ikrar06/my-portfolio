import { useTranslations } from 'next-intl'
import { RoleRow } from '@/components/landing/role-row'
import { Section } from '@/components/landing/section'
import type { Role } from '@/data/experience'

/**
 * Where he has done engineering work, newest first, down a line of time. The
 * line is drawn as the page is read, and each role comes in as the line
 * reaches it (styles/sections.css, "Experience").
 */
export function Experience({ roles }: { roles: readonly Role[] }) {
  const t = useTranslations('experience')

  return (
    <Section id="experience" title={t('title')} ground="contrast">
      <div className="timeline">
        <span aria-hidden="true" className="timeline-rail">
          <span className="timeline-line" />
        </span>
        <ol>
          {roles.map((role) => (
            <RoleRow key={role.id} role={role} />
          ))}
        </ol>
      </div>
    </Section>
  )
}
