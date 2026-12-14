/**
 * A line of a study's "In numbers" list that opens with a figure, split into
 * the figure and what it counts, so the figure can be set large. The words
 * are the study's own and nothing is changed: the two parts, joined by the
 * space between them, are the line again.
 *
 * A figure is a number with its separators, optionally a range ("12-44"),
 * a unit written against it ("%", "+", "x", "M+", "K") and a ratio ("24/7").
 * A number that is part of a word ("14-stage", "3D") is not a figure.
 */
const FIGURE = /^(\d[\d.,]*(?:[-–]\d[\d.,]*)?(?:%|[xX×]|[MKk]?\+?)(?:\/\d+)?)\s+(\S.*)$/

export type Counted = { figure: string; counts: string }

export function countedOf(line: string): Counted | null {
  const found = FIGURE.exec(line.trim())
  if (!found) return null
  const [, figure, counts] = found
  // A sentence that only happens to start with a year or a version is left whole.
  return /[.,]$/.test(figure) ? null : { figure, counts }
}
