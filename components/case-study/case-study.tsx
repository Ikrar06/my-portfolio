import { useTranslations } from 'next-intl'
import type { ProjectMeta } from '@/lib/projects'

type CaseStudyProps = {
  meta: ProjectMeta
  children: React.ReactNode
}

/**
 * A case study as plain, readable text. `lang` follows the language of the
 * text that was loaded, so an untranslated study is announced as English even
 * on an Indonesian page.
 */
export function CaseStudy({ meta, children }: CaseStudyProps) {
  const t = useTranslations('fallback')

  return (
    <article lang={meta.locale} className="mx-auto max-w-3xl px-6 py-12">
      {meta.isFallback ? (
        <p role="note" className="mb-8 border border-line px-4 py-3 text-sm text-muted">
          {t('notice')}
        </p>
      ) : null}
      <h1 className="text-3xl font-semibold tracking-tight text-balance">{meta.title}</h1>
      <p className="mt-4 text-lg text-muted text-pretty">{meta.summary}</p>
      <div className="prose mt-10 max-w-none">{children}</div>
    </article>
  )
}
