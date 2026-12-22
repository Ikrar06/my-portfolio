'use client'

import { useEffect, useMemo, useRef, type CSSProperties } from 'react'
import { letterStory } from '@/components/scene/letter-story'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'
import { LAYOUTS, type Layout } from '@/lib/scene/flight'

/** What a part is scaled and turned about, in the frame's units. */
const about = (x: number, y: number): CSSProperties => ({ transformOrigin: `${x}px ${y}px` })
/** The paper plane, pointing right, its middle at 0, 0. */
const PLANE = '9,0 -8,-6.5 -4.5,0 -8,6.5'
const DOTS = [-15, 0, 15] as const

/**
 * The scene beside the closing band's words (components/scene/letter-story.ts):
 * a letter is typed and sent, flies off as a paper plane and is answered.
 * The words in it are given: who it is to, its lines as they are to be typed,
 * and the two lines of the answer.
 * It is drawn in one of two layouts (lib/scene/flight.ts): wide beside the
 * words, tall over them on a phone; the band shows the one that fits.
 * It stands on the band itself, with no ground of its own: one drawing, moved
 * by the story's camera and faded out towards the edges.
 * Decoration: hidden from assistive technology, nothing in it can be focused.
 * What is rendered is the story's still moment.
 */
export function CtaLetter({ to, lines, reply, layout = 'wide' }: { to: string; lines: readonly string[]; reply: readonly string[]; layout?: Layout }) {
  const { BUBBLE, BUBBLE_AT, BUTTON, BUTTON_AT, CARD, ANCHOR, FLIGHT_D, FRAME, LINES, REPLY } = LAYOUTS[layout]
  const STAMP = { x: BUBBLE.x + BUBBLE.w - 6, y: BUBBLE.y + 6, r: 9.5 }
  const TRAIL_WINDOW = `letter-trail-window-${layout}`
  const root = useRef<HTMLDivElement>(null)
  // Told again only when the words change.
  const written = lines.join('\n')
  const story = useMemo(() => letterStory({ lines: written.split('\n'), layout }), [written, layout])
  const STILL = story.partsAt(story.still)
  const { set } = attributesOf(STILL)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const drawn = drawParts(el, story.partsAt, story.still)
    const stop = playScene(el, { frame: drawn.frame, still: story.still, opens: 0 }, null)
    return () => {
      stop()
      drawn.dispose()
    }
  }, [story])

  return (
    <div ref={root} data-scene="letter" data-layout={layout} aria-hidden="true" className="letter">
      <div {...set('stage')} className="letter-layer">
        <div {...set('cam')} className="letter-layer letter-cam">
          <svg viewBox={`0 0 ${FRAME.w} ${FRAME.h}`} className="letter-drawing">
            {/* The line that ties the answer back to the letter runs under both, so only what lies between them shows. */}
            <path data-part="link" pathLength={1} d={FLIGHT_D} className="letter-link" style={{ strokeDashoffset: STILL.link.dash }} />
            {/* The trail is a row of dashes seen through a window: opened as far as the plane has flown, closed again from behind. */}
            <mask id={TRAIL_WINDOW} maskUnits="userSpaceOnUse" x={0} y={0} width={FRAME.w} height={FRAME.h}>
              <path data-part="trail" pathLength={1} d={FLIGHT_D} className="letter-window" style={{ strokeDashoffset: STILL.trail.dash }} />
              <path data-part="trail-gone" pathLength={1} d={FLIGHT_D} className="letter-window letter-window-shut" style={{ strokeDashoffset: STILL['trail-gone'].dash }} />
            </mask>
            <path d={FLIGHT_D} mask={`url(#${TRAIL_WINDOW})`} className="letter-trail" />

            <g {...set('card', about(CARD.x + CARD.w / 2, CARD.y + CARD.h / 2))}>
              <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={CARD.r} className="letter-paper" />
              <circle cx={CARD.x + 19} cy={CARD.y + 17} r={5.5} className="letter-ink" />
              <text x={CARD.x + 29} y={CARD.y + 20} className="letter-ink letter-to">
                {to}
              </text>
              <rect x={CARD.x + 14} y={CARD.y + 31} width={CARD.w - 28} height={1} className="letter-rule" />
              <g {...set('body')}>
                {lines.map((line, index) => (
                  <text key={index} data-part={`line-${index}`} x={LINES[index]?.x} y={(LINES[index]?.y ?? 0) + 6} className="letter-ink letter-typed">
                    {line}
                  </text>
                ))}
              </g>
              <g {...set('button', about(BUTTON_AT.x, BUTTON_AT.y))}>
                <rect x={BUTTON.x} y={BUTTON.y} width={BUTTON.w} height={BUTTON.h} rx={BUTTON.h / 2} className="letter-ink" />
                <polygon {...set('sign-plane')} points={PLANE} transform={`translate(${BUTTON_AT.x} ${BUTTON_AT.y}) scale(0.55)`} className="letter-paper" />
                <path {...set('sign-tick', about(BUTTON_AT.x, BUTTON_AT.y))} d={`M${BUTTON_AT.x - 4.5} ${BUTTON_AT.y + 0.2}l3 3l6-6.4`} className="letter-check" />
              </g>
            </g>

            <path data-part="shape" d={STILL.shape.d} className="letter-shape" style={{ fill: STILL.shape.fill, opacity: STILL.shape.opacity }} />
            <g {...set('bubble', about(ANCHOR.x, ANCHOR.y))}>
              {DOTS.map((dx, index) => (
                <circle key={index} {...set(`dot-${index}`)} cx={BUBBLE_AT.x + dx} cy={BUBBLE_AT.y} r={3.2} className="letter-paper" />
              ))}
              {reply.map((line, index) => (
                <text key={index} {...set(`reply-${index}`)} x={REPLY[index]?.x} y={(REPLY[index]?.y ?? 0) + 7} className="letter-paper letter-said">
                  {line}
                </text>
              ))}
              <g {...set('stamp', about(STAMP.x, STAMP.y))}>
                <circle cx={STAMP.x} cy={STAMP.y} r={STAMP.r} className="letter-paper letter-edged" />
                <path d={`M${STAMP.x - 4.2} ${STAMP.y + 0.3}l2.9 2.9l5.6-6`} className="letter-check letter-check-ink" />
              </g>
            </g>

            <polygon {...set('pointer')} points="0,0 0,13 3.6,9.8 6.2,15 8.2,14 5.7,9 10,9" className="letter-ink letter-edged-paper" />
          </svg>
        </div>
      </div>
    </div>
  )
}
