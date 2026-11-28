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

/** The part of a Markdown syntax tree this module reads. */
type Node = {
  type: string
  depth?: number
  value?: string
  alt?: string | null
  children?: Node[]
  data?: { hProperties?: Record<string, unknown> }
}

/** The words a reader sees in a node: text and code as written, an image by its description. */
function textOf(node: Node): string {
  if (node.type === 'text' || node.type === 'inlineCode') return node.value ?? ''
  if (node.type === 'image') return node.alt ?? ''
  return (node.children ?? []).map(textOf).join('')
}

/** Headings of depth 1 and 2 are the sections of a case study: the page itself holds the only top-level heading. */
const isSection = (node: Node) => node.type === 'heading' && (node.depth === 1 || node.depth === 2)

const sectionsIn = (node: Node): Node[] => [...(isSection(node) ? [node] : []), ...(node.children ?? []).flatMap(sectionsIn)]

/**
 * A remark plugin that finds the sections of a document, gives each heading
 * its id, and reports them to `collect`. The table of contents and the ids
 * come from one reading of one syntax tree, so they cannot disagree about
 * what a heading is or what it says. A repeated heading gets `-2`, `-3`.
 *
 * It writes the id onto the heading node, which is how a remark plugin hands
 * attributes to the HTML it becomes; nothing else in the tree is changed.
 */
export function sectionIds(collect: (headings: Heading[]) => void) {
  return () => (tree: Node) => {
    const seen = new Map<string, number>()
    const headings = sectionsIn(tree).map((node) => {
      const text = textOf(node).replace(/\s+/g, ' ').trim()
      const base = slugify(text)
      const count = (seen.get(base) ?? 0) + 1
      seen.set(base, count)
      const id = count === 1 ? base : `${base}-${count}`
      node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } }
      return { id, text }
    })
    collect(headings)
  }
}
