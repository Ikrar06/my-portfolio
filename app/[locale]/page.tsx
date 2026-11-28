import { setRequestLocale } from 'next-intl/server'
import { LocaleSwitch } from '@/components/locale-switch'
import { ThemeToggle } from '@/components/theme/theme-toggle'

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params
  setRequestLocale(locale as 'en' | 'id')

  return (
    <main>
      <h1>Ikrar Gempur Tirani</h1>
      <LocaleSwitch />
      <ThemeToggle />
    </main>
  )
}
