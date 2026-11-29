import { Arrow } from '@/components/landing/work-entry'

type OutLinkProps = {
  href: string
  children: React.ReactNode
}

/**
 * A link out of the site set inside other text, where it has to say plainly
 * that it leads somewhere: the link colour, an underline, and the arrow turned
 * outward. It opens in a new tab.
 */
export function OutLink({ href, children }: OutLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex min-h-6 items-center gap-1.5 text-accent-ink underline decoration-current underline-offset-[0.3em] hover:text-fg"
    >
      {children}
      <Arrow className="-rotate-45" />
    </a>
  )
}
