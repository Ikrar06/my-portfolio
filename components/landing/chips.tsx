import { Fragment } from 'react'

/**
 * What kind of work a project is, a word or two to a chip. They are words, not
 * controls: an outline in the colour of their own text, and nothing happens
 * under the pointer. Each starts with a capital on screen; the words
 * themselves are left as they are written.
 */
export function Chips({ items, className = '' }: { items: readonly string[]; className?: string }) {
  return (
    <span className={`flex flex-wrap gap-2 text-muted ${className}`}>
      {items.map((item) => (
        // The space keeps two chips two words for a screen reader.
        <Fragment key={item}>
          <span data-chip className="inline-block rounded-chip border border-current px-3 py-1 font-mono text-data first-letter:uppercase">
            {item}
          </span>{' '}
        </Fragment>
      ))}
    </span>
  )
}
