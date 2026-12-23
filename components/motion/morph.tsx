import { ViewTransition } from 'react'

/** The two parts of a project that are on its card and at the head of its study. */
type MorphPart = 'card' | 'scene'

/**
 * Marks what is the same thing on two pages: a project's card and the card at
 * the head of its study, and the scene on each. Going from one page to the
 * other, the first turns into the second instead of being replaced
 * (styles/shell.css, "From a card to its page"). `slug` pairs the two. Where
 * the browser cannot do it, or one of the two is out of sight, the page simply
 * changes and leaves nothing behind. A name is given up only when what carries it goes, so another name
 * is another element: the peek beside the list goes through many of them.
 */
export function Morph({ part, slug, children }: { part: MorphPart; slug: string; children: React.ReactNode }) {
  const name = `${part}-${slug}`
  return (
    <ViewTransition key={name} name={name} share={`morph-${part}`} default="none">
      {children}
    </ViewTransition>
  )
}
