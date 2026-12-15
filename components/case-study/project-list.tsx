import { IndexBack } from '@/components/case-study/index-back'
import { WorkList } from '@/components/landing/work-list'
import { WorkRow } from '@/components/landing/work-row'
import { MarkedTitle } from '@/components/site/marked-title'
import type { ProjectMeta } from '@/lib/projects'

type ProjectListProps = {
  title: string
  lead: string
  projects: readonly ProjectMeta[]
}

/**
 * The index of engineering work: every case study as one row of the same list
 * the landing page has under its cards, with the one highlight its rows share.
 * A row says what the project is called, what kind of work it is, what it is
 * in a sentence, and the year.
 */
export function ProjectList({ title, lead, projects }: ProjectListProps) {
  return (
    <div data-ground="page" className="study-page">
      <div className="page-column pb-section pt-6 md:pt-8">
        <IndexBack />
        <div className="index-head">
          <MarkedTitle as="h1">{title}</MarkedTitle>
        </div>
        <p data-reveal className="mt-6 max-w-[52ch] text-lead text-muted text-pretty">
          {lead}
        </p>
        <WorkList label={title} className="study-index mt-12 md:mt-16">
          {projects.map((project) => (
            <WorkRow
              key={project.slug}
              lang={project.locale}
              work={{ slug: project.slug, href: `/project/${project.slug}`, year: project.year, name: project.title, chips: project.category ? [project.category] : [], fact: project.summary }}
            />
          ))}
        </WorkList>
      </div>
    </div>
  )
}
