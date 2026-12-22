import { BARS } from '@/components/scene/tabe-story'
import { AGENT, FLOOR, FORM, GROUND, HOUSES, LAYERS, SCREEN, SKY } from '@/components/scene/tabe-street'
import type { attributesOf } from '@/lib/scene/draw'

/** The drawn things of Tabe Lontara's street, each round its own middle or its own foot. */
type Drawn = ReturnType<typeof attributesOf>['drawn']

/** A speech bubble that stands on its tail; its foot is at 0, 0. */
const BUBBLE = 'M-20 -64H20A18 18 0 0 1 38 -46V-29A18 18 0 0 1 20 -11H10L0 0L-6 -11H-20A18 18 0 0 1 -38 -29V-46A18 18 0 0 1 -20 -64Z'
/** The middle of its face. */
const FACE = -37.5
const BAR = { w: 6.5, h: 25, apart: 15 }

/** One building on the ground: a gable over the walls, or a flat top with its corners taken off. */
const building = ({ w, h, roof }: (typeof HOUSES)[number]) =>
  roof ? `M0 0V${-h}L${w / 2} ${-h - roof}L${w} ${-h}V0Z` : `M0 0V${-h + 7}A7 7 0 0 1 7 ${-h}H${w - 7}A7 7 0 0 1 ${w} ${-h + 7}V0Z`

/** A layer's row, as many times as the frame needs it. */
function Rows({ layer, children }: { layer: keyof typeof LAYERS; children: React.ReactNode }) {
  const { copies, repeats } = LAYERS[layer]
  return Array.from({ length: copies }, (_, row) => (
    <g key={row} transform={`translate(${row * repeats} 0)`}>
      {children}
    </g>
  ))
}

export function Buildings({ layer }: { layer: 'sky' | 'houses' }) {
  const row = layer === 'sky' ? SKY : HOUSES
  return (
    <Rows layer={layer}>
      {row.map((one) => (
        <path key={one.x} transform={`translate(${one.x} ${GROUND})`} d={building(one)} />
      ))}
    </Rows>
  )
}

/** The agent: a head with two eyes, looking down at its work, and under it the stamp it marks a complaint with. */
export function Agent() {
  const { h, stamp } = AGENT
  return (
    <>
      <rect x={-37} y={-h / 2} width={74} height={h} rx={17} />
      <path d={`M-9 ${h / 2 - 2}V${h / 2 + stamp - 5}a5 5 0 0 0 5 5H4a5 5 0 0 0 5 -5V${h / 2 - 2}Z`} />
      <rect x={-13} y={-7} width={7} height={15} rx={3.5} className="scene-socket" />
      <rect x={6} y={-7} width={7} height={15} rx={3.5} className="scene-socket" />
    </>
  )
}

function Screen() {
  const { w, h, y } = SCREEN
  return (
    <>
      <rect x={-6} y={h / 2 - 2} width={12} height={FLOOR - y - h / 2 + 2} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} />
      <path d="M-46 -22h92" className="scene-shell-rule" />
      <rect x={-48} y={-7} width={52} height={5} rx={2.5} className="scene-socket" />
      <rect x={-48} y={6} width={38} height={5} rx={2.5} className="scene-socket" />
      <rect x={-48} y={19} width={46} height={5} rx={2.5} className="scene-socket" />
    </>
  )
}

/** The officer's screen on its stand, dim until the complaint is before it. */
export function Officer({ drawn }: { drawn: Drawn }) {
  return (
    <g {...drawn('officer')}>
      <g className="scene-house">
        <Screen />
      </g>
      <g className="scene-house-lit" {...drawn('officer-lit')}>
        <Screen />
      </g>
      <g transform="translate(32 8)">
        <g {...drawn('check')}>
          <circle r={16} data-accent className="scene-ball" />
          <path d="M-7 0.8l4.6 4.6L7 -5" className="tabe-tick" />
        </g>
      </g>
    </g>
  )
}

/** The form of Lontara+: its lines are written, and the button at its foot is left alone. */
export function Form({ drawn }: { drawn: Drawn }) {
  const { w, h } = FORM
  const page = <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} />
  return (
    <g {...drawn('form')}>
      <g className="scene-house">{page}</g>
      <g {...drawn('draft-lit')} className="scene-house-lit">
        {page}
        {Array.from({ length: FORM.lines }, (_, line) => (
          // Each line is written from its left end.
          <g key={line} transform={`translate(${-w / 2 + 16} ${-h / 2 + 24 + line * 18})`}>
            <rect {...drawn(`draft-line-${line}`)} y={-3} width={line === FORM.lines - 1 ? 44 : w - 32} height={6} rx={3} className="scene-socket" />
          </g>
        ))}
      </g>
      <rect x={-w / 2 + 16} y={h / 2 - 36} width={w - 32} height={20} rx={10} className="tabe-unpressed" />
    </g>
  )
}

/** The complaint: a voice while it is spoken, and a face once it is sent. */
export function Bubble({ drawn }: { drawn: Drawn }) {
  return (
    <>
      <path d={BUBBLE} data-accent className="tabe-bubble" />
      <g {...drawn('face')}>
        {Array.from({ length: BARS }, (_, bar) => (
          <g key={bar} transform={`translate(${(bar - (BARS - 1) / 2) * BAR.apart} ${FACE})`}>
            <rect {...drawn(`bar-${bar}`)} x={-BAR.w / 2} y={-BAR.h / 2} width={BAR.w} height={BAR.h} rx={BAR.w / 2} className="scene-eye" />
          </g>
        ))}
      </g>
      <Badges drawn={drawn} />
    </>
  )
}

/** The neighbour's complaint about the same thing: the same shape, waiting in the card's grey until it joins. */
export function Neighbour({ drawn }: { drawn: Drawn }) {
  return (
    <g {...drawn('neighbour')}>
      <path d={BUBBLE} className="tabe-neighbour" />
      {[-1, 1].map((side) => (
        <rect key={side} x={side * 7.5 - 3.25} y={FACE - 8} width={6.5} height={16} rx={3.25} className="scene-socket" />
      ))}
    </g>
  )
}

/** The badge each of the agent's steps leaves, one to a corner: a tag, a pin, two complaints in one, and a gauge. */
const BADGES = [
  {
    x: -33,
    y: -58,
    art: (
      <>
        <path d="M-6.5 -5H0.5a2 2 0 0 1 1.4 0.6L7 0L1.9 4.4A2 2 0 0 1 0.5 5H-6.5Z" className="scene-socket" />
        <circle cx={-3.2} r={1.3} />
      </>
    ),
  },
  {
    x: 33,
    y: -58,
    art: (
      <>
        <path d="M0 7.5C0 7.5 -5.5 2.6 -5.5 -1.5a5.5 5.5 0 0 1 11 0C5.5 2.6 0 7.5 0 7.5Z" className="scene-socket" />
        <circle cy={-1.5} r={2} />
      </>
    ),
  },
  {
    x: -33,
    y: -17,
    art: (
      <>
        <rect x={-7} y={-6.5} width={9.5} height={8} rx={2.5} className="scene-socket" />
        <rect x={-3} y={-2.5} width={10.5} height={9} rx={3} className="scene-socket tabe-over" />
      </>
    ),
  },
  {
    x: 33,
    y: -17,
    art: [4, 7, 11].map((h, bar) => <rect key={h} x={-6.5 + bar * 5} y={5.5 - h} width={3} height={h} rx={1.5} className="scene-socket" />),
  },
] as const

function Badges({ drawn }: { drawn: Drawn }) {
  return BADGES.map(({ x, y, art }, step) => (
    <g key={step} transform={`translate(${x} ${y})`}>
      <g {...drawn(`mark-${step}`)} className="scene-house-lit">
        <circle r={12.5} className="tabe-mark" />
        {art}
      </g>
    </g>
  ))
}

/** Word of the complaint: it has been dealt with. */
export function Status({ drawn }: { drawn: Drawn }) {
  return (
    <g {...drawn('status')}>
      <circle r={15} data-accent className="tabe-bubble" />
      <path d="M-6.5 0.7l4.3 4.3L6.5 -4.7" className="tabe-tick" />
    </g>
  )
}

