'use client'

import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { setCalm, useCalm, useDeviceCalm } from '@/lib/motion/calm'

/**
 * The switch for less motion, in the footer of every page. On, every scene
 * stands at its still frame, the word in the headline stays the first one and
 * what arrives on scroll is simply there (lib/motion/calm.ts). A device that
 * asks for less motion itself has it on, and it cannot be turned off here:
 * the reason is said beside it.
 */
export function MotionSwitch() {
  const t = useTranslations('footer')
  const reason = useId()
  const calm = useCalm()
  const device = useDeviceCalm()

  return (
    <>
      <button
        type="button"
        className="motion-switch"
        aria-pressed={calm}
        aria-disabled={device || undefined}
        aria-describedby={device ? reason : undefined}
        onClick={() => {
          if (!device) setCalm(!calm)
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="motion-switch-box">
          <path d="M4 8.4 7 11.2 12 5" />
        </svg>
        {t('reduceMotion')}
      </button>
      {device ? (
        <span id={reason} className="text-small text-muted">
          {t('reduceMotionDevice')}
        </span>
      ) : null}
    </>
  )
}
