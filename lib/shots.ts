import type { Locale } from '@/i18n/routing'
import type { ShotMeta } from './mdx'
import { getAllShots as loadAllShots } from './mdx'

export type { ShotMeta } from './mdx'

export type ShotListOptions = {
  /** Keep only the first N shots. */
  limit?: number
}

/** All shots, newest first. */
export async function getAllShots(
  locale: Locale,
  options: ShotListOptions = {},
  root?: string,
): Promise<ShotMeta[]> {
  const items = await loadAllShots(locale, root)
  return typeof options.limit === 'number' && options.limit > 0
    ? items.slice(0, options.limit)
    : items
}
