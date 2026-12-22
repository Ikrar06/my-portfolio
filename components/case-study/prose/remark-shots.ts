import type { GalleryImage } from '@/lib/content/galleries'
import { resolveImage } from '@/lib/content/images'

/**
 * A paragraph of a study that holds nothing but images, `![](/images/a.png)`,
 * is a figure of its own: this step of the compiler hands it to `ProseShots`,
 * which the page supplies (prose-shots.tsx). The words under an image are the
 * ones the study's frontmatter has for it (`captions`), so an image says the
 * same wherever it stands. An image whose file is not there is left out.
 */

export const PROSE_SHOTS = 'ProseShots'

export type Placed = ReadonlyMap<string, GalleryImage>
type Node = { readonly type: string; readonly url?: string; readonly value?: string; readonly children?: readonly Node[]; readonly [key: string]: unknown }

const isBlank = (node: Node) => node.type === 'text' && !node.value?.trim()

/** The addresses of a paragraph of images, or null for any other node. */
function sourcesIn(node: Node): string[] | null {
  if (node.type !== 'paragraph') return null
  const inside = (node.children ?? []).filter((child) => !isBlank(child))
  return inside.length > 0 && inside.every((child) => child.type === 'image') ? inside.map((child) => child.url ?? '') : null
}

const figureOf = (sources: readonly string[]): Node => ({
  type: 'mdxJsxFlowElement',
  name: PROSE_SHOTS,
  attributes: [{ type: 'mdxJsxAttribute', name: 'sources', value: sources.join(' ') }],
  children: [],
})

/** The remark plugin for one study, and the images it placed, in the order of the text. */
export function proseShots(captions: Readonly<Record<string, string>> = {}, publicDir?: string) {
  const placed = new Map<string, GalleryImage>()

  const place = async (src: string): Promise<string[]> => {
    const image = await resolveImage(src, publicDir)
    if (!image) return []
    placed.set(src, captions[src] ? { ...image, caption: captions[src] } : image)
    return [src]
  }

  const plugin = () => async (tree: Node): Promise<Node> => {
    const children: Node[] = []
    // One after another, so what was placed keeps the order of the text.
    for (const node of tree.children ?? []) {
      const sources = sourcesIn(node)
      if (!sources) {
        children.push(node)
        continue
      }
      const found: string[] = []
      for (const src of sources) found.push(...(await place(src)))
      if (found.length > 0) children.push(figureOf(found))
    }
    return { ...tree, children }
  }

  return { plugin, placed: placed as Placed }
}
