import { ImageResponse } from 'next/og'
import { SITE_NAME } from '@/lib/seo'

export const alt = `${SITE_NAME} — AI Engineer`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const BG = '#0A0A0A'
const FG = '#EDEDEA'
const MUTED = '#A3A39E'
const ACCENT = '#FF5A1F'

export default function OpengraphImage() {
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
          background: BG,
          color: FG,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 26, color: MUTED }}>
          <div style={{ width: 16, height: 16, background: ACCENT, marginRight: 16 }} />
          ikrar.dev
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 84, fontWeight: 600, letterSpacing: -2 }}>{SITE_NAME}</div>
          <div style={{ fontSize: 40, color: MUTED, marginTop: 12 }}>AI Engineer</div>
        </div>
      </div>
    ),
    size,
  )
}
