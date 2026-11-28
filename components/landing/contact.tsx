import { useTranslations } from 'next-intl'
import { ContactForm } from '@/components/landing/contact-form'
import { Section } from '@/components/landing/section'
import { Marker } from '@/components/sheet/marker'
import { CONTACT } from '@/data/profile'

const withoutProtocol = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

const ELSEWHERE = [
  { name: 'GitHub', href: CONTACT.github },
  { name: 'LinkedIn', href: CONTACT.linkedin },
] as const

/** How to reach him: the address first, the other places he can be found, then a form. */
export function Contact() {
  const t = useTranslations('contact')

  return (
    <Section id="contact" title={t('title')}>
      <div className="grid gap-x-10 gap-y-12 border-t border-line pt-10 lg:grid-cols-12">
        <div className="contact-field lg:col-span-7">
          <p className="max-w-[52ch] text-lead text-fg text-pretty">{t('lead')}</p>
          <dl className="mt-10">
            <div className="border-t border-line py-6">
              <dt className="font-mono text-label uppercase text-subtle">{t('emailLabel')}</dt>
              <dd className="mt-3">
                <a href={`mailto:${CONTACT.email}`} className="contact-email underline decoration-line hover:decoration-accent-ink">
                  {CONTACT.email}
                </a>
              </dd>
            </div>
            <div className="border-y border-line py-6">
              <dt className="font-mono text-label uppercase text-subtle">{t('elsewhere')}</dt>
              <dd className="mt-1">
                <ul className="flex flex-col">
                  {ELSEWHERE.map((place) => (
                    <li key={place.name}>
                      <a
                        href={place.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex min-h-11 flex-wrap items-baseline gap-x-3 py-2.5"
                      >
                        <span className="text-fg underline decoration-line underline-offset-[0.3em] group-hover:decoration-fg">{place.name}</span>
                        <span className="font-mono text-data text-muted">{withoutProtocol(place.href)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
        <div className="lg:col-span-5">
          <ContactForm />
          <noscript>
            <p className="mt-6 flex max-w-[52ch] items-start gap-2 text-[0.9375rem] text-fg">
              <Marker kind="problem" />
              <span>{t('noscript')}</span>
            </p>
          </noscript>
        </div>
      </div>
    </Section>
  )
}
