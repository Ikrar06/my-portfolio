import { Brackets, Eyes } from '@/components/brand/sel-shapes'
import { WordmarkShapes } from '@/components/brand/wordmark'
import { LOCKUP, SEL, WORDMARK } from '@/lib/brand/sel-geometry'

const { markScale, markSize, gapHorizontal, gapVertical } = LOCKUP

const LAYOUT = {
  /** The mark on the left, both standing on the baseline. */
  horizontal: {
    width: markSize.w + gapHorizontal + WORDMARK.width,
    height: WORDMARK.height,
    mark: [0, WORDMARK.height - markSize.h],
    word: [markSize.w + gapHorizontal, 0],
  },
  /** The mark above, both on one centre line. */
  vertical: {
    width: WORDMARK.width,
    height: markSize.h + gapVertical + WORDMARK.height,
    mark: [(WORDMARK.width - markSize.w) / 2, 0],
    word: [0, markSize.h + gapVertical],
  },
} as const

type LockupProps = {
  layout?: keyof typeof LAYOUT
  /** Height in CSS pixels. The horizontal lockup is not set below 20. */
  size: number
  /** A name for assistive technology. Without one it is decoration. */
  label?: string
  /** Eyes that do something (LivingEyes of components/brand/sel.tsx). Left out, they are drawn still. */
  eyes?: React.ReactNode
}

/** Sel and the wordmark together, Sel enlarged until its strokes are as thick as the letters. */
export function Lockup({ layout = 'horizontal', size, label, eyes }: LockupProps) {
  const { width, height, mark, word } = LAYOUT[layout]
  const units = (value: number) => value.toFixed(2)

  return (
    <svg
      viewBox={`0 0 ${units(width)} ${layout === 'horizontal' ? height : units(height)}`}
      width={(size * width) / height}
      height={size}
      className="shrink-0"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <g data-face transform={`translate(${units(mark[0])} ${units(mark[1])}) scale(${markScale.toFixed(5)}) translate(${-SEL.bbox.x} ${-SEL.bbox.y})`}>
        <Brackets />
        {eyes ?? <Eyes />}
      </g>
      <g transform={`translate(${units(word[0])} ${units(word[1])})`}>
        <WordmarkShapes />
      </g>
    </svg>
  )
}
