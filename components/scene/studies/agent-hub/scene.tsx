'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef } from 'react'
import { ALT, QUEUE, RESUME, STAGES, WAITING, WORKING_TREE, WORKTREE } from '@/components/scene/studies/agent-hub/copy'
import { ARM, BACK_TRACK, DROP, FILE, FILES, FORK_TRACK, GATE, LANE, LANE_PATH, LOCK, MAIN, POST, QUEUE_AT, ROWS, RUN_R, STATION, STATIONS, VIEW } from '@/components/scene/studies/agent-hub/layout'
import { partsAt, RIGHT_ALIGNED, STILL } from '@/components/scene/studies/agent-hub/story'
import type { Locale } from '@/i18n/routing'
import { pathOf } from '@/lib/scene/curve'
import { attributesOf, drawParts } from '@/lib/scene/draw'
import { playScene } from '@/lib/scene/engine'

const still = partsAt(STILL)
const { drawn, set } = attributesOf(still)
const percent = (value: number, of: number) => `${(value / of) * 100}%`
const left = (x: number) => percent(x, VIEW.w)
const top = (y: number) => percent(y, VIEW.h)

/** A line of the map that is drawn in at the start, and the run's trail over it. */
function Line({ d, name, className }: { d: string; name: string; className: string }) {
  return <path data-part={name} d={d} pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: still[name].dash }} className={className} />
}

/** A run: the accent ball with its two eyes. */
function Run({ name }: { name: string }) {
  return (
    <>
      <g {...drawn(`${name}-body`)}>
        <circle r={RUN_R} data-accent className="scene-ball" />
      </g>
      <g {...drawn(`${name}-eyes`)}>
        <rect x={-5.5} y={-3.7} width={3.2} height={7.4} rx={1.6} className="scene-eye" />
        <rect x={2.3} y={-3.7} width={3.2} height={7.4} rx={1.6} className="scene-eye" />
      </g>
    </>
  )
}

function Drawing() {
  const main = `M${MAIN.from} ${MAIN.y}H${MAIN.to}`
  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="scene-world">
      <Line d={main} name="track-main" className="scene-track" />
      <Line d={pathOf(FORK_TRACK)} name="track-fork" className="scene-track" />
      <Line d={LANE_PATH} name="track-lane" className="scene-track" />
      <Line d={pathOf(BACK_TRACK)} name="track-back" className="scene-track" />
      <Line d={pathOf(FORK_TRACK)} name="trail-fork" className="scene-trail" />
      <Line d={LANE_PATH} name="trail-lane" className="scene-trail" />
      <Line d={pathOf(BACK_TRACK)} name="trail-back" className="scene-trail" />

      {FILES.map(({ x, h }, index) => (
        <g key={x} transform={`translate(${x} ${MAIN.y - FILE.gap - 5})`}>
          <g {...drawn(`file-${index}`)} className="ah-file">
            <rect x={-FILE.w / 2} y={-h} width={FILE.w} height={h} rx={5} className="scene-house-lit" />
            <path d={`M-6 ${-h + 9}h12M-6 ${-h + 16}h7`} className="ah-file-lines" />
          </g>
        </g>
      ))}

      {STATIONS.map((_, index) => (
        <g key={index} {...drawn(`station-${index}`)}>
          <circle r={STATION.r} className="scene-house" />
          <circle r={STATION.socket} className="scene-socket" />
          <g {...drawn(`lit-${index}`)}>
            <circle r={STATION.r} className="scene-house-lit" />
            <circle r={STATION.socket} className="scene-socket" />
          </g>
        </g>
      ))}
      <g {...drawn('gate')} className="scene-gate">
        <rect x={-POST.w / 2} y={0} width={POST.w} height={POST.h} rx={POST.w / 2} />
        <g {...drawn('gate-arm')}>
          <rect x={-ARM.long} y={-ARM.w / 2} width={ARM.long} height={ARM.w} rx={ARM.w / 2} />
        </g>
        <circle r={7} />
        <circle r={2.5} className="scene-socket" />
      </g>

      <g {...drawn('ring')} className="scene-house-lit">
        <circle r={RUN_R} />
        <circle r={STATION.socket + 1} className="scene-socket" />
      </g>

      <g transform={`translate(${LOCK.x} ${LOCK.y})`}>
        <g {...drawn('lock')} className="ah-lock">
          <g {...drawn('lock-shackle')}>
            <path d="M-6 -4v-5a6 6 0 0 1 12 0v5" className="ah-shackle" />
          </g>
          <rect x={-10} y={-5} width={20} height={16} rx={5} className="scene-house-lit" />
          <circle cy={3} r={2.5} className="scene-socket" />
        </g>
      </g>

      <g {...drawn('queued')}>
        <Run name="queued" />
      </g>
      <g {...drawn('ball')}>
        <Run name="ball" />
      </g>
    </svg>
  )
}

/**
 * agent-hub as a short story that plays over and over: `agent run` is typed,
 * the run leaves your working tree for a Git worktree of its own, goes
 * through the eight fixed stages, waits at a gate until a person presses
 * resume, and ends in a pull request; only then does the lock let the run
 * waiting in the queue through. story.ts is the story, lib/scene/engine.ts
 * runs it. As rendered here, and without JavaScript, the run is done.
 */
export function Scene({ name }: { name: string }) {
  const locale = useLocale() as Locale
  const stages = STAGES[locale]
  const root = useRef<HTMLDivElement>(null)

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
    <div ref={root} role="img" aria-label={ALT[locale]} data-name={name} data-scene="agent-hub" className="scene scene-study">
      <div aria-hidden="true" className="scene-stage scene-stage-whole" {...set('stage')}>
        <Drawing />
        <span className="ah-prompt" {...set('prompt', { left: left(MAIN.from), bottom: percent(VIEW.h - DROP.y + 20, VIEW.h) })}>
          <span data-part="prompt-text">{still['prompt-text'].text}</span>
          <span className="scene-caret" {...set('caret')} />
        </span>
        <span className="scene-name ah-name-above" {...set('name-working', { right: percent(VIEW.w - MAIN.to, VIEW.w), bottom: percent(VIEW.h - MAIN.y + 18, VIEW.h) })}>
          {WORKING_TREE}
        </span>
        <span className="scene-name ah-name-above" {...set('name-worktree', { left: left(STATIONS[4].x - STATION.r), bottom: percent(VIEW.h - LANE.y + 30, VIEW.h) })}>
          {WORKTREE}
        </span>
        <span className="scene-name ah-name-above" {...set('name-queue', { left: left(QUEUE_AT.x - 16), bottom: percent(VIEW.h - QUEUE_AT.y + 18, VIEW.h) })}>
          {QUEUE[locale]}
        </span>
        {stages.map((stage, index) => (
          <span key={stage} className="ah-caption" {...set(`caption-${index}`, { left: left(STATIONS[index].x + (index >= RIGHT_ALIGNED ? STATION.r : 0)), top: top(ROWS.caption) })}>
            <span className="ah-count">
              {index + 1}/{stages.length}
            </span>
            {stage}
          </span>
        ))}
        <span className="ah-caption ah-waiting" data-accent {...set('waiting', { left: left(GATE.x), top: top(ROWS.caption) })}>
          {WAITING[locale]}
        </span>
        <span className="ah-resume" {...set('resume', { left: left(GATE.x), top: top(ROWS.resume) })}>
          {RESUME}
        </span>
      </div>
    </div>
  )
}
