/**
 * A flow written as text in a fenced block of a case study, read into steps.
 *
 * The studies write a flow with arrows: the steps of one line follow each
 * other, joined by `→`; a line that holds only `↓` joins the line above to the
 * line below. An arrow inside brackets belongs to the words of its step
 * ("employee ID → section"), and ` · ` sets things that happen together side
 * by side as the items of one step, so the dot itself is never shown.
 *
 * Anything that does not read this way is not a flow, and the parser says so
 * with null: the block is then shown as the code it is.
 */

export type FlowStep = {
  /** What the step says; more than one item when the line set several side by side. */
  readonly items: readonly string[]
}

/** The arrow from one line to the next: from a step of the line above to the first step of the line below. */
export type FlowJoin = {
  readonly from: number
  readonly to: number
  /** True when the arrow leaves a step that is not the last of its line: the way forks there. */
  readonly branch: boolean
}

export type Flow = {
  readonly steps: readonly FlowStep[]
  /** The steps of each line, by their place in `steps`. */
  readonly rows: readonly (readonly number[])[]
  readonly joins: readonly FlowJoin[]
}

const NEXT = '→'
const DOWN = '↓'
const TOGETHER = '·'
/** A step that is a name in capitals, such as the state of an order. */
const IDENTIFIER = /^[A-Z][A-Z0-9_]*$/
export const isIdentifier = (text: string): boolean => IDENTIFIER.test(text)

type Part = { readonly text: string; readonly start: number; readonly end: number }

/** Cuts a line at a mark that stands outside brackets, keeping where each part starts and ends. */
function splitOutside(line: string, mark: string): Part[] {
  const parts: Part[] = []
  let depth = 0
  let from = 0
  for (let at = 0; at <= line.length; at += 1) {
    const char = line[at]
    if (char === '(' || char === '[') depth += 1
    else if ((char === ')' || char === ']') && depth > 0) depth -= 1
    if (at === line.length || (char === mark && depth === 0)) {
      const raw = line.slice(from, at)
      const lead = raw.length - raw.trimStart().length
      parts.push({ text: raw.trim(), start: from + lead, end: from + lead + raw.trim().length })
      from = at + 1
    }
  }
  return parts
}

type Line = { readonly parts: readonly Part[]; readonly steps: readonly FlowStep[] }

/** The steps of one line, or null when one of them is empty. */
function readLine(line: string): Line | null {
  const parts = splitOutside(line, NEXT)
  const steps = parts.map((part) => ({ items: splitOutside(part.text, TOGETHER).map((item) => item.text) }))
  const empty = steps.some((step) => step.items.some((item) => item === ''))
  return empty ? null : { parts, steps }
}

/**
 * The step of the line above that an arrow leaves from. In a line of states
 * named in capitals the writer puts the arrow under the state it leaves, so its
 * column says which; in a line of written steps it stands at the left edge and
 * means "then", so the arrow leaves the last step.
 */
function anchorOf(line: Line, column: number): number {
  const last = line.parts.length - 1
  const states = line.steps.every((step) => step.items.length === 1 && isIdentifier(step.items[0]))
  if (!states) return last
  const under = line.parts.findIndex((part) => column >= part.start && column < part.end)
  return under === -1 ? last : under
}

/** The lines of a block without the blank ones at its ends; null when a blank line stands inside it. */
function linesOf(text: string): string[] | null {
  const lines = text.replace(/\s+$/, '').split('\n').map((line) => line.replace(/\s+$/, ''))
  while (lines.length > 0 && lines[0] === '') lines.shift()
  return lines.length === 0 || lines.includes('') ? null : lines
}

/** Reads a fenced block as a flow, or returns null when it is not one. */
export function parseFlow(text: string): Flow | null {
  const lines = linesOf(text)
  if (!lines || lines.length % 2 === 0) return null

  const steps: FlowStep[] = []
  const rows: number[][] = []
  const joins: FlowJoin[] = []
  let previous: Line | null = null

  for (let index = 0; index < lines.length; index += 2) {
    const line = readLine(lines[index])
    if (!line || line.steps.some((step) => step.items.some((item) => item === DOWN))) return null
    const first = steps.length
    if (previous) {
      const down = lines[index - 1]
      if (down.trim() !== DOWN) return null
      const anchor = anchorOf(previous, down.indexOf(DOWN))
      const row = rows[rows.length - 1]
      joins.push({ from: row[anchor], to: first, branch: anchor !== previous.parts.length - 1 })
    }
    steps.push(...line.steps)
    rows.push(line.steps.map((_, offset) => first + offset))
    previous = line
  }

  const joined = joins.length > 0 || rows.some((row) => row.length > 1)
  return joined ? { steps, rows, joins } : null
}
