'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { AES, COPY, PBKDF2 } from '@/components/scene/studies/lockin-password-manager/copy'
import { BLOB, BORDER, CARD, DOT_GAP, DOTS, DRUM, FIELD, GATE, KEY, KEY_ENC, KEY_VER, LOCK, NAMES, RADIUS, SEALED, SECRET, STORED, TICKS, VIEW, WIRE_IN, type Name } from '@/components/scene/studies/lockin-password-manager/layout'
import { partsAt, STILL } from '@/components/scene/studies/lockin-password-manager/story'
import type { Locale } from '@/i18n/routing'
import { pathOf, type Curve } from '@/lib/scene/curve'
import { attributesOf, drawParts, type Parts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const percent = (value: number, of: number) => `${(value / of) * 100}%`
const placeOf = (name: Name) => ({ left: percent(NAMES[name].x, VIEW.w), top: percent(NAMES[name].y, VIEW.h) })
/** The marks in a sealed blob: short runs of nothing anyone can read. */
const NOISE = [
  [-24, 7],
  [-13, 4],
  [-5, 11],
  [10, 5],
  [19, 6],
] as const

/** A line that is drawn as something goes down it, over its quiet self. */
function Way({ curve, part, still, wide }: { curve: Curve; part: string; still: Parts; wide?: boolean }) {
  return (
    <>
      <path d={pathOf(curve)} className={wide ? 'scene-track' : 'lk-wire'} />
      <path data-part={part} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[part].dash, opacity: still[part].opacity }} className={wide && part === 'trail-secret' ? 'scene-trail' : 'lk-wire-lit'} />
    </>
  )
}

function Key({ name, drawn }: { name: 'enc' | 'ver'; drawn: (part: string) => object }) {
  const bow = -(KEY.shaft + KEY.bow)
  return (
    <g {...drawn(`key-${name}`)}>
      <g {...drawn(`key-${name}-body`)} className="scene-house-lit">
        <rect x={-KEY.shaft - 1} y={-2.5} width={KEY.shaft + 1} height={5} rx={2.5} />
        <rect x={-9} y={0} width={4} height={8} rx={1.5} />
        <rect x={-17} y={0} width={4} height={6} rx={1.5} />
        <circle cx={bow} r={KEY.bow} />
        <circle cx={bow} r={KEY.hole} className="scene-socket" />
      </g>
    </g>
  )
}

function Blob({ className }: { className: string }) {
  return (
    <g className={className}>
      <rect x={-BLOB.w / 2} y={-BLOB.h / 2} width={BLOB.w} height={BLOB.h} rx={BLOB.h / 2} />
      {NOISE.map(([x, w]) => (
        <rect key={x} x={x} y={-1.75} width={w} height={3.5} rx={1.75} className="scene-socket" />
      ))}
    </g>
  )
}

function LockBody({ shackle, drawn }: { shackle: string; drawn: (part: string) => object }) {
  const { w, h } = LOCK
  return (
    <>
      <path {...drawn(shackle)} d={`M-12 ${-h / 2 + 2}V${-h / 2 - 8}a12 12 0 0 1 24 0V${-h / 2 + 2}`} className="lk-shackle" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={RADIUS} />
    </>
  )
}

function Stations({ drawn }: { drawn: (part: string) => object }) {
  return (
    <>
      {STORED.map((_, index) => (
        <g key={index} {...drawn(`stored-${index}`)}>
          <Blob className="scene-house" />
        </g>
      ))}
      <g {...drawn('gate')}>
        <rect x={-GATE.w / 2} y={-GATE.h / 2} width={GATE.w} height={GATE.h} rx={RADIUS} className="scene-house" />
        <rect {...drawn('gate-lit')} x={-GATE.w / 2} y={-GATE.h / 2} width={GATE.w} height={GATE.h} rx={RADIUS} className="scene-house-lit" />
        <rect x={-4} y={-GATE.h / 2 + 7} width={8} height={14} rx={4} className="scene-socket" />
        <rect x={-14} y={8} width={28} height={4} rx={2} className="scene-socket" />
        <g transform={`translate(${GATE.w / 2 - 2} ${-GATE.h / 2 + 2})`}>
          <g {...drawn('badge')}>
            <circle r={8} className="scene-badge" />
            <path d="M-3.300 0.300l2.400 2.500 4.300-5.200" className="scene-mark" />
          </g>
        </g>
      </g>
      <g {...drawn('drum')}>
        <circle r={DRUM.r} className="scene-house" />
        <circle {...drawn('drum-lit')} r={DRUM.r} className="scene-house-lit" />
        <g {...drawn('drum-ring')}>
          {Array.from({ length: TICKS }, (_, tick) => (
            <rect key={tick} x={-2} y={-DRUM.r + 5} width={4} height={8} rx={2} transform={`rotate(${(tick * 360) / TICKS})`} className="scene-socket" />
          ))}
        </g>
        <circle r={9} className="scene-socket" />
      </g>
      <g {...drawn('lock')}>
        <g className="scene-house">
          <LockBody shackle="shackle" drawn={drawn} />
        </g>
        <g {...drawn('lock-lit')} className="scene-house-lit">
          <LockBody shackle="shackle-lit" drawn={drawn} />
        </g>
        <circle cy={-2} r={5} className="scene-socket" />
        <rect x={-2.5} y={-2} width={5} height={11} rx={2.5} className="scene-socket" />
      </g>
      <g {...drawn('card')} className="scene-house-lit">
        <rect x={-CARD.w / 2} y={-CARD.h / 2} width={CARD.w} height={CARD.h} rx={RADIUS} />
        <circle cx={-12} cy={-5} r={4} className="scene-socket" />
        <rect x={-5} y={-7} width={20} height={4} rx={2} className="scene-socket" />
        <rect x={-15} y={4} width={30} height={4} rx={2} className="scene-socket" />
      </g>
    </>
  )
}

function Field({ drawn }: { drawn: (part: string) => object }) {
  return (
    <g {...drawn('field')}>
      <rect x={-FIELD.w / 2} y={-FIELD.h / 2} width={FIELD.w} height={FIELD.h} rx={FIELD.h / 2} className="scene-house-lit" />
      {Array.from({ length: DOTS }, (_, dot) => (
        <g key={dot} transform={`translate(${(dot - (DOTS - 1) / 2) * DOT_GAP} 0)`}>
          <circle {...drawn(`dot-${dot}`)} r={4.5} className="scene-socket" />
        </g>
      ))}
    </g>
  )
}

/**
 * LockIn as a short story that plays over and over: the master password is
 * stretched by PBKDF2 into two keys in the browser, the verification key is
 * checked by the server, the encryption key seals a secret into a blob, and
 * only the blob crosses to the server; logout then clears the keys. story.ts
 * is the story, lib/scene/engine.ts runs it. As rendered here, and without
 * JavaScript, the secret is sealed and stored and both keys are in place.
 */
export function Scene({ name }: { name: string }) {
  const locale = useLocale() as Locale
  const copy = COPY[locale] ?? COPY.en
  const still = partsAt(STILL, copy.count)
  const { drawn, set } = attributesOf(still)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const { frame, lean, dispose } = drawParts(el, (time) => partsAt(time, copy.count), STILL)
    const stop = playScene(el, { frame, lean, still: STILL }, null)
    return () => {
      stop()
      dispose()
    }
  }, [copy])

  const label = (part: Name, text: string, extra = '') => (
    <span className={`scene-name lk-name ${extra}`} data-side={NAMES[part].side} {...set(`name-${part}`, placeOf(part))}>
      {text}
    </span>
  )

  return (
    <div ref={root} role="img" aria-label={copy.alt} data-name={name} data-scene="lockin-password-manager" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
          <path {...drawn('border')} d={`M${BORDER.from} ${BORDER.y}H${BORDER.to}`} className="lk-border" />
          <g {...drawn('map')}>
            <Way curve={WIRE_IN} part="wire-in" still={still} />
            <Way curve={KEY_ENC} part="trail-enc" still={still} />
            <Way curve={KEY_VER} part="trail-ver" still={still} />
            <Way curve={SECRET} part="trail-secret" still={still} wide />
            <Way curve={SEALED} part="trail-blob" still={still} wide />
          </g>
          <Stations drawn={drawn} />
          <g {...drawn('blob')}>
            <Blob className="scene-house-lit" />
          </g>
          <Field drawn={drawn} />
          <Key name="ver" drawn={drawn} />
          <Key name="enc" drawn={drawn} />
          <g {...drawn('ball')}>
            <g {...drawn('ball-body')}>
              <circle r={10} data-accent className="scene-ball" />
              <rect x={-5} y={-3.2} width={2.8} height={6.4} rx={1.4} className="scene-eye" />
              <rect x={2.2} y={-3.2} width={2.8} height={6.4} rx={1.4} className="scene-eye" />
            </g>
          </g>
        </svg>
        {label('browser', copy.browser)}
        {label('server', copy.server)}
        {label('master', copy.master)}
        {label('pbkdf2', PBKDF2)}
        {label('aes', AES)}
        {label('enc', copy.encryption, 'lk-key-name')}
        {label('ver', copy.verification, 'lk-key-name')}
        <span className="scene-count-chip lk-name" data-side={NAMES.count.side} {...set('count', placeOf('count'))}>
          <span data-part="count-text">{still['count-text'].text}</span>
        </span>
        <span className="scene-count-chip lk-name lk-logout" data-side={NAMES.logout.side} {...set('logout', placeOf('logout'))}>
          {copy.logout}
        </span>
      </div>
    </div>
  )
}
