'use client'

import { useEffect, useRef } from 'react'

/**
 * A paragraph that arrives line by line. The words are in the page as sent;
 * this only numbers them by the line they fall on (`--line`), which the
 * stylesheet turns into a delay (styles/sections.css, "Bio"). Lines are
 * numbered again when the paragraph is set to another width.
 */
export function BioLines({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver !== 'function') return
    const number = () => {
      let line = -1
      let top = -Infinity
      for (const word of el.querySelectorAll<HTMLElement>('[data-word]')) {
        if (word.offsetTop > top + 2) {
          line += 1
          top = word.offsetTop
        }
        word.style.setProperty('--line', String(line))
      }
    }
    number()
    const watch = new ResizeObserver(number)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  return (
    <p ref={ref} data-reveal="lines" className={`bio ${className ?? ''}`}>
      {text.split(' ').map((word, index) => (
        // The space stays outside the word, so lines break where they always did.
        <span key={index}>
          <span data-word className="bio-word">
            {word}
          </span>{' '}
        </span>
      ))}
    </p>
  )
}
