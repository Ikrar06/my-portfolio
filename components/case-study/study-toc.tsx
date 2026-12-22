'use client'

import { useEffect, useRef, useState } from 'react'

type StudyTocProps = {
  label: string
  /** The page's language, which the label is in. */
  labelLang: string
  /** The language of the study, which the headings are in. */
  lang: string
  headings: ReadonlyArray<{ id: string; text: string }>
}

/** A heading is being read under once it passed this far down the window: a little below where a link in the list lands. */
const READING_LINE = 0.25

/** The place of the heading that is being read under, from where each one stands in the window, or -1 before the first. */
export const readingAt = (tops: readonly number[], line: number): number => tops.findLastIndex((top) => top <= line)

/** Follows the headings of the study, and says which one the reader is under. */
function useReading(headings: StudyTocProps['headings']): number {
  const [reading, setReading] = useState(-1)

  useEffect(() => {
    const all = headings.map(({ id }) => document.getElementById(id)).filter((el) => el !== null)
    if (all.length !== headings.length || typeof IntersectionObserver !== 'function') return
    // Told only when a heading crosses the line, not on every scrolled frame. Upwards the margin has no end, so a heading that a jump went past is reported as well.
    const observer = new IntersectionObserver(
      () => setReading(readingAt(all.map((el) => el.getBoundingClientRect().top), window.innerHeight * READING_LINE)),
      { rootMargin: `1000000px 0px -${(1 - READING_LINE) * 100}% 0px` },
    )
    for (const el of all) observer.observe(el)
    return () => observer.disconnect()
  }, [headings])

  return reading
}

/**
 * The table of contents beside the text. The part being read is marked with
 * the orange square the header marks its own entry with; there is one, and it
 * goes from entry to entry as the reader does (styles/study.css). On a narrow
 * screen the list stands above the text and out of sight while reading, so it
 * is only marked beside it.
 */
export function StudyToc({ label, labelLang, lang, headings }: StudyTocProps) {
  const reading = useReading(headings)
  const list = useRef<HTMLOListElement>(null)
  const mark = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const square = mark.current
    const entry = list.current?.children[reading] as HTMLElement | undefined
    if (!square) return
    if (!entry) {
      square.removeAttribute('data-on')
      return
    }
    const place = () => {
      square.style.translate = `0 ${entry.offsetTop + entry.offsetHeight / 2}px`
    }
    place()
    // It appears at its first entry instead of sliding there from the top: place it, then let it be seen.
    void square.offsetWidth
    square.setAttribute('data-on', '')
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [reading])

  return (
    <nav aria-label={label} lang={labelLang} className="study-toc">
      <p aria-hidden="true" className="font-mono text-label uppercase text-subtle">
        {label}
      </p>
      <div className="relative mt-2">
        <span ref={mark} aria-hidden="true" className="toc-mark" />
        <ol ref={list} lang={lang}>
          {headings.map((heading, index) => (
            <li key={heading.id}>
              <a href={`#${heading.id}`} aria-current={index === reading ? 'location' : undefined}>
                {heading.text}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}
