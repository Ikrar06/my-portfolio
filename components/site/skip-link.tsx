import { useTranslations } from 'next-intl'

/** First focusable element on every page; jumps past the navigation. */
export function SkipLink() {
  const t = useTranslations('nav')

  return (
    <a
      href="#content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-accent focus:px-4 focus:py-3 focus:text-on-accent"
    >
      {t('skip')}
    </a>
  )
}
