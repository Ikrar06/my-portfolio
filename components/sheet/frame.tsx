type FrameProps = {
  children: React.ReactNode
  className?: string
}

/** Each tick is centred on its corner of the border. */
const CORNERS = [
  { key: 'top-left', top: 0, left: 0 },
  { key: 'top-right', top: 0, right: 0 },
  { key: 'bottom-left', bottom: 0, left: 0 },
  { key: 'bottom-right', bottom: 0, right: 0 },
] as const

/**
 * The bordered field of a drawing sheet: a hairline border with a registration
 * tick at each corner. The ticks are decoration and hidden from assistive
 * technology.
 */
export function Frame({ children, className }: FrameProps) {
  return (
    <div className={['relative border border-line', className].filter(Boolean).join(' ')}>
      {CORNERS.map(({ key, ...position }) => (
        <span
          key={key}
          aria-hidden="true"
          className="pointer-events-none absolute size-2 border border-subtle bg-bg"
          style={{
            ...position,
            translate: `${'right' in position ? '50%' : '-50%'} ${'bottom' in position ? '50%' : '-50%'}`,
          }}
        />
      ))}
      {children}
    </div>
  )
}
