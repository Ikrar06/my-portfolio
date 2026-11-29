import { Period } from '@/components/landing/period'
import { useLocale, useTranslations } from 'next-intl'
import type { Role } from '@/data/experience'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { OutLink } from '@/components/sheet/out-link'

/** One role as a ruled row: its period, its title and organisation, what was done. */
export function RoleRow({ role }: { role: Role }) {
  const t = useTranslations('experience')
  const locale = useLocale() as Locale

  return (
    <li data-reveal className="grid gap-x-10 gap-y-3 border-t border-line py-8 lg:grid-cols-12">
      <p className="font-mono text-data text-muted lg:col-span-3">
        <Period role={role} locale={locale} present={t('present')} />
      </p>
      <div className="lg:col-span-4">
        <h3 className="text-heading text-balance">{role.title}</h3>
        <p className="mt-1 text-small text-muted">{role.organisationUrl ? <OutLink href={role.organisationUrl}>{role.organisation}</OutLink> : role.organisation}</p>
        {role.note ? <p className="mt-1 font-mono text-data text-subtle">{role.note}</p> : null}
      </div>
      <div className="lg:col-span-5">
        <p className="max-w-[56ch] text-muted text-pretty">{role.summary}</p>
        {role.links.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-x-6">
            {role.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center underline decoration-line underline-offset-[0.3em] hover:decoration-fg"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  )
}
