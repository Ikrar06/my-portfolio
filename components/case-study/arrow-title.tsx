import { SlideArrow } from '@/components/sheet/arrow'

/**
 * The title of a link that leads into a case study, ending in the arrow that
 * slides ahead. The arrow is bound to the title's last word, so the two wrap
 * together and the arrow is never left alone on a line.
 */
export function ArrowTitle({ title, lang, className = 'text-h3' }: { title: string; lang?: string; className?: string }) {
  const words = title.trim().split(/\s+/)
  const last = words.at(-1) ?? ''
  const lead = words.slice(0, -1).join(' ')

  return (
    <span lang={lang} className={`${className} text-balance`}>
      {lead ? `${lead} ` : null}
      <span className="whitespace-nowrap">
        {last}
        <SlideArrow className="ml-3 inline-block" />
      </span>
    </span>
  )
}
