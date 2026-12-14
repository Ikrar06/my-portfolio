import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { BRAND } from '@/lib/brand/colors'
import { LOCKUP, WORDMARK } from '@/lib/brand/sel-geometry'
import { SITE_NAME } from '@/lib/seo'

export const CARD_SIZE = { width: 1200, height: 630 }
export const CARD_TYPE = 'image/png'
export const SITE_HOST = 'ikrar.dev'
export const ROLE = 'AI Engineer'

const LOCKUP_WIDTH = LOCKUP.markSize.w + LOCKUP.gapHorizontal + WORDMARK.width
/** The lockup as the brand pack draws it for each ground. */
const LOCKUP_FILE = { paper: 'lockup-horizontal-ink.svg', signal: 'lockup-horizontal-on-orange.svg' } as const
/** Sizes and distances on the card, in its own pixels. */
const CARD = { pad: 72, radius: 999, bar: 20, lockup: 56, label: 26, chipPad: '10px 24px' } as const

/**
 * The site's two faces, since the renderer knows no font of its own that
 * matches the pages. Each path is written out in full: the build packs a file
 * with the server only when it can read its whole name here.
 */
async function fonts() {
  const [regular, semibold, mono] = await Promise.all([
    readFile(path.join(process.cwd(), 'node_modules/geist/dist/fonts/geist-sans/Geist-Regular.ttf')),
    readFile(path.join(process.cwd(), 'node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.ttf')),
    readFile(path.join(process.cwd(), 'node_modules/geist/dist/fonts/geist-mono/GeistMono-Regular.ttf')),
  ])
  return [
    { name: 'Geist', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Geist', data: semibold, weight: 600 as const, style: 'normal' as const },
    { name: 'Geist Mono', data: mono, weight: 400 as const, style: 'normal' as const },
  ]
}

/** Sel and the wordmark, as drawn for this ground, at this height. */
export async function CardLockup({ height, ground }: { height: number; ground: keyof typeof LOCKUP_FILE }) {
  const svg = (await readFile(path.join(process.cwd(), 'public/brand', LOCKUP_FILE[ground]))).toString('base64')
  // A picture for next/og, not for the page: there is no next/image here.
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="" src={`data:image/svg+xml;base64,${svg}`} width={Math.round((height * LOCKUP_WIDTH) / WORDMARK.height)} height={height} />
}

/** A long title is set smaller so it still fits the card in at most four lines. */
const titleSize = (title: string) => (title.length > 70 ? 54 : title.length > 44 ? 64 : 78)

type PageCard = {
  title: string
  /** What kind of page or work it is, each shown as a chip. */
  chips?: readonly string[]
  year?: number | string
}

/**
 * The picture a link to a page of this site shows when it is shared: the
 * lockup, what kind of work the page is about as chips, and the page's own
 * title, on the site's paper with one bar of the signal colour at its foot.
 */
export async function pageCard({ title, chips = [], year }: PageCard) {
  const [lockup, faces] = await Promise.all([CardLockup({ height: CARD.lockup, ground: 'paper' }), fonts()])
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: BRAND.paper, color: BRAND.ink, fontFamily: 'Geist' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: CARD.pad }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: 'Geist Mono', fontSize: CARD.label, color: BRAND.stone }}>
            {lockup}
            {SITE_HOST}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {chips.length > 0 || year ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28, fontFamily: 'Geist Mono', fontSize: CARD.label }}>
                {chips.map((chip) => (
                  <div key={chip} style={{ display: 'flex', padding: CARD.chipPad, border: `2px solid ${BRAND.ink}`, borderRadius: CARD.radius }}>
                    {chip}
                  </div>
                ))}
                {year ? <div style={{ display: 'flex', color: BRAND.stone }}>{year}</div> : null}
              </div>
            ) : null}
            <div style={{ display: 'flex', fontSize: titleSize(title), fontWeight: 600, letterSpacing: -2, lineHeight: 1.06 }}>{title}</div>
          </div>
        </div>
        <div style={{ display: 'flex', height: CARD.bar, background: BRAND.signal }} />
      </div>
    ),
    { ...CARD_SIZE, fonts: faces },
  )
}

/**
 * The picture a link to the site itself shows: the lockup at the size of a
 * poster on the signal colour, as the landing page closes, with whose site it
 * is and what he does.
 */
export async function homeCard() {
  const [lockup, faces] = await Promise.all([CardLockup({ height: 168, ground: 'signal' }), fonts()])
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: CARD.pad, background: BRAND.signal, color: BRAND.ink, fontFamily: 'Geist' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', fontFamily: 'Geist Mono', fontSize: CARD.label }}>{SITE_HOST}</div>
        {lockup}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', fontSize: 52, fontWeight: 600, letterSpacing: -1.5 }}>{SITE_NAME}</div>
          <div style={{ display: 'flex', fontFamily: 'Geist Mono', fontSize: 30 }}>{ROLE}</div>
        </div>
      </div>
    ),
    { ...CARD_SIZE, fonts: faces },
  )
}
