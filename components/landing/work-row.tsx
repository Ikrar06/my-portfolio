import { useLocale } from 'next-intl'
import { Chips } from '@/components/landing/chips'
import { groundOf } from '@/components/scene/featured'
import { SlideArrow } from '@/components/sheet/arrow'
import { shortNameOf, type WorkEntry } from '@/data/work'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'

/**
 * One line of the list under the cards. The whole row is the link; pointed at
 * or focused, the list's one highlight slides under it (work-list.tsx) and the
 * project's scene stands on it (peek.tsx), which is what the data on the row is
 * for. `lang` is for a row whose words are in another language than the page.
 */
export function WorkRow({ work, lang }: { work: WorkEntry; lang?: string }) {
  const locale = useLocale() as Locale
  return (
    <li data-slug={work.slug} data-peek={groundOf(work.slug)} data-name={shortNameOf(work.slug, locale) ?? work.name} className="border-b border-line">
      <Link href={work.href} lang={lang} className="work-row">
        <span className="work-row-name text-body font-semibold text-fg">{work.name}</span>{' '}
        <Chips items={work.chips} className="work-row-kind" />{' '}
        <span className="work-row-fact text-small text-muted text-pretty">{work.fact}</span>{' '}
        <span className="work-row-year font-mono text-data text-muted">{work.year}</span>
        <span className="work-row-arrow text-fg">
          <SlideArrow />
        </span>
      </Link>
    </li>
  )
}
