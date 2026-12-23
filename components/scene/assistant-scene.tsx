'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { ASSISTANT_COPY } from '@/components/scene/assistant-copy'
import { drawAssistant } from '@/components/scene/assistant-draw'
import { CHECK, DOCS, GATE_HALF, layout, PICKED, PLACE, TEETH } from '@/components/scene/assistant-layout'
import { API, NODE, pathOf, poseAt, SPUR, STILL, TRACK, VIEW } from '@/components/scene/assistant-pose'
import type { Locale } from '@/i18n/routing'
import { attributesOf } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

/** The moment the page is sent with: the whole machine, lit, and the answer written. */
const still = layout(poseAt(STILL))
const { drawn, set } = attributesOf(still.parts)
const here = ({ x, y }: { x: number; y: number }) => `translate(${x} ${y})`

/** A station's body, once unlit and once lit over it. */
function House({ lit, children }: { lit: number; children: React.ReactNode }) {
  return (
    <>
      <g className="scene-house">{children}</g>
      <g className="scene-house-lit" {...drawn(`lit-${lit}`)}>
        {children}
      </g>
    </>
  )
}

function Check({ name }: { name: keyof typeof CHECK }) {
  return (
    <g {...drawn(`check-${name}`)}>
      <circle r={7.5} className="scene-badge" />
      <path d="M-3.300 0.300l2.400 2.500 4.300-5.200" className="scene-mark" />
    </g>
  )
}

/**
 * A question in its bubble, letter by letter, so each can be shown in its turn
 * without setting the line again. The caret is drawn by the stop it stands at
 * (styles/scene.css), so it takes no room and goes along with the last letter.
 */
function Question({ text, round }: { text: string; round: 'answered' | 'stopped' }) {
  const count = Math.round(still.typed[round] * [...text].length)
  return (
    <p aria-hidden="true" className="scene-ask" {...set(`ask-${round}`, PLACE.ask)}>
      <span {...set(`words-${round}`)}>
        <span data-stop />
        {[...text].map((letter, index) => (
          <span key={index} data-stop data-letter style={{ opacity: index < count ? 1 : 0 }}>
            {letter}
          </span>
        ))}
      </span>
    </p>
  )
}

function Machine({ intent }: { intent: string }) {
  const tag = 14 + [...intent].length * 4.5
  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true" className="scene-world">
      <g {...drawn('world')}>
        <path d={SPUR} className="scene-spur" />
        {TRACK.map((curve, index) => (
          <path key={index} d={pathOf(curve)} className="scene-track" />
        ))}
        {TRACK.map((curve, index) => (
          <path key={index} data-part={`trail-${index}`} d={pathOf(curve)} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still.parts[`trail-${index}`].dash }} className="scene-trail" />
        ))}
        <g className="scene-lever" {...drawn('lever')}>
          <rect x={-2} width={4} height={15} rx={2} />
          <circle r={3.5} />
        </g>

        <g transform={here(NODE.keyword)}>
          <House lit={0}>
            <rect x={-32} y={-15} width={64} height={30} rx={15} />
          </House>
          <circle r={12} className="scene-socket" />
          {TEETH.map((x, index) => (
            <rect key={x} {...drawn(`tooth-${index}`)} x={-1.5} y={Math.abs(x) > 25 ? -4 : -6} width={3} height={Math.abs(x) > 25 ? 8 : 12} rx={1.5} className="scene-socket" />
          ))}
          <Check name="keyword" />
        </g>

        <g {...drawn('guard')}>
          <House lit={1}>
            <path d="M0 -24C7 -19 13 -17 19 -16V2C19 13 10 20 0 25C-10 20 -19 13 -19 2V-16C-13 -17 -7 -19 0 -24Z" />
          </House>
          <circle r={12} className="scene-socket" />
          <Check name="guard" />
        </g>
        <rect {...drawn('gate')} x={-GATE_HALF} y={-3.5} width={GATE_HALF * 2} height={7} rx={3.5} className="scene-gate" />

        <g transform={here(NODE.intent)}>
          <House lit={2}>
            <rect x={-17} y={-17} width={34} height={34} rx={8} transform="rotate(45)" />
          </House>
          <circle r={12} className="scene-socket" />
        </g>
        <g {...drawn('tag')}>
          <rect y={-8} width={tag} height={16} rx={8} className="scene-tag" />
          <text x={tag / 2} y={2.6} textAnchor="middle" className="scene-tag-word">
            {intent}
          </text>
        </g>

        <g transform={here(NODE.api)} className="scene-house">
          <rect x={-15} y={-15} width={30} height={30} rx={8} />
          <path d="M0 -6a4 4 0 0 1 1.800 7.600V7h-3.600V1.600A4 4 0 0 1 0 -6z" className="scene-socket" />
        </g>

        <g transform={here(NODE.rag)}>
          <House lit={4}>
            <rect x={-20} y={-17} width={40} height={34} rx={9} />
          </House>
          <circle r={12} className="scene-socket" />
          <g transform={`translate(${DOCS.from} 0)`}>
            {DOCS.slots.map((slot, index) => (
              <g key={slot} {...drawn(`doc-${index}`)}>
                <rect x={-6.5} y={-9} width={13} height={18} rx={3} className="scene-doc" />
                {index === PICKED ? <rect {...drawn('doc-lit')} x={-6.5} y={-9} width={13} height={18} rx={3} className="scene-doc-lit" /> : null}
                <path d="M-3.500 -4h7M-3.500 0h7M-3.500 4h4" className="scene-doc-lines" />
              </g>
            ))}
          </g>
        </g>

        <g transform={here(NODE.output)}>
          <House lit={5}>
            <circle r={20} />
          </House>
          <circle r={12} className="scene-socket" />
          <Check name="output" />
        </g>

        <g {...drawn('tray')}>
          <House lit={6}>
            <path d="M-17 -12V1a17 17 0 0 0 34 0V-12" className="scene-cup" />
          </House>
        </g>

        <g {...drawn('ball')}>
          <circle r={10} data-accent className="scene-ball" {...drawn('ball-body')} />
          <g {...drawn('ball-eyes')}>
            <rect x={-5} y={-3.200} width={2.800} height={6.400} rx={1.400} className="scene-eye" />
            <rect x={2.200} y={-3.200} width={2.800} height={6.400} rx={1.400} className="scene-eye" />
          </g>
        </g>
        <rect {...drawn('scan')} x={-2} y={-17} width={4} height={34} rx={2} className="scene-scan" />
      </g>
    </svg>
  )
}

/**
 * The academic assistant as a short story that plays over and over: a question
 * is typed and turns into a ball, which rolls through the six layers while the
 * camera follows it, and the view draws back over the whole machine as the
 * answer is written; the next question is stopped at the second layer.
 * assistant-pose.ts is the story, assistant-layout.ts turns a moment of it
 * into what is written on each part, lib/scene/engine.ts runs it. As rendered
 * here, and without JavaScript, the first question has been answered.
 */
export function AssistantScene() {
  const t = useTranslations('work.figures.pipeline')
  const copy = ASSISTANT_COPY[useLocale() as Locale]
  const layers = t.raw('steps') as string[]
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const { frame, lean, dispose } = drawAssistant(el)
    const stop = playScene(el, { frame, lean, still: STILL }, el.closest<HTMLElement>('.work-card'))
    return () => {
      stop()
      dispose()
    }
  }, [])

  return (
    <div ref={root} data-scene="assistant" className="scene">
      <div className="scene-stage" {...set('stage')}>
        <Machine intent={copy.intent} />
        <Question text={copy.answered} round="answered" />
        <Question text={copy.stopped} round="stopped" />
        <p aria-hidden="true" className="scene-captions">
          {layers.map((name, index) => (
            <span key={name} className="scene-caption" {...set(`caption-${index}`)}>
              <span className="scene-count">
                {index + 1}/{layers.length}
              </span>
              <span className="relative">
                {name}
                {index === API ? <span className="scene-strike" {...set('strike')} /> : null}
              </span>
            </span>
          ))}
        </p>
        <ol aria-label={t('label')} className="scene-legend">
          {layers.map((name, index) => (
            <li key={name} {...set(`row-${index}`, { top: PLACE.rows[index] })}>
              <span aria-hidden="true" className="scene-count">
                {index + 1}
              </span>
              {name}
            </li>
          ))}
        </ol>
        <span aria-hidden="true" className="scene-reply" {...set('reply', { top: PLACE.outcome })}>
          {[0, 1, 2].map((line) => (
            <span key={line} className="scene-line" {...set(`line-${line}`)} />
          ))}
        </span>
        <span aria-hidden="true" className="scene-stamp" {...set('stamp', { top: PLACE.outcome })}>
          {copy.blocked}
        </span>
      </div>
    </div>
  )
}
