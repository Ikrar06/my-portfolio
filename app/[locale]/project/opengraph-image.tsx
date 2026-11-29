import { getTranslations } from 'next-intl/server'
import type { Locale } from '@/i18n/routing'
import { CARD_SIZE, CARD_TYPE, pageCard } from '@/lib/og-card'

export const alt = 'Ikrar Gempur Tirani'
export const size = CARD_SIZE
export const contentType = CARD_TYPE

/** The picture a shared link to this index shows. */
export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as Locale, namespace: 'pages' })
  return pageCard({ title: t('projectIndex'), kind: 'ikrar.dev/project' })
}
