import { Period } from '@/components/landing/period'
import { useLocale, useTranslations } from 'next-intl'
import { OutArrow, SlideArrow } from '@/components/sheet/arrow'
import type { Role } from '@/data/experience'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

/** One role on the line of time: when, what and where in large type, then what was done and the work that came of it. */
export function RoleRow({ role }: { role: Role }) {
  const t = useTranslations('experience')
  const locale = useLocale() as Locale

  return (
    <li data-reveal className="role">
      <span aria-hidden="true" className="timeline-node" />
      <p className="role-period">
        <Period role={role} locale={locale} present={t('present')} />
      </p>
      <div className="role-head">
        <h3 className="role-title text-balance">{role.title}</h3>
        <p className="role-place">
          {role.organisationUrl ? (
            <a href={role.organisationUrl} target="_blank" rel="noopener noreferrer" className="role-out">
              <span>{role.organisation}</span>
              <OutArrow />
            </a>
          ) : (
            role.organisation
          )}
        </p>
        {role.note ? <p className="mt-2 max-w-[44ch] text-small text-muted text-pretty">{role.note}</p> : null}
      </div>
      <div className="role-body">
        <p className="max-w-[56ch] text-muted text-pretty">{role.summary}</p>
        {role.links.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {role.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="role-link">
                  {link.label}
                  <SlideArrow />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  )
}
