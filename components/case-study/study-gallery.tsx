import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { GalleryStrip } from '@/components/case-study/gallery-strip'
import type { Gallery } from '@/lib/content/galleries'
import { groundClass } from '@/lib/content/images'
import type { StudySection } from '@/lib/content/study'
import type { ProjectMeta } from '@/lib/projects'

/** One named set of images, each at its own proportions. */
/**
 * One named set of images as a single row that scrolls sideways. Every image
 * has the same height and its own proportions, so desktop and phone screens
 * sit together without one dwarfing the other, and the page stays short
 * however many there are. Touch, a trackpad, the arrow keys or its two buttons
 * move it (components/case-study/gallery-strip.tsx).
 */
function GallerySection({ gallery, section }: { gallery: Gallery; section: StudySection }) {
  const t = useTranslations('study')
  const pageLocale = useLocale()
  // The images of an engineering study are screens of the thing built, not designs.
  const kind = gallery.kind === 'final' && section === 'project' ? 'screens' : gallery.kind
  const name = gallery.title ?? t(`galleries.${kind}`)
  const total = gallery.images.length

  return (
    <section data-gallery={gallery.key} className="mt-16">
      <div className="flex items-baseline justify-between gap-6 border-b border-line pb-4">
        <h2 lang={gallery.title ? undefined : pageLocale} className="text-heading">
          {name}
        </h2>
        <p aria-hidden="true" className="font-mono text-data text-muted">
          {total}
        </p>
      </div>
      {gallery.description ? <p className="mt-4 max-w-[54ch] text-muted text-pretty">{gallery.description}</p> : null}
      <GalleryStrip label={name} previousLabel={t('strip.previous')} nextLabel={t('strip.next')}>
        {/* On a phone every image sits in one frame: square when the set has upright screens, wide when it has none. */}
        <ul data-frame={gallery.images.some((image) => image.height > image.width) ? 'square' : 'wide'} className="flex w-max gap-4">
          {gallery.images.map((image, index) => (
            <li key={image.src} className="gallery-item">
              <Image
                data-resolve
                src={image.src}
                // A caption on the page already says what the image is; without one the image is named by its place in the set.
                alt={image.caption ? '' : t('imageAlt', { gallery: name, n: index + 1, total })}
                width={image.width}
                height={image.height}
                loading="lazy"
                sizes="(min-width: 64rem) 46rem, 90vw"
                className={`border border-line ${groundClass(image)}`}
              />
              {image.caption ? <p className="mt-3 text-small text-muted text-pretty">{image.caption}</p> : null}
            </li>
          ))}
        </ul>
      </GalleryStrip>
    </section>
  )
}

function PlainList({ title, items }: { title: string; items: readonly string[] }) {
  const pageLocale = useLocale()
  if (items.length === 0) return null

  return (
    <section className="mt-16 max-w-[54ch]">
      <h2 lang={pageLocale} className="border-b border-line pb-4 text-heading">
        {title}
      </h2>
      <ul>
        {items.map((item, index) => (
          <li key={`${item}-${index}`} data-reveal className="border-b border-line py-3 text-small text-fg">
            {item}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** What follows the text of a case study: its galleries, its numbers, a quotation, its credits. */
export function StudyExtras({ meta, galleries, section }: { meta: ProjectMeta; galleries: readonly Gallery[]; section: StudySection }) {
  const t = useTranslations('study')
  const pageLocale = useLocale()
  const { testimonial } = meta

  return (
    <>
      {galleries.map((gallery) => (
        <GallerySection key={gallery.key} gallery={gallery} section={section} />
      ))}
      <PlainList title={t('metrics')} items={meta.metrics} />
      {testimonial?.quote ? (
        <section className="mt-16">
          <h2 lang={pageLocale} className="border-b border-line pb-4 text-heading">
            {t('testimonial')}
          </h2>
          <figure className="mt-6 max-w-[54ch]">
            <blockquote className="text-lead text-fg text-pretty">{testimonial.quote}</blockquote>
            <figcaption className="mt-4 font-mono text-data text-muted">
              {[testimonial.author, testimonial.role, testimonial.company].filter(Boolean).join(', ')}
            </figcaption>
          </figure>
        </section>
      ) : null}
      <PlainList title={t('credits')} items={meta.credits} />
    </>
  )
}
