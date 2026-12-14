import { useTranslations } from 'next-intl'
import { SlideArrow } from '@/components/sheet/arrow'
import { Lost, LostWords } from '@/components/site/lost'
import { Link } from '@/i18n/navigation'

export default function NotFound() {
  const t = useTranslations('notFound')

  return (
    <Lost>
      <p className="mb-6 font-mono text-data text-muted">404</p>
      <LostWords title={t('title')} body={t('body')}>
        <Link href="/" className="lost-action">
          {t('home')}
          <SlideArrow />
        </Link>
      </LostWords>
    </Lost>
  )
}
