import { useTranslations } from 'next-intl'
import { BackArrow } from '@/components/sheet/arrow'
import { Link } from '@/i18n/navigation'

/** The way back to the landing page from an index, set like the way back a case study has to its index. */
export function IndexBack() {
  const t = useTranslations('study.back')
  return (
    <p>
      <Link href="/" className="study-back">
        <BackArrow />
        {t('home')}
      </Link>
    </p>
  )
}
