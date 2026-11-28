import { formatMonth, type Role } from '@/data/experience'
import type { Locale } from '@/i18n/routing'

type PeriodProps = {
  role: Pick<Role, 'start' | 'end'>
  locale: Locale
  /** The word for a role that has not ended. */
  present: string
}

/** The months a role ran, each as a date a machine can read; a role still held ends in a word. */
export function Period({ role, locale, present }: PeriodProps) {
  return (
    <>
      <time dateTime={role.start}>{formatMonth(role.start, locale)}</time>
      {' – '}
      {role.end === null ? present : <time dateTime={role.end}>{formatMonth(role.end, locale)}</time>}
    </>
  )
}
