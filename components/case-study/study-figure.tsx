import Image from 'next/image'
import { ComplaintGraphFigure } from '@/components/figure/complaint-graph-figure'
import { PipelineFigure } from '@/components/figure/pipeline-figure'
import { SharedCoreFigure } from '@/components/figure/shared-core-figure'
import { groundClass, type ResolvedImage } from '@/lib/content/images'

/** The drawn figure of each featured study, with the number it carries on the landing page. */
const FIGURES: Record<string, React.ReactNode> = {
  'pokja-ai-rag-assistant': <PipelineFigure number="FIG. 01" />,
  sulo: <SharedCoreFigure number="FIG. 02" />,
  'nyc-311-data-mining': <ComplaintGraphFigure number="FIG. 03" />,
}

/** Whether a study has a figure drawn in code. */
export const hasDrawnFigure = (slug: string) => slug in FIGURES

/** The drawn figure of a featured study. */
export function DrawnFigure({ slug }: { slug: string }) {
  return FIGURES[slug] ?? null
}

type StudyCoverProps = {
  cover: ResolvedImage | null
  alt: string
}

/**
 * The cover image of a study, if its file exists. No placeholder stands in
 * for a screenshot that has not been made.
 */
export function StudyCover({ cover, alt }: StudyCoverProps) {
  if (!cover) return null

  return (
    <div data-cover data-resolve className={`mt-10 border border-line ${groundClass(cover)}`}>
      <Image src={cover.src} alt={alt} width={cover.width} height={cover.height} preload sizes="(min-width: 80rem) 75rem, 100vw" className="h-auto w-full" />
    </div>
  )
}
