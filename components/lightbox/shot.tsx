import Image from 'next/image'
import { groundClass, type ResolvedImage } from '@/lib/content/images'

type ShotProps = {
  image: ResolvedImage
  /** What the image is called by its place: "Screens, image 3 of 13". */
  name: string
  /** What the link does, with that name in it. */
  openLabel: string
  /** What the image shows, when the page says so in words. */
  caption?: string
  sizes: string
}

/**
 * An image that can be seen large. It is a link to the file itself, so it
 * works before and without JavaScript; the page's one lightbox
 * (components/lightbox/lightbox.tsx) takes over a plain press on it. The
 * images inside the nearest `data-shots` belong together.
 */
export function Shot({ image, name, openLabel, caption, sizes }: ShotProps) {
  const tone = groundClass(image)
  return (
    <a href={image.src} aria-label={openLabel} data-shot={name} data-caption={caption} data-tone={tone} className="shot">
      <Image
        src={image.src}
        // A caption on the page already says what the image is; without one the image is named by its place in the set.
        alt={caption ? '' : name}
        width={image.width}
        height={image.height}
        loading="lazy"
        sizes={sizes}
        className={`study-picture ${tone}`}
      />
    </a>
  )
}
