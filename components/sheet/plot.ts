import type { CSSProperties } from 'react'

/**
 * Props for a part of the sheet that arrives on a given beat when the page
 * opens, as if the sheet were being plotted (styles/globals.css, "The sheet
 * plots itself"). Beat 0 is not used: what must be read first is never held back.
 */
export function plot(beat: number): { 'data-plot': number; style: CSSProperties } {
  return { 'data-plot': beat, style: { '--plot': String(beat) } as CSSProperties }
}
