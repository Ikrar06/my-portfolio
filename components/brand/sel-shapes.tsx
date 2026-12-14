import { leftBracketPath, rightBracketPath, SEL } from '@/lib/brand/sel-geometry'

const { eye, star, stroke, axisX, axisY } = SEL

/** Set by the ground the mark stands on (styles/brand.css); on any other page it is drawn in signal and ink. */
export const BRACKET = 'var(--mark-bracket, var(--signal))'
export const EYE = 'var(--mark-eye, var(--fg))'

export function Bracket({ side }: { side: 'left' | 'right' }) {
  return (
    <path
      d={side === 'left' ? leftBracketPath : rightBracketPath}
      stroke={BRACKET}
      strokeWidth={stroke}
      strokeLinejoin="round"
      fill="none"
    />
  )
}

export function Brackets() {
  return (
    <>
      <Bracket side="left" />
      <Bracket side="right" />
    </>
  )
}

export function Eyes() {
  return [eye.cxLeft, eye.cxRight].map((cx) => (
    <rect key={cx} x={cx - eye.w / 2} y={eye.cy - eye.h / 2} width={eye.w} height={eye.h} rx={eye.rx} fill={EYE} />
  ))
}

/** Three lines through one point, a third of half a turn apart: the sign of a cell that is running. */
export function Star() {
  return Array.from({ length: star.arms }, (_, arm) => (
    <path
      key={arm}
      d={`M${axisX} ${axisY - star.length / 2}V${axisY + star.length / 2}`}
      stroke="var(--mark-content, var(--fg))"
      strokeWidth={star.stroke}
      strokeLinecap="round"
      transform={`rotate(${(arm * 180) / star.arms} ${axisX} ${axisY})`}
    />
  ))
}

/** A tick on the mark's axis, drawn with the star's stroke: the sign of a cell that ran. */
export function Tick() {
  const reach = star.length / 2
  return (
    <path
      d={`M${axisX - reach} ${axisY + 2}l${reach * 0.7} ${reach * 0.7}L${axisX + reach} ${axisY - reach * 0.75}`}
      stroke="var(--mark-content, var(--fg))"
      strokeWidth={star.stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  )
}
