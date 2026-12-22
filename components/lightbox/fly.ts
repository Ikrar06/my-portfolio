export type Box = { x: number; y: number; width: number; height: number }

/** Where a picture of this proportion (width by height) stands in its box when it is shown whole and in the middle. */
export function pictureIn(box: Box, ratio: number): Box {
  const width = Math.min(box.width, box.height * ratio)
  const height = width / ratio
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height }
}

/** The transform, from its top left corner, that lays `large` exactly over `small`. */
export const laidOver = (small: Box, large: Box): string => `translate(${small.x - large.x}px, ${small.y - large.y}px) scale(${small.width / large.width})`
