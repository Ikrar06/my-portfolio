type SectionProps = {
  id: string
  title: string
  children: React.ReactNode
}

/** A landing-page section: a ruled top edge, a heading, and its content. */
export function Section({ id, title, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mx-auto max-w-[80rem] scroll-mt-6 px-6 pt-20 md:px-10 md:pt-28">
      <h2 id={`${id}-title`} className="pb-8 text-title">
        <span data-reveal="print" className="block">
          {title}
        </span>
      </h2>
      {children}
    </section>
  )
}
