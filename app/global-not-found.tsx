import type { Metadata } from 'next'
import Link from 'next/link'
import { fontVariables } from '@/app/fonts'
import en from '@/messages/en.json'
import id from '@/messages/id.json'
import '../styles/globals.css'

export const metadata: Metadata = {
  title: `${en.notFound.title} — Ikrar Gempur Tirani`,
}

/**
 * Applies a stored or preferred light theme before first paint. The page is
 * dark without it, which is also what a visitor without JavaScript gets.
 */
const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');if(t==='light'||((!t||t==='system')&&matchMedia('(prefers-color-scheme: light)').matches))document.documentElement.classList.add('light')}catch(e){}`

/**
 * The 404 page for every address the site does not have. It is one static
 * document served at the routing level, so it is readable without JavaScript.
 * It cannot know the visitor's language, so it speaks both.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <main className="mx-auto max-w-3xl px-6 py-24">
          <h1 className="text-3xl font-semibold tracking-tight">{en.notFound.title}</h1>
          <p className="mt-4 text-muted">{en.notFound.body}</p>
          <Link href="/" className="mt-6 inline-block py-3 underline underline-offset-4">
            {en.notFound.home}
          </Link>
          <div lang="id" className="mt-12 border-t border-line pt-12">
            <p className="text-xl font-semibold tracking-tight">{id.notFound.title}</p>
            <p className="mt-4 text-muted">{id.notFound.body}</p>
            <Link href="/id" className="mt-6 inline-block py-3 underline underline-offset-4">
              {id.notFound.home}
            </Link>
          </div>
        </main>
      </body>
    </html>
  )
}
