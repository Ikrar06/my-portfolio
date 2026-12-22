import { sceneTiming } from '@/lib/motion/tokens'
import { clamp } from '@/lib/scene/shape'

/**
 * What a scene writes on one of its parts at a moment. Only these: a
 * transform, an opacity, how much of a line is drawn, and for a counter its
 * text; and, for a shape that turns into another, its outline and its colour. A scene's own file turns a moment into a record of these by name; the
 * component renders one such record and `drawParts` writes the rest.
 */
export type Part = { transform?: string; opacity?: number; dash?: number; text?: string; d?: string; fill?: string }
export type Parts = Record<string, Part>

/** A number as it is written: two decimals, and never "-0". */
export const n = (value: number) => String(Math.round(value * 100) / 100 + 0)
/**
 * Transforms as CSS writes them, for the parts of a drawing as for what is set
 * in type over it. In a drawing a pixel is one of its own units. They are
 * written as styles and never as attributes: a `transform` attribute makes the
 * browser lay the whole drawing out again on every frame, a style does not.
 */
export const move = (x: number, y: number) => `translate(${n(x)}px, ${n(y)}px)`
export const size = (x: number, y = x) => `scale(${n(x)}, ${n(y)})`
export const turn = (degrees: number) => `rotate(${n(degrees)}deg)`
export const px = move
/** A move measured in the part's own size, for what is set in the page's layout and not in a drawing's units. */
export const shift = (x: number, y: number) => `translate(${n(x)}%, ${n(y)}%)`
/** A move measured in em, for parts that grow and shrink with their type. */
export const ems = (x: number, y: number) => `translate(${n(x)}em, ${n(y)}em)`
/** A thing that plops is simply there as soon as it has any size. */
export const popped = (grown: number) => clamp(grown * 4)
/** Opacities as they are written: three decimals are more than the eye has. */
export function rounded(parts: Parts): Parts {
  for (const part of Object.values(parts)) if (part.opacity !== undefined) part.opacity = Math.round(clamp(part.opacity) * 1000) / 1000
  return parts
}

/** What a rendered part is given for a moment: `drawn` for the parts of a drawing, `set` for what is set in type and has a place of its own. */
export function attributesOf(parts: Parts) {
  const set = (name: string, style: React.CSSProperties = {}) => ({ 'data-part': name, style: { ...style, transform: parts[name]?.transform, opacity: parts[name]?.opacity } })
  return { set, drawn: (name: string) => set(name) }
}

/**
 * Puts moments of a scene on the page: every element with `data-part` gets
 * what `partsAt` says for its name, and only when that differs from what it
 * already has, so a quiet stretch of the story costs nothing.
 */
export function drawParts(root: HTMLElement, partsAt: (t: number) => Parts, still: number) {
  const els = new Map<string, HTMLElement | SVGElement>()
  for (const el of root.querySelectorAll<HTMLElement | SVGElement>('[data-part]')) els.set(el.dataset.part!, el)
  const written = new Map<string, string>()

  function frame(t: number) {
    const parts = partsAt(t)
    for (const name in parts) {
      const { transform, opacity, dash, text, d, fill } = parts[name]
      const now = `${transform}|${opacity}|${dash}|${text}|${d}|${fill}`
      if (written.get(name) === now) continue
      written.set(name, now)
      const el = els.get(name)
      if (!el) continue
      if (transform !== undefined) el.style.transform = transform
      if (opacity !== undefined) el.style.opacity = String(opacity)
      if (dash !== undefined) el.style.strokeDashoffset = String(dash)
      if (text !== undefined) el.textContent = text
      if (d !== undefined) el.setAttribute('d', d)
      if (fill !== undefined) el.style.fill = fill
    }
  }

  const layers = [...root.querySelectorAll<HTMLElement | SVGElement>('[data-depth]')].map((el) => ({ el, depth: Number(el.dataset.depth) }))

  /**
   * A slight lean towards the pointer, as if the scene stood on a hinge behind
   * the card. A layer with a `data-depth` slides by that many of its units as
   * well, so what is near and what is far come apart. It is written as
   * `translate`, which the browser adds to the `transform` the story writes.
   */
  function lean(x: number, y: number) {
    const { degrees } = sceneTiming.tilt
    root.style.transform = x || y ? `perspective(60rem) rotateX(${(-y * degrees).toFixed(3)}deg) rotateY(${(x * degrees).toFixed(3)}deg)` : ''
    for (const { el, depth } of layers) el.style.translate = x || y ? `${n(x * depth)}px ${n(y * depth)}px` : ''
  }

  /** Back to the moment the page was sent with. */
  function dispose() {
    lean(0, 0)
    frame(still)
  }

  return { frame, lean, dispose }
}
