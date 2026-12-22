import type { Locale } from '@/i18n/routing'
import { Shot } from '@/components/lightbox/shot'
import { proseCopy } from './copy'
import type { Placed } from './remark-shots'

/** Wider than this it is a screen with small print, which needs the room; a photograph does not. */
const SCREEN = 1.5

/** Upright images share a row, or stand beside their words when there is one. A photograph is as wide as the text, and a screen takes the room the text leaves. */
const SIZES = { beside: '14rem', row: '(min-width: 40rem) 12rem, 45vw', photo: '(min-width: 64rem) 40rem, 92vw', wide: '(min-width: 64rem) 56rem, 92vw' } as const

/** Images at the place in the text that speaks of them, each with its own words, and all of them opening large. */
export function ProseShots({ sources, placed, locale }: { sources: string; placed: Placed; locale: Locale }) {
  const copy = proseCopy(locale)
  const images = sources.split(' ').flatMap((src) => placed.get(src) ?? [])
  const narrowest = Math.min(...images.map((image) => image.width / image.height))
  const shape = narrowest >= SCREEN ? 'wide' : narrowest >= 1 ? 'photo' : images.length === 1 ? 'beside' : 'row'

  return (
    <div data-shots={copy.shotsLabel} data-shape={shape} data-reveal className="prose-shots">
      {images.map((image) => {
        const name = image.caption ?? copy.shotsLabel
        return (
          <figure key={image.src}>
            <Shot image={image} name={name} openLabel={copy.openShot(name)} caption={image.caption} sizes={SIZES[shape]} />
            {image.caption ? <figcaption className="text-small text-muted text-pretty">{image.caption}</figcaption> : null}
          </figure>
        )
      })}
    </div>
  )
}
