import type { CSSProperties } from 'react'
import Image from 'next/image'
import manifest from '@/lib/design/dither-manifest.json'

type Bitmap = { width: number; height: number; ink: string; lit: string }
type Rendered = {
  coarse: Bitmap
  fine: Bitmap
  /** Absent when the source chose not to publish its photograph. */
  photo?: { src: string; width: number; height: number }
}

type DitherFigureProps = {
  /** Key in the dither manifest, as written by `npm run dither`. */
  name: string
  /** What the image shows. Read once, from the resting dither. */
  alt: string
  /** Figure number, for example "FIG. 00". */
  number?: string
  caption?: string
  /**
   * Whether the dither resolves to the photograph on hover or focus. Has no
   * effect on an image that was rendered without a photograph.
   */
  resolve?: boolean
  /**
   * Arrive as a coarse dither that settles into the fine one. For an image in
   * the first viewport; it also loads eagerly.
   */
  enter?: boolean
  className?: string
}

const POLARITIES = ['ink', 'lit'] as const
const RENDERED = manifest as Record<string, Rendered>

/**
 * A photograph or screenshot drawn as a 1-bit dither.
 *
 * Each image exists in two polarities: `ink` draws the dark areas and shows on
 * the light theme, `lit` draws the bright areas and shows on the dark theme.
 * The box is sized in whole multiples of the bitmap (`--dither-unit` is the
 * size of one fine pixel), so no dither pixel is ever drawn at a fraction.
 * At rest it shows the fine dither. The entrance, the resolve and the theme
 * switching are plain CSS in `styles/globals.css`.
 */
export function DitherFigure({
  name,
  alt,
  number,
  caption,
  resolve = true,
  enter = false,
  className,
}: DitherFigureProps) {
  const image = RENDERED[name]
  if (!image) throw new Error(`Unknown dither "${name}". Add it to scripts/dither.mts and run npm run dither.`)

  const box = { '--dither-w': String(image.fine.width), '--dither-h': String(image.fine.height) } as CSSProperties
  const loading = enter ? 'eager' : 'lazy'
  const photo = resolve ? image.photo : undefined

  return (
    <figure className={['dither-figure', className].filter(Boolean).join(' ')} data-resolve={photo ? '' : undefined}>
      <div className="dither-stack" data-dither-stack data-enter={enter ? '' : undefined} style={box}>
        {POLARITIES.map((polarity) => (
          <Image
            key={`fine-${polarity}`}
            src={image.fine[polarity]}
            alt={alt}
            width={image.fine.width}
            height={image.fine.height}
            data-layer="fine"
            data-polarity={polarity}
            loading={loading}
            unoptimized
          />
        ))}
        {enter
          ? POLARITIES.map((polarity) => (
              <Image
                key={`coarse-${polarity}`}
                src={image.coarse[polarity]}
                alt=""
                aria-hidden="true"
                width={image.coarse.width}
                height={image.coarse.height}
                data-layer="coarse"
                data-polarity={polarity}
                loading="eager"
                unoptimized
              />
            ))
          : null}
        {photo ? (
          <Image
            src={photo.src}
            alt=""
            aria-hidden="true"
            width={photo.width}
            height={photo.height}
            data-layer="photo"
            loading="lazy"
            unoptimized
          />
        ) : null}
      </div>
      {number || caption ? (
        <figcaption className="mt-3 flex items-baseline gap-3">
          {number ? <span className="font-pixel text-figure text-fg">{number}</span> : null}
          {caption ? <span className="font-mono text-data text-muted">{caption}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  )
}
