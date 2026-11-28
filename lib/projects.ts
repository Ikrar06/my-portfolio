import type { ProjectMeta } from './mdx'
import {
  getAllProjects as loadAllProjects,
  getCodingProjects as loadCodingProjects,
  getDesignProjects as loadDesignProjects,
} from './mdx'

export type { ProjectMeta } from './mdx'
export { getProjectBySlug, getProjectSlugs } from './mdx'

export type ProjectListOptions = {
  /** Featured projects come first; the rest keep newest-first order. */
  featuredFirst?: boolean
  /** Keep only the first N projects. */
  limit?: number
}

function applyLimit(items: readonly ProjectMeta[], limit?: number): ProjectMeta[] {
  return typeof limit === 'number' && limit > 0 ? items.slice(0, limit) : [...items]
}

export async function getAllProjects(options: ProjectListOptions = {}): Promise<ProjectMeta[]> {
  const items = await loadAllProjects({ featuredFirst: options.featuredFirst })
  return applyLimit(items, options.limit)
}

export async function getCodingProjects(options: ProjectListOptions = {}): Promise<ProjectMeta[]> {
  const items = await loadCodingProjects({ featuredFirst: options.featuredFirst })
  return applyLimit(items, options.limit)
}

export async function getDesignProjects(options: ProjectListOptions = {}): Promise<ProjectMeta[]> {
  const items = await loadDesignProjects({ featuredFirst: options.featuredFirst })
  return applyLimit(items, options.limit)
}
