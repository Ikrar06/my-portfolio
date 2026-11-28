import { Link } from '@/i18n/navigation'
import type { ProjectMeta } from '@/lib/projects'

type ProjectListProps = {
  title: string
  basePath: '/project' | '/design'
  projects: readonly ProjectMeta[]
}

/** A plain index of case studies. */
export function ProjectList({ title, basePath, projects }: ProjectListProps) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {projects.map((project) => (
          <li key={project.slug}>
            <Link href={`${basePath}/${project.slug}`} className="flex items-baseline justify-between gap-6 py-4 hover:text-accent-ink">
              <span>{project.title}</span>
              <span className="font-mono text-sm text-muted tabular-nums">{project.year}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
