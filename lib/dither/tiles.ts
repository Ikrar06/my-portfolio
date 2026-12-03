import { inkedCells } from '@/lib/design/bayer'

/** How many tiles of rising density the stylesheet carries as --dither-1 to --dither-8. */
export const DITHER_TILES = 8

/**
 * The stylesheet's dither tiles, as CSS values: each a 4x4 tile in which the
 * cells of the Bayer matrix below a rising threshold are opaque. Pictures and
 * the footer wordmark resolve through them in held steps (styles/globals.css).
 */
export function ditherTiles(): string[] {
  return Array.from({ length: DITHER_TILES }, (_, index) => {
    const cells = inkedCells(((index + 1) * 16) / DITHER_TILES)
      .map(({ column, row }) => `<rect x="${column}" y="${row}" width="1" height="1"/>`)
      .join('')
    const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4" shape-rendering="crispEdges">${cells}</svg>`
    return `url("data:image/svg+xml,${encodeURIComponent(tile)}")`
  })
}
