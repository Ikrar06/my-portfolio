type ActionProps = {
  href: string
  variant: 'primary' | 'secondary'
  children: React.ReactNode
  /** Offer the destination as a file to save. */
  download?: boolean
  /** The destination is another site: open it in a new tab. */
  external?: boolean
}

const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 border px-5 font-mono text-label uppercase transition-colors duration-100'

const VARIANT: Record<ActionProps['variant'], string> = {
  primary: 'border-accent bg-accent text-on-accent hover:border-fg hover:bg-fg hover:text-bg',
  secondary: 'border-fg bg-transparent text-fg hover:bg-fg hover:text-bg',
}

/** The same look for a control that is not a link, such as a form's submit button. */
export const actionClass = (variant: ActionProps['variant']) => `${BASE} ${VARIANT[variant]}`

/** A link that reads as a control: the page's primary and secondary actions. */
export function Action({ href, variant, children, download = false, external = false }: ActionProps) {
  return (
    <a
      href={href}
      data-variant={variant}
      className={actionClass(variant)}
      download={download || undefined}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      {children}
    </a>
  )
}
