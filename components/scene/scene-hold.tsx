'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { holdScenes } from '@/lib/scene/engine'

/**
 * Stops the scene it stands beside, and lets it go on again: whoever wants to
 * read next to it, or look at one moment of it, can (WCAG 2.2.2). It holds
 * what is in the nearest box marked `data-holds` and nothing else; the switch
 * in the footer stops every scene at once. It is there only where it does
 * something: without a script, and with less motion, nothing plays
 * (styles/scene.css).
 */
export function SceneHold({ name }: { name: string }) {
  const t = useTranslations('scene')
  const [held, setHeld] = useState(false)

  return (
    <button
      type="button"
      className="scene-hold press"
      aria-label={`${t(held ? 'play' : 'pause')}: ${name}`}
      onClick={(event) => {
        const box = event.currentTarget.closest('[data-holds]')
        if (!box) return
        holdScenes(box, !held)
        setHeld(!held)
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        {held ? <path d="M5.5 4.2v7.6a.6.6 0 0 0 .92.5l5.9-3.8a.6.6 0 0 0 0-1l-5.9-3.8a.6.6 0 0 0-.92.5Z" /> : <path d="M4.5 4.6a.9.9 0 0 1 .9-.9h.7a.9.9 0 0 1 .9.9v6.8a.9.9 0 0 1-.9.9h-.7a.9.9 0 0 1-.9-.9ZM9 4.6a.9.9 0 0 1 .9-.9h.7a.9.9 0 0 1 .9.9v6.8a.9.9 0 0 1-.9.9h-.7a.9.9 0 0 1-.9-.9Z" />}
      </svg>
    </button>
  )
}
