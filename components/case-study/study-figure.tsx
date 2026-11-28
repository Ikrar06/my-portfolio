import Image from 'next/image'
import { ComplaintGraphFigure } from '@/components/figure/complaint-graph-figure'
import { PipelineFigure } from '@/components/figure/pipeline-figure'
import { SharedCoreFigure } from '@/components/figure/shared-core-figure'
import type { ResolvedImage } from '@/lib/content/images'

/** The drawn figure of each featured study, with the number it carries on the landing page. */
const FIGURES: Record<string, React.ReactNode> = {
  'pokja-ai-rag-assistant': <PipelineFigure number="FIG. 01" />,
  sulo: <SharedCoreFigure number="FIG. 02" />,
  'nyc-311-data-mining': <ComplaintGraphFigure number="FIG. 03" />,
}

type StudyFigureProps = {
  slug: string
  cover: ResolvedImage | null
  coverAlt: string
}

/**
 * What a case study shows before its text: its drawn figure if it has one,
 * else its cover image if the file exists, else nothing. No placeholder
 * stands in for a screenshot that has not been made.
 */
export function StudyFigure({ slug, cover, coverAlt }: StudyFigureProps) {
  const figure = FIGURES[slug]
  if (figure) return <div className="mt-10 max-w-[44rem]">{figure}</div>
  if (!cover) return null

  return (
    <div data-cover className="mt-10 border border-line">
      <Image
        src={cover.src}
        alt={coverAlt}
        width={cover.width}
        height={cover.height}
        priority
        sizes="(min-width: 80rem) 75rem, 100vw"
        className="h-auto w-full"
      />
    </div>
  )
}
