import { CARD_SIZE, CARD_TYPE, homeCard, ROLE } from '@/lib/og-card'
import { SITE_NAME } from '@/lib/seo'

export const alt = `${SITE_NAME}, ${ROLE}`
export const size = CARD_SIZE
export const contentType = CARD_TYPE

/** The picture a shared link to the site shows. */
export default function OpengraphImage() {
  return homeCard()
}
