/**
 * The parts a flow is drawn with. They are drawing only (aria-hidden): what
 * the steps are and in which order is carried by the list they sit in. All of
 * it is placed and moved by styles/flow.css.
 */

/** The accent ball with its two eyes, as in the scenes. */
function Ball({ parked = false }: { parked?: boolean }) {
  return (
    <span className="flow-ball" data-parked={parked ? '' : undefined}>
      <span className="flow-eyes" />
    </span>
  )
}

/** A length of track: the pale line that is always there, the ink laid over it, and the ball that lays it. */
function Wire({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`flow-wire ${className}`}>
      <span className="flow-ink" />
      <span className="flow-ride">
        <Ball />
      </span>
    </span>
  )
}

/** The track from a stop to the next one, or out of the panel at the end of a line. */
export const WireOut = () => <Wire className="flow-out" />

/** The track from the edge of the panel to the first stop of a line. */
export const WireIn = () => <Wire className="flow-in" />

/** A stop on the track. One where several things happen together has a dot for each. */
export function Station({ together }: { together: number }) {
  return (
    <span aria-hidden="true" className="flow-station" data-together={together > 1 ? '' : undefined}>
      {together > 1 ? Array.from({ length: together }, (_, index) => <span key={index} className="flow-dot" />) : null}
    </span>
  )
}

/** The last stop, where the ball stands once it has come. */
export function LastStation() {
  return (
    <span aria-hidden="true" className="flow-station">
      <Ball parked />
    </span>
  )
}

/** The bend from the track to a siding. */
export const Elbow = () => <span aria-hidden="true" className="flow-elbow" />
