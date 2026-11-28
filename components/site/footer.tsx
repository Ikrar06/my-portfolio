import { CONTACT, NAME } from '@/data/profile'

const WORDS = NAME.toUpperCase().split(' ')

const LINK = 'inline-flex min-h-11 items-center underline decoration-line underline-offset-[0.3em] hover:decoration-fg'

/** The page's close: the name at full width in the pixel face, then the ways to reach him. */
export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[80rem] px-6 pt-16 md:px-10 md:pt-24">
        <div className="wordmark-field">
          <p data-wordmark aria-hidden="true" className="wordmark font-pixel text-fg">
            {WORDS.map((word) => (
              <span key={word}>{word}</span>
            ))}
          </p>
        </div>
        <div className="mt-10 flex flex-col gap-x-8 gap-y-1 border-t border-line py-4 text-[0.9375rem] text-muted sm:flex-row sm:items-center">
          <p className="mr-auto py-2.5">
            © {new Date().getFullYear()} {NAME}
          </p>
          <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className={LINK}>
            GitHub
          </a>
          <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className={LINK}>
            LinkedIn
          </a>
          <a href={`mailto:${CONTACT.email}`} className={LINK}>
            {CONTACT.email}
          </a>
        </div>
      </div>
    </footer>
  )
}
