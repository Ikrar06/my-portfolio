export type Heading = { id: string; text: string }

/** A URL fragment for a heading: lower case, ASCII letters and digits, hyphens between words. */
export function slugify(text: string): string {
  const slug = text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'section'
}

/** The words of a heading, without emphasis marks, code ticks, link targets or a closing run of hashes. */
function plainText(heading: string): string {
  return heading
    .replace(/\s+#+\s*$/, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const FENCE = /^\s*(```|~~~)/
const FRONTMATTER = /^---\n[\s\S]*?\n---\n?/

/**
 * The level-2 headings of an MDX source, in order, each with the id the page
 * gives it. Headings inside code fences are text, not sections. A repeated
 * heading gets `-2`, `-3` so every id is unique.
 */
export function extractHeadings(source: string): Heading[] {
  const seen = new Map<string, number>()
  let fence: string | null = null

  return source
    .replace(FRONTMATTER, '')
    .split('\n')
    .flatMap((line) => {
      const marker = line.match(FENCE)?.[1] ?? null
      if (marker && (fence === null || fence === marker)) {
        fence = fence === null ? marker : null
        return []
      }
      const match = fence === null ? line.match(/^##\s+(.+)$/) : null
      if (!match) return []

      const text = plainText(match[1])
      const base = slugify(text)
      const count = (seen.get(base) ?? 0) + 1
      seen.set(base, count)
      return [{ id: count === 1 ? base : `${base}-${count}`, text }]
    })
}
