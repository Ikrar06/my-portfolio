import { Fragment } from 'react'
import { isIdentifier, type FlowStep } from './parse-flow'

/**
 * What a step says. The words are the writer's, letter for letter; what is
 * added is only how they are set: what stands in brackets steps back, and a
 * state named in capitals is set as the code it is.
 */

/** Cuts a text into what stands in brackets and what does not, losing nothing. */
function asides(text: string): readonly { readonly words: string; readonly aside: boolean }[] {
  return text
    .split(/(\([^()]*\))/)
    .filter((words) => words !== '')
    .map((words) => ({ words, aside: words.startsWith('(') }))
}

function Words({ text }: { text: string }) {
  return asides(text).map(({ words, aside }, index) =>
    aside ? (
      <span key={index} className="flow-note">
        {words}
      </span>
    ) : (
      <Fragment key={index}>{words}</Fragment>
    ),
  )
}

export function StepWords({ step }: { step: FlowStep }) {
  if (step.items.length === 1) {
    const [text] = step.items
    return (
      <div className="flow-label" data-code={isIdentifier(text) ? '' : undefined}>
        <Words text={text} />
      </div>
    )
  }
  return (
    <ul className="flow-label flow-together">
      {step.items.map((item) => (
        <li key={item}>
          <Words text={item} />
        </li>
      ))}
    </ul>
  )
}
