import { Arrow } from '@/components/landing/work-entry'
import { Link } from '@/i18n/navigation'
import type { ProjectMeta } from '@/lib/projects'

type ProjectListProps = {
  title: string
  lead: string
  projects: readonly ProjectMeta[]
}

/**
 * The index of engineering work: every case study as one ruled row that
 * inverts under the pointer, like the list on the landing page.
 */
export function ProjectList({ title, lead, projects }: ProjectListProps) {
  return (
    <div className="mx-auto max-w-[80rem] px-6 pb-20 pt-10 md:px-10 md:pb-28 md:pt-14">
      <h1 className="text-title">{title}</h1>
      <p className="mt-4 max-w-[52ch] text-lead text-muted text-pretty">{lead}</p>
      <ul className="mt-10 border-t border-line">
        {projects.map((project) => (
          <li key={project.slug} className="border-b border-line">
            <Link
              href={`/project/${project.slug}`}
              lang={project.locale}
              className="study-row group grid items-baseline gap-x-6 gap-y-1 px-3 py-5 hover:bg-fg hover:text-bg focus-visible:bg-fg focus-visible:text-bg md:px-4"
            >
              <span className="study-row-name text-heading text-balance">{project.title}</span>
              <span className="study-row-kind font-mono text-data text-muted group-hover:text-bg group-focus-visible:text-bg">{project.category}</span>
              <span className="study-row-summary line-clamp-2 text-[0.9375rem] text-muted text-pretty group-hover:text-bg group-focus-visible:text-bg">
                {project.summary}
              </span>
              <span className="study-row-year font-mono text-data text-muted group-hover:text-bg group-focus-visible:text-bg">{project.year}</span>
              <span className="study-row-arrow">
                <Arrow />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
