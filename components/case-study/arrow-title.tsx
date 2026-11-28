import { Arrow } from '@/components/landing/work-entry'

const UNDERLINE = 'underline decoration-line underline-offset-[0.25em] group-hover:decoration-fg'

/**
 * The title of a link that leads into a case study, ending in the stepping
 * arrow. The arrow is bound to the title's last word, so the two wrap
 * together and the arrow is never left alone on a line.
 */
export function ArrowTitle({ title, lang }: { title: string; lang?: string }) {
  const words = title.trim().split(/\s+/)
  const last = words.at(-1) ?? ''
  const lead = words.slice(0, -1).join(' ')

  return (
    <span lang={lang} className="text-heading">
      {lead ? (
        <>
          <span className={UNDERLINE}>{lead}</span>{' '}
        </>
      ) : null}
      <span className="whitespace-nowrap">
        <span className={UNDERLINE}>{last}</span>
        <Arrow className="ml-2 inline-block" />
      </span>
    </span>
  )
}
