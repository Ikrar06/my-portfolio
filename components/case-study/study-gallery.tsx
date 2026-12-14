import { countedOf } from '@/lib/content/figure'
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
    <section data-gallery={gallery.key} className="mt-16 md:mt-24">
      <div className="flex items-baseline justify-between gap-6">
        <h2 lang={gallery.title ? undefined : pageLocale} className="text-h3">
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
                src={image.src}
                // A caption on the page already says what the image is; without one the image is named by its place in the set.
                alt={image.caption ? '' : t('imageAlt', { gallery: name, n: index + 1, total })}
                width={image.width}
                height={image.height}
                loading="lazy"
                sizes="(min-width: 64rem) 46rem, 90vw"
                className={`study-picture ${groundClass(image)}`}
              />
              {image.caption ? <p className="mt-3 text-small text-muted text-pretty">{image.caption}</p> : null}
            </li>
          ))}
        </ul>
      </GalleryStrip>
    </section>
  )
}

/**
 * The study in figures: one tile for each line, across the whole column. A
 * line that opens with a figure has it set large over what it counts; the
 * rest are tiles of words. The lines are the study's own, in its order.
 */
function Numbers({ title, items }: { title: string; items: readonly string[] }) {
  const pageLocale = useLocale()
  if (items.length === 0) return null

  return (
    <section data-numbers className="mt-16 md:mt-24">
      <h2 lang={pageLocale} id="study-numbers" className="text-h3">
        {title}
      </h2>
      <ul aria-labelledby="study-numbers" className="study-numbers">
        {items.map((item, index) => {
          const counted = countedOf(item)
          return (
            <li key={`${item}-${index}`} data-reveal className="study-number">
              {counted ? (
                <>
                  <span data-figure className="study-number-figure">
                    {counted.figure}
                  </span>{' '}
                  <span className="text-small text-muted text-pretty">{counted.counts}</span>
                </>
              ) : (
                <span className="text-pretty">{item}</span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/**
 * Who and what the study leans on. The title stands to the left on a wide
 * screen and the names run in two columns beside it, so the section spans the
 * column like the tiles above it instead of hugging its left half.
 */
function Credits({ title, items }: { title: string; items: readonly string[] }) {
  const pageLocale = useLocale()
  if (items.length === 0) return null

  return (
    <section data-credits className="study-aside mt-16 md:mt-24">
      <h2 lang={pageLocale} id="study-credits" className="text-h3">
        {title}
      </h2>
      <ul aria-labelledby="study-credits" className="study-credits">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} data-reveal className="study-credit text-small text-pretty">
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
      <Numbers title={t('metrics')} items={meta.metrics} />
      {testimonial?.quote ? (
        <section data-testimonial className="study-aside mt-16 md:mt-24">
          <h2 lang={pageLocale} className="text-h3">
            {t('testimonial')}
          </h2>
          <figure className="study-quote">
            <blockquote className="text-h3 text-fg text-pretty">{testimonial.quote}</blockquote>
            <figcaption className="mt-5 font-mono text-data text-muted">
              {[testimonial.author, testimonial.role, testimonial.company].filter(Boolean).join(', ')}
            </figcaption>
          </figure>
        </section>
      ) : null}
      <Credits title={t('credits')} items={meta.credits} />
    </>
  )
}
