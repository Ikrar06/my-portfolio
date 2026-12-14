/**
 * The studies write their tables as HTML inside a `div`. MDX hands such tags
 * through as they are, never to the components of the page, so this step of
 * the compiler renames each `div` that holds nothing but one `table` to
 * `ProseTable`, which the page supplies (prose-table.tsx). The table itself,
 * its words and its order are left exactly as written.
 */

export const PROSE_TABLE = 'ProseTable'

type Node = {
  readonly type: string
  readonly name?: string | null
  readonly attributes?: readonly unknown[]
  readonly children?: readonly Node[]
}

const isElement = (node: Node, name: string) => node.type === 'mdxJsxFlowElement' && node.name === name

/** A `div` with no attributes whose only element is a `table`; text between tags does not count. */
function holdsOnlyATable(node: Node): boolean {
  if (!isElement(node, 'div') || (node.attributes?.length ?? 0) > 0) return false
  const elements = (node.children ?? []).filter((child) => child.type !== 'text' || (child as { value?: string }).value?.trim())
  return elements.length === 1 && isElement(elements[0], 'table')
}

/** The tree again, with every such `div` renamed. */
export function renameTables<T extends Node>(node: T): T {
  const children = node.children?.map(renameTables)
  const renamed = holdsOnlyATable(node) ? { name: PROSE_TABLE } : {}
  return { ...node, ...renamed, ...(children ? { children } : {}) }
}

/** The remark plugin. */
export function remarkProseTables() {
  return (tree: Node) => renameTables(tree)
}
