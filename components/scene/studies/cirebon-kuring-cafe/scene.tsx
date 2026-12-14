'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { COPY, DATABASE } from '@/components/scene/studies/cirebon-kuring-cafe/copy'
import { BAR, BARS, BASE, CHECK_R, CHECKS, DB, DB_SIZE, DOCK, DOCK_R, QR_Y, ROLE, SCREENS, SHAPE, STATIONS, STEPS, STOCK, TRACKS, VIEW, WATCHERS, pipOf, reverse, type Kind } from '@/components/scene/studies/cirebon-kuring-cafe/layout'
import { INS, partsAt, STILL } from '@/components/scene/studies/cirebon-kuring-cafe/story'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
/** Room between a screen and its name. */
const NAME_GAP = 8

/** The outline of a screen, drawn round its middle; the dashboard stands on a base. */
function Body({ kind }: { kind: Kind }) {
  const { w, h, r } = SHAPE[kind]
  return (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} />
      {kind === 'laptop' ? <rect x={-w / 2 - BASE.over} y={h / 2 + BASE.gap} width={w + BASE.over * 2} height={BASE.h} rx={BASE.h / 2} /> : null}
    </>
  )
}

/** A QR code as a guest finds it on the table. */
function Qr() {
  return (
    <g transform={`translate(0 ${QR_Y})`}>
      <rect x={-13} y={-13} width={26} height={26} rx={4} className="scene-socket" />
      <g className="scene-house-lit">
        {[
          [-10, -10],
          [3, -10],
          [-10, 3],
        ].map(([x, y]) => (
          <rect key={`${x}${y}`} x={x} y={y} width={7} height={7} rx={1.5} />
        ))}
        <rect x={4} y={4} width={2.5} height={2.5} rx={0.6} />
        <rect x={7.5} y={7.5} width={2.5} height={2.5} rx={0.6} />
        <rect x={4} y={7.5} width={2.5} height={2.5} rx={0.6} />
      </g>
      <rect {...drawn('scan')} x={-15} y={-1.5} width={30} height={3} rx={1.5} className="scene-ball" />
    </g>
  )
}

/** The sign of each role, drawn round its middle; its moving piece is what the role does to the order. */
function Role({ station }: { station: number }) {
  if (station === 0)
    return (
      <>
        <circle r={12} className="scene-socket" />
        <path data-part="role-0" d="M-5.500 0.500l3.700 3.700 7.300-8.200" pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still['role-0'].dash }} className="ckc-mark" />
      </>
    )
  if (station === 1)
    return (
      <>
        <path d="M-12 1h24v1a9 9 0 0 1 -9 9h-6a9 9 0 0 1 -9 -9z" className="scene-socket" />
        <path {...drawn('role-1')} d="M-6 -3c-2.500 -2.500 2.500 -4.500 0 -8M0 -3c-2.500 -2.500 2.500 -4.500 0 -8M6 -3c-2.500 -2.500 2.500 -4.500 0 -8" className="ckc-steam" />
      </>
    )
  return (
    <>
      <rect x={-13} y={6} width={26} height={4} rx={2} className="scene-socket" />
      <g transform="translate(0 5)">
        <g {...drawn('role-2')} className="scene-socket">
          <path d="M-10 0a10 10 0 0 1 20 0z" />
          <circle cy={-12} r={2.200} />
        </g>
      </g>
    </>
  )
}

/** What is on a screen besides its status lights: the QR code, lines of a list, a station's dock and role, or the stock. */
function Content({ screen, kind }: { screen: number; kind: Kind }) {
  if (kind === 'phone') return <Qr />
  if (screen === STOCK)
    return BARS.map(({ h }, bar) => (
      <g key={bar} {...drawn(`bar-${bar}`)}>
        <rect y={-h} width={BAR.w} height={h} rx={3} className="scene-socket" />
      </g>
    ))
  const station = (STATIONS as readonly number[]).indexOf(screen)
  if (station >= 0)
    return (
      <>
        <circle cx={DOCK.x} cy={DOCK.y} r={DOCK_R} className="ckc-ring" />
        <g transform={`translate(${ROLE.x} ${ROLE.y})`}>
          <Role station={station} />
        </g>
      </>
    )
  return [-23, -14, -5].map((y, line) => <rect key={y} x={-44} y={y} width={[66, 48, 58][line]} height={4} rx={2} className="scene-socket" />)
}

function Screen({ screen, kind }: { screen: number; kind: Kind }) {
  const watches = (WATCHERS as readonly number[]).includes(screen)
  return (
    <g {...drawn(`screen-${screen}`)}>
      <g className="scene-house">
        <Body kind={kind} />
      </g>
      <g className="scene-house-lit" {...drawn(`lit-${screen}`)}>
        <Body kind={kind} />
      </g>
      <Content screen={screen} kind={kind} />
      {watches
        ? Array.from({ length: STEPS }, (_, step) => {
            const { x, y, r } = pipOf(kind, step)
            return (
              <g key={step}>
                <circle cx={x} cy={y} r={r} className="scene-socket" />
                <circle {...drawn(`pip-${screen}-${step}`)} r={r} className="scene-ball" />
              </g>
            )
          })
        : null}
      {screen < CHECKS.length ? (
        <g {...drawn(`check-${screen}`)}>
          <circle r={CHECK_R} className="scene-badge" />
          <path d="M-3.300 0.300l2.400 2.500 4.300-5.200" className="ckc-mark" />
        </g>
      ) : null}
    </g>
  )
}

/** A trail along a track, drawn from where it starts. */
function Trail({ name, curve }: { name: string; curve: (typeof TRACKS)[number] }) {
  return <path data-part={name} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[name].dash }} className="scene-trail" />
}

/** Where a screen's name is set: above the two at the top, below the tablets. */
function namePlace(screen: number): React.CSSProperties {
  const { x, y, kind } = SCREENS[screen]
  const half = SHAPE[kind].h / 2
  return screen < 2 ? { left: percent(x, VIEW.w), bottom: percent(VIEW.h - (y - half - NAME_GAP), VIEW.h) } : { left: percent(x, VIEW.w), top: percent(y + half + NAME_GAP, VIEW.h) }
}

/**
 * Cirebon Kuring Cafe as a short story that plays over and over: an order
 * leaves the QR code on a guest's phone, goes through the one database to the
 * cashier, the kitchen and the waiter, and every change lights the same step
 * on every screen at once; served, it takes its ingredients off the stock.
 * story.ts is the story, lib/scene/engine.ts runs it. As rendered here, and
 * without JavaScript, the order is finished.
 */
export function Scene({ name }: { name: string }) {
  const copy = COPY[useLocale() as Locale] ?? COPY.en
  const root = useRef<HTMLDivElement>(null)
  const names = [copy.phone, copy.laptop, ...copy.roles]

  useEffect(() => {
    const el = root.current
    if (!el) return
    const { frame, lean, dispose } = drawParts(el, partsAt, STILL)
    const stop = playScene(el, { frame, lean, still: STILL }, null)
    return () => {
      stop()
      dispose()
    }
  }, [])

  return (
    <div ref={root} role="img" aria-label={copy.alt} data-name={name} data-scene="cirebon-kuring-cafe" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <g {...drawn('map')}>
            {TRACKS.map((curve, screen) => (
              <path key={screen} d={pathOf(curve)} className="scene-track" />
            ))}
          </g>
          {TRACKS.map((curve, screen) => (
            <Trail key={screen} name={`out-${screen}`} curve={curve} />
          ))}
          {INS.map((screen) => (
            <Trail key={screen} name={`in-${screen}`} curve={reverse(TRACKS[screen])} />
          ))}
          <g {...drawn('db')} className="scene-house-lit">
            <rect x={-DB_SIZE.w / 2} y={-DB_SIZE.h / 2} width={DB_SIZE.w} height={DB_SIZE.h} rx={DB_SIZE.r} />
            <path d="M-56 -12C-30 0 30 0 56 -12M-56 12C-30 24 30 24 56 12" className="scene-shell-rule" />
          </g>
          {SCREENS.map(({ kind }, screen) => (
            <Screen key={screen} screen={screen} kind={kind} />
          ))}
          <g {...drawn('ball')}>
            <g {...drawn('ball-body')}>
              <circle r={10} className="scene-ball" />
              <rect x={-5} y={-3.2} width={2.8} height={6.4} rx={1.4} className="scene-eye" />
              <rect x={2.2} y={-3.2} width={2.8} height={6.4} rx={1.4} className="scene-eye" />
            </g>
          </g>
        </svg>
        <span className="scene-name scene-name-side" {...set('name-db', { left: percent(DB.x + DB_SIZE.w / 2 + 10, VIEW.w), top: percent(DB.y, VIEW.h) })}>
          {DATABASE}
        </span>
        {names.map((label, screen) => (
          <span key={screen} className={screen < 2 ? 'scene-name scene-name-top' : 'scene-name'} {...set(`name-${screen}`, namePlace(screen))}>
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}
