type MarkerProps = { kind: 'problem' | 'done' }

/** Each sign as one round-ended line on a 16-unit square, like the arrows. */
const SIGN: Record<MarkerProps['kind'], string> = {
  problem: 'M8 4v5M8 12v.01',
  done: 'M4 8.4 7 11.2 12 5',
}

/**
 * A small rounded square that marks a message as a problem or as done. It is
 * decoration: the words beside it carry the meaning, so it is hidden from
 * assistive technology.
 */
export function Marker({ kind }: MarkerProps) {
  return (
    <svg
      aria-hidden="true"
      data-marker={kind}
      viewBox="0 0 16 16"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`mt-[0.2em] size-4 shrink-0 rounded-[calc(var(--radius-button)/3)] ${kind === 'done' ? 'bg-accent stroke-on-accent' : 'bg-fg stroke-bg'}`}
    >
      <path d={SIGN[kind]} />
    </svg>
  )
}
