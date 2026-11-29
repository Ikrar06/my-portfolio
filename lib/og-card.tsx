import { ImageResponse } from 'next/og'
import { SITE_NAME } from '@/lib/seo'

export const CARD_SIZE = { width: 1200, height: 630 }
export const CARD_TYPE = 'image/png'

const BG = '#0A0A0A'
const FG = '#EDEDEA'
const MUTED = '#A3A39E'
const LINE = '#2A2A28'
const ACCENT = '#2B59FF'

/** A long title is set smaller so it still fits the card in at most four lines. */
const titleSize = (title: string) => (title.length > 70 ? 54 : title.length > 44 ? 64 : 76)

/**
 * The picture a link to a page of this site shows when it is shared: the page's
 * own title on the site's ground, what kind of page it is, and whose site it is.
 */
export function pageCard({ title, kind }: { title: string; kind: string }) {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', background: BG, color: FG }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 26, color: MUTED }}>
          <div style={{ width: 16, height: 16, background: ACCENT, marginRight: 16 }} />
          ikrar.dev
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 28, color: MUTED, marginBottom: 20 }}>{kind}</div>
          <div style={{ fontSize: titleSize(title), fontWeight: 600, letterSpacing: -1.5, lineHeight: 1.08 }}>{title}</div>
        </div>
        <div style={{ display: 'flex', borderTop: `1px solid ${LINE}`, paddingTop: 24, fontSize: 26, color: MUTED }}>{SITE_NAME} · AI Engineer</div>
      </div>
    ),
    CARD_SIZE,
  )
}
