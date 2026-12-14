import type { Metadata } from 'next'
import Image from 'next/image'
import { SelStates } from './sel-states'
import { Lockup } from '@/components/brand/lockup'
import { Sel } from '@/components/brand/sel'
import { Wordmark } from '@/components/brand/wordmark'

/**
 * Every form of the brand on every ground, for review. It exists only under
 * `next dev` (see pageExtensions in next.config.ts) and goes away in phase 6.
 */
export const metadata: Metadata = { title: 'Brand', robots: { index: false, follow: false } }

const GROUNDS = ['paper', 'white', 'ink', 'signal'] as const
const SIZES = [24, 40, 64, 96] as const
const POSES = ['diam', 'kedip', 'berpikir', 'senang', 'terbuka'] as const
const ICONS = ['favicon', 'sel-icon-dark', 'sel-icon-light', 'sel-icon-orange'] as const

const LABEL = 'font-mono text-[length:var(--text-label)] font-medium text-[var(--fg-muted)]'

function Row({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-4">
      <p className={LABEL}>{name}</p>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-6">{children}</div>
    </div>
  )
}

function Samples() {
  return (
    <>
      <Row name="Eyes, at 24, 40, 64 and 96 px">
        {SIZES.map((size) => (
          <Sel key={size} size={size} />
        ))}
      </Row>
      <Row name="Follows the pointer, and blinks">
        <Sel size={128} followCursor idleBlink label="Sel, following the pointer" />
      </Row>
      <Row name="Running, then numbers">
        <Sel size={64} content="running" />
        <Sel size={64} content={1} />
        <Sel size={64} content={6} />
        <Sel size={64} content={12} />
      </Row>
      <Row name="Change of content">
        <SelStates />
      </Row>
      <Row name="Wordmark">
        <Wordmark size={72} label="ikrar" />
      </Row>
      <Row name="Lockups, at 20, 32 and 64 px, and stacked">
        <Lockup size={20} />
        <Lockup size={32} />
        <Lockup size={64} label="ikrar" />
        <Lockup layout="vertical" size={144} />
      </Row>
    </>
  )
}

export default function BrandPage() {
  return (
    <div data-brand className="bg-[var(--bg)] text-[var(--fg)]">
      <div className="mx-auto grid max-w-page gap-12 px-gutter py-section">
        <h1 className="text-h2 font-semibold tracking-tight">Brand</h1>

        <div className="grid gap-8">
          <h2 className="text-h3 font-semibold">The theme&apos;s own ground</h2>
          <Samples />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {GROUNDS.map((ground) => (
            <div key={ground} data-ground={ground} className="grid content-start gap-8 rounded-card border border-[var(--border)] p-6 md:p-10">
              <h2 className="text-h3 font-semibold capitalize">{ground}</h2>
              <Samples />
            </div>
          ))}
        </div>

        <div data-ground="paper" className="grid gap-8 rounded-card p-6 md:p-10">
          <h2 className="text-h3 font-semibold">Files</h2>
          <Row name="Poses">
            {POSES.map((pose) => (
              <Image loading="eager" key={pose} src={`/brand/poses/sel-${pose}.svg`} alt={pose} width={120} height={120} unoptimized />
            ))}
          </Row>
          <Row name="Icons, at 96, 32 and 16 px">
            {ICONS.flatMap((icon) =>
              [96, 32, 16].map((size) => <Image loading="eager" key={`${icon}-${size}`} src={`/brand/${icon}.svg`} alt={icon} width={size} height={size} unoptimized />),
            )}
          </Row>
        </div>
      </div>
    </div>
  )
}
