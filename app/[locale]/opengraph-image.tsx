import { ImageResponse } from 'next/og'
import { BRAND } from '@/lib/brand/colors'
import { CardLockup } from '@/lib/og-card'
import { SITE_NAME } from '@/lib/seo'

export const alt = `${SITE_NAME} — AI Engineer`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OpengraphImage() {
  const lockup = await CardLockup({ height: 96 })
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: BRAND.ink,
          color: BRAND.paper,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 26, color: BRAND.stoneOnInk }}>
          {lockup}
          ikrar.dev
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 84, fontWeight: 600, letterSpacing: -2 }}>{SITE_NAME}</div>
          <div style={{ fontSize: 40, color: BRAND.stoneOnInk, marginTop: 12 }}>AI Engineer</div>
        </div>
      </div>
    ),
    size,
  )
}
