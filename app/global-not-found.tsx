import type { Metadata } from 'next'
import Link from 'next/link'
import { fontVariables } from '@/app/fonts'
import { Lockup } from '@/components/brand/lockup'
import { SlideArrow } from '@/components/sheet/arrow'
import { Lost, LostWords } from '@/components/site/lost'
import { ARRIVE_SCRIPT } from '@/lib/motion/arrive'
import { SITE_NAME } from '@/lib/seo'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import '../styles/globals.css'

export const metadata: Metadata = {
  title: `${en.notFound.title} — Ikrar Gempur Tirani`,
}

/**
 * Applies a stored or preferred dark theme before first paint. The page is
 * light without it, which is also what a visitor without JavaScript gets.
 */
const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');if(t==='dark'||((!t||t==='system')&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`

/**
 * The 404 page for every address the site does not have. It is one static
 * document served at the routing level, so it is readable without JavaScript.
 * It cannot know the visitor's language, so it speaks both. It has no header
 * of its own: the lockup at the top is the way home.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ARRIVE_SCRIPT }} />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <header data-ground="page">
          <div className="page-column flex h-[var(--header-height)] items-center">
            <Link href="/" className="inline-flex min-h-11 items-center">
              <Lockup size={24} label={SITE_NAME} />
            </Link>
          </div>
        </header>
        <main>
          <Lost>
            <p className="mb-6 font-mono text-data text-muted">404</p>
            <LostWords title={en.notFound.title} body={en.notFound.body}>
              <Link href="/" className="lost-action">
                {en.notFound.home}
                <SlideArrow />
              </Link>
            </LostWords>
            <div className="mt-12 md:mt-16">
              <LostWords as="p" lang="id" title={id.notFound.title} body={id.notFound.body}>
                <Link href="/id" className="lost-action">
                  {id.notFound.home}
                  <SlideArrow />
                </Link>
              </LostWords>
            </div>
          </Lost>
        </main>
      </body>
    </html>
  )
}
