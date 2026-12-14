import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { BRAND } from '@/lib/brand/colors'
import { LOCKUP, WORDMARK } from '@/lib/brand/sel-geometry'
import { SITE_NAME } from '@/lib/seo'

export const CARD_SIZE = { width: 1200, height: 630 }
export const CARD_TYPE = 'image/png'

const LOCKUP_WIDTH = LOCKUP.markSize.w + LOCKUP.gapHorizontal + WORDMARK.width

/** Sel and the wordmark, as drawn for an ink ground, at this height. */
export async function CardLockup({ height }: { height: number }) {
  const svg = await readFile(path.join(process.cwd(), 'public/brand/lockup-horizontal-paper.svg'), 'base64')
  // A picture for next/og, not for the page: there is no next/image here.
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="" src={`data:image/svg+xml;base64,${svg}`} width={Math.round((height * LOCKUP_WIDTH) / WORDMARK.height)} height={height} />
}

/** A long title is set smaller so it still fits the card in at most four lines. */
const titleSize = (title: string) => (title.length > 70 ? 54 : title.length > 44 ? 64 : 76)

/**
 * The picture a link to a page of this site shows when it is shared: the page's
 * own title on the site's ground, what kind of page it is, and whose site it is.
 */
export async function pageCard({ title, kind }: { title: string; kind: string }) {
  const lockup = await CardLockup({ height: 56 })
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', background: BRAND.ink, color: BRAND.paper }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 26, color: BRAND.stoneOnInk }}>
          {lockup}
          ikrar.dev
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 28, color: BRAND.stoneOnInk, marginBottom: 20 }}>{kind}</div>
          <div style={{ fontSize: titleSize(title), fontWeight: 600, letterSpacing: -1.5, lineHeight: 1.08 }}>{title}</div>
        </div>
        <div style={{ display: 'flex', borderTop: `1px solid ${BRAND.lineOnInk}`, paddingTop: 24, fontSize: 26, color: BRAND.stoneOnInk }}>{SITE_NAME} · AI Engineer</div>
      </div>
    ),
    CARD_SIZE,
  )
}
