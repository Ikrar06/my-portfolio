/**
 * The letters of "ikrar", taken as they are from public/brand/wordmark-ink.svg
 * (sel-geometry.ts has the measures but not the paths). Most are strokes of
 * one width; the dot of the i and the diagonals of the k are filled shapes.
 */
type Part =
  | { kind: 'stroke'; d: string }
  | { kind: 'ring'; cx: number; cy: number }
  | { kind: 'fill'; points: string }

export const WORDMARK_LETTERS: ReadonlyArray<{ id: string; tittle?: true; parts: readonly Part[] }> = [
  { id: 'i', tittle: true, parts: [{ kind: 'stroke', d: 'M14 56V168' }] },
  {
    id: 'k',
    parts: [
      { kind: 'stroke', d: 'M63 0V168' },
      { kind: 'fill', points: '115.00,56 151.24,56 105.24,112 151.24,168 115.00,168 69.00,112' },
    ],
  },
  { id: 'r', parts: [{ kind: 'stroke', d: 'M179.235 168V112A42 42 0 0 1 221.235 70H228.235' }] },
  { id: 'a', parts: [{ kind: 'ring', cx: 298.235, cy: 112 }, { kind: 'stroke', d: 'M340.235 56V168' }] },
  { id: 'r-end', parts: [{ kind: 'stroke', d: 'M389.235 168V112A42 42 0 0 1 431.235 70H438.235' }] },
]
