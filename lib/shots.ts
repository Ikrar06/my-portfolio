import type { ShotMeta } from './mdx'
import { getAllShots as loadAllShots } from './mdx'

export type { ShotMeta } from './mdx'

export type ShotListOptions = {
  /** Keep only the first N shots. */
  limit?: number
}

/** All shots, newest first. */
export async function getAllShots(options: ShotListOptions = {}): Promise<ShotMeta[]> {
  const items = await loadAllShots()
  return typeof options.limit === 'number' && options.limit > 0
    ? items.slice(0, options.limit)
    : items
}
