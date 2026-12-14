import type { CSSProperties } from 'react'
import type { Locale } from '@/i18n/routing'
import { proseCopy } from '@/components/case-study/prose/copy'
import { layoutFlow, type StepLayout } from './layout'
import type { Flow, FlowStep } from './parse-flow'
import { JoinWire, NextWire, RailWire } from './wires'

/**
 * A flow from the text of a study, drawn as a diagram: each step a rounded
 * node, the lines between them drawn with an arrow head. Underneath it is an
 * ordered list of the steps in reading order, so a screen reader reads the
 * flow as the text wrote it; a step reached by a branch says where it branches
 * from. The lines are drawing only.
 *
 * It arrives once when it comes into view (lib/motion/arrive.ts marks it
 * seen): the nodes and lines are drawn in order and a marker runs the main way
 * once (styles/flow.css). With less motion or without a script it is simply
 * there, complete.
 */

type FlowDiagramProps = { flow: Flow; locale: Locale }

const words = (step: FlowStep) => step.items.join(', ')

function StepWords({ step }: { step: FlowStep }) {
  if (step.items.length === 1) return <span className="flow-node">{step.items[0]}</span>
  return (
    <ul className="flow-node flow-node-group">
      {step.items.map((item) => (
        <li key={item} className="flow-chip">
          {item}
        </li>
      ))}
    </ul>
  )
}

type StepProps = { step: FlowStep; place: StepLayout; branchFrom: string | null }

function Step({ step, place, branchFrom }: StepProps) {
  const style = {
    '--row': place.row,
    '--column': place.column,
    '--span': place.span,
    '--slot': place.slot,
  } as CSSProperties
  return (
    <li className="flow-step" data-lone={place.lone ? '' : undefined} data-branch={branchFrom === null ? undefined : ''} style={style}>
      {place.join && place.joinSlot !== null ? (
        <JoinWire slot={place.joinSlot} run={place.joinRun} reach={place.join.reach} branch={place.join.branch} />
      ) : null}
      {branchFrom === null ? null : <span className="sr-only">{branchFrom}</span>}
      <StepWords step={step} />
      {place.next ? <NextWire slot={place.next.slot} run={place.next.run} /> : null}
    </li>
  )
}

export function FlowDiagram({ flow, locale }: FlowDiagramProps) {
  const layout = layoutFlow(flow)
  const copy = proseCopy(locale)
  const sourceOf = new Map(flow.joins.filter((join) => join.branch).map((join) => [join.to, join.from]))
  const style = { '--columns': layout.columns, '--slots': layout.slots } as CSSProperties
  return (
    <div className="flow" data-reveal="flow" data-branched={layout.rails.length > 0 ? '' : undefined} style={style}>
      <ol className="flow-list">
        {flow.steps.map((step, index) => {
          const source = sourceOf.get(index)
          const branchFrom = source === undefined ? null : copy.branchFrom(words(flow.steps[source]))
          return <Step key={index} step={step} place={layout.steps[index]} branchFrom={branchFrom} />
        })}
        {layout.rails.map((rail) => (
          <RailWire key={`${rail.from}-${rail.to}`} {...rail} />
        ))}
      </ol>
    </div>
  )
}
