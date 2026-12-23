import type { CSSProperties } from 'react'
import type { Locale } from '@/i18n/routing'
import { proseCopy } from '@/components/case-study/prose/copy'
import type { StopPlace, Track, TrackStop } from './layout'
import type { FlowStep } from './parse-flow'
import { StepWords } from './step-words'
import { Elbow, LastStation, Station, WireIn, WireOut } from './track-parts'

/**
 * A flow from the text of a study, drawn as a track with a stop for every
 * step. Underneath it is an ordered list in reading order; a branch is a list
 * of its own inside the step it leaves, and says where it comes from.
 *
 * Every word is there from the start. When the flow comes into view
 * (lib/motion/arrive.ts marks it seen) the ball rides the track once from the
 * first stop to the last and lays the ink as it goes (styles/flow.css). With
 * less motion or without a script the ride is over: the track is inked and the
 * ball stands at the last stop.
 */

/** What the stylesheet has to know of a place, as words in one attribute. */
const marks = ({ leaves, enters, roomy }: StopPlace) =>
  Object.entries({ leaves, enters, roomy })
    .filter(([, holds]) => holds)
    .map(([mark]) => mark)
    .join(' ') || undefined

type SidingProps = { from: FlowStep; steps: readonly FlowStep[]; locale: Locale }

function Siding({ from, steps, locale }: SidingProps) {
  return (
    <div className="flow-siding">
      <Elbow />
      <span className="sr-only">{proseCopy(locale).branchFrom(from.items.join(', '))}</span>
      <ol>
        {steps.map((step, index) => (
          <li key={index}>
            <StepWords step={step} />
          </li>
        ))}
      </ol>
    </div>
  )
}

type StopProps = { stop: TrackStop; index: number; last: boolean; locale: Locale }

function Stop({ stop, index, last, locale }: StopProps) {
  const { step, wide, mid, siding } = stop
  const style = { '--at': index, '--wide-line': wide.line, '--mid-line': mid.line } as CSSProperties
  return (
    <li
      className="flow-stop"
      data-first={index === 0 ? '' : undefined}
      data-last={last ? '' : undefined}
      data-wide={marks(wide)}
      data-mid={marks(mid)}
      style={style}
    >
      {wide.enters || mid.enters ? <WireIn /> : null}
      {last ? null : <WireOut />}
      {last ? <LastStation /> : <Station together={step.items.length} />}
      <StepWords step={step} />
      {siding.length > 0 ? <Siding from={step} steps={siding} locale={locale} /> : null}
    </li>
  )
}

export function FlowDiagram({ track, locale }: { track: Track; locale: Locale }) {
  const style = { '--wide': track.wide, '--mid': track.mid } as CSSProperties
  return (
    <div className="flow" data-reveal="flow" style={style}>
      <ol className="flow-track">
        {track.stops.map((stop, index) => (
          <Stop key={index} stop={stop} index={index} last={index === track.stops.length - 1} locale={locale} />
        ))}
      </ol>
    </div>
  )
}
