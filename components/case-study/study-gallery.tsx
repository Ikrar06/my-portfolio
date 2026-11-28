import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import type { Gallery } from '@/lib/content/galleries'
import { groundClass } from '@/lib/content/images'
import type { ProjectMeta } from '@/lib/projects'

/** One named set of images, each at its own proportions. */
function GallerySection({ gallery }: { gallery: Gallery }) {
  const t = useTranslations('study')
  const pageLocale = useLocale()
  const name = gallery.title ?? t(`galleries.${gallery.kind}`)

  return (
    <section data-gallery={gallery.key} className="mt-16">
      <h2 lang={gallery.title ? undefined : pageLocale} className="border-b border-line pb-4 text-heading">
        {name}
      </h2>
      {gallery.description ? <p className="mt-4 max-w-[54ch] text-muted text-pretty">{gallery.description}</p> : null}
      <ul className="mt-6 gap-4 sm:columns-2 lg:columns-3">
        {gallery.images.map((image, index) => (
          <li key={image.src} className="mb-4 break-inside-avoid">
            <Image
                  data-resolve
              src={image.src}
              alt={t('imageAlt', { gallery: name, n: index + 1, total: gallery.images.length })}
              width={image.width}
              height={image.height}
              loading="lazy"
              sizes="(min-width: 64rem) 25rem, (min-width: 40rem) 50vw, 100vw"
              className={`h-auto w-full border border-line ${groundClass(image)}`}
            />
            {image.caption ? <p className="mt-2 font-mono text-data text-muted">{image.caption}</p> : null}
          </li>
        ))}
      </ul>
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
          <li key={`${item}-${index}`} data-reveal className="border-b border-line py-3 text-[0.9375rem] text-fg">
            {item}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** What follows the text of a case study: its galleries, its numbers, a quotation, its credits. */
export function StudyExtras({ meta, galleries }: { meta: ProjectMeta; galleries: readonly Gallery[] }) {
  const t = useTranslations('study')
  const pageLocale = useLocale()
  const { testimonial } = meta

  return (
    <>
      {galleries.map((gallery) => (
        <GallerySection key={gallery.key} gallery={gallery} />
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
