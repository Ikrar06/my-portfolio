'use client'

import { useCallback, useEffect, useState } from 'react'
import { LightboxDialog, type LightboxLabels } from '@/components/lightbox/lightbox-dialog'
import { setOf } from '@/components/lightbox/shots'

type Opened = ReturnType<typeof setOf>

/** A press that asks for a new tab or a download is the browser's. */
const isPlain = (event: MouseEvent) => event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)

/**
 * The one lightbox of a page. It listens for a press on any image marked as a
 * shot (components/lightbox/shot.tsx) and opens the set it belongs to, so the
 * images themselves stay plain links rendered by the server.
 */
export function Lightbox({ labels }: { labels: LightboxLabels }) {
  const [opened, setOpened] = useState<Opened | null>(null)
  const close = useCallback(() => setOpened(null), [])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[data-shot]')
      if (!link || event.defaultPrevented || !isPlain(event) || typeof HTMLDialogElement !== 'function') return
      event.preventDefault()
      setOpened(setOf(link))
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return opened ? <LightboxDialog {...opened} labels={labels} onClosed={close} /> : null
}
