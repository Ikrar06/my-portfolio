import { LivingEyes } from '@/components/brand/sel'
import { Bracket } from '@/components/brand/sel-shapes'
import { SEL } from '@/lib/brand/sel-geometry'

/** How far each bracket stands away from its place: the pose "open" of the brand pack. */
const { bbox, openOffset: OPEN } = SEL

/**
 * Sel with its brackets pushed apart and nothing between them but its eyes:
 * the cell came up empty. The eyes look for the pointer and blink, unless
 * less motion was asked for. Decoration; the words beside it say what happened.
 */
function OpenSel() {
  return (
    <svg
      aria-hidden="true"
      data-face
      data-pose="open"
      viewBox={`${bbox.x - OPEN} ${bbox.y} ${bbox.w + 2 * OPEN} ${bbox.h}`}
      className="lost-sel"
    >
      <g transform={`translate(${-OPEN} 0)`}>
        <Bracket side="left" />
      </g>
      <g transform={`translate(${OPEN} 0)`}>
        <Bracket side="right" />
      </g>
      <LivingEyes followCursor idleBlink />
    </svg>
  )
}

/** The page for an address the site does not have: what happened and the way home, beside Sel. */
export function Lost({ children }: { children: React.ReactNode }) {
  return (
    <div data-lost data-ground="page">
      <div className="page-column lost">
        <div className="min-w-0">{children}</div>
        <OpenSel />
      </div>
    </div>
  )
}

type LostWordsProps = {
  as?: 'h1' | 'p'
  title: string
  body: string
  /** The link home, already pointing at the right language. */
  children: React.ReactNode
  lang?: string
}

export function LostWords({ as: Title = 'h1', title, body, children, lang }: LostWordsProps) {
  return (
    <div lang={lang}>
      <Title className={Title === 'h1' ? 'text-h2 text-balance' : 'text-h3 text-balance'}>{title}</Title>
      <p className="mt-4 max-w-[40ch] text-lead text-muted text-pretty">{body}</p>
      <p className="mt-8">{children}</p>
    </div>
  )
}
