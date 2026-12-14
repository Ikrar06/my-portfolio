import { WORDMARK } from '@/lib/brand/sel-geometry'
import { WORDMARK_LETTERS } from '@/lib/brand/wordmark-paths'

const { S, R, width, height, tittle } = WORDMARK
const LETTER = 'var(--fg)'
const TITTLE = 'var(--mark-tittle, var(--signal))'

/** The five letters, for an SVG whose units are those of sel-geometry.ts. */
export function WordmarkShapes() {
  return WORDMARK_LETTERS.map((letter) => (
    <g key={letter.id} data-letter={letter.id}>
      {letter.parts.map((part) => {
        if (part.kind === 'stroke') return <path key={part.d} d={part.d} stroke={LETTER} strokeWidth={S} fill="none" />
        if (part.kind === 'ring') return <circle key="ring" cx={part.cx} cy={part.cy} r={R} stroke={LETTER} strokeWidth={S} fill="none" />
        return <polygon key="fill" points={part.points} fill={LETTER} />
      })}
      {letter.tittle ? <rect x={0} y={0} width={tittle.w} height={tittle.h} rx={tittle.rx} fill={TITTLE} /> : null}
    </g>
  ))
}

type WordmarkProps = {
  /** Height in CSS pixels, from the baseline to the top of the k. */
  size: number
  /** A name for assistive technology. Without one it is decoration. */
  label?: string
}

/** The name "ikrar", in the colours of the ground it stands on. */
export function Wordmark({ size, label }: WordmarkProps) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={(size * width) / height}
      height={size}
      className="shrink-0"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <WordmarkShapes />
    </svg>
  )
}
