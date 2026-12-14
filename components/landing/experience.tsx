import { useTranslations } from 'next-intl'
import { RoleRow } from '@/components/landing/role-row'
import { Section } from '@/components/landing/section'
import type { Role } from '@/data/experience'

/** Where he has done engineering work, newest first. */
export function Experience({ roles }: { roles: readonly Role[] }) {
  const t = useTranslations('experience')

  return (
    <Section id="experience" title={t('title')} ground="contrast">
      <ol className="border-b border-line">
        {roles.map((role) => (
          <RoleRow key={role.id} role={role} />
        ))}
      </ol>
    </Section>
  )
}
