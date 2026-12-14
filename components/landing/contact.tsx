import { useTranslations } from 'next-intl'
import { ContactForm } from '@/components/landing/contact-form'
import { CopyButton } from '@/components/landing/copy-button'
import { Section } from '@/components/landing/section'
import { OutArrow } from '@/components/sheet/arrow'
import { Marker } from '@/components/sheet/marker'
import { CONTACT, PROFILES } from '@/data/profile'

/** How to reach him: the address first, with a way to copy it, the other places he can be found, then a form. */
export function Contact() {
  const t = useTranslations('contact')

  return (
    <Section id="contact" title={t('title')} ground="page">
      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
        <div className="contact-field lg:col-span-7">
          <p data-reveal className="max-w-[52ch] text-lead text-fg text-pretty">{t('lead')}</p>
          <dl className="mt-10 grid gap-8">
            <div data-reveal>
              <dt className="font-mono text-label uppercase text-subtle">{t('emailLabel')}</dt>
              <dd className="contact-address mt-3">
                <a href={`mailto:${CONTACT.email}`} className="contact-email">
                  {CONTACT.email}
                </a>
                <CopyButton value={CONTACT.email} label={t('copy')} done={t('copied')} />
              </dd>
            </div>
            <div data-reveal>
              <dt className="font-mono text-label uppercase text-subtle">{t('elsewhere')}</dt>
              <dd className="mt-3">
                <ul className="flex flex-wrap gap-2">
                  {PROFILES.map((place) => (
                    <li key={place.name}>
                      <a href={place.href} target="_blank" rel="noopener noreferrer" className="role-link role-out">
                        {place.name}
                        <OutArrow />
                      </a>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
        <div data-reveal data-ground="raised" className="contact-card lg:col-span-5">
          <ContactForm />
          <noscript>
            <p className="mt-6 flex max-w-[52ch] items-start gap-2 text-small text-fg">
              <Marker kind="problem" />
              <span>{t('noscript')}</span>
            </p>
          </noscript>
        </div>
      </div>
    </Section>
  )
}
