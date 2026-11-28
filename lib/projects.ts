import type { Locale } from '@/i18n/routing'
import type { ProjectMeta } from './mdx'
import {
  getAllProjects as loadAllProjects,
  getCodingProjects as loadCodingProjects,
  getDesignProjects as loadDesignProjects,
} from './mdx'

export type { ProjectMeta } from './mdx'
export { getProjectBySlug, getProjectSlugs } from './mdx'
export { getFileNameAliases } from './content/paths'

export type ProjectListOptions = {
  /** Featured projects come first; the rest keep newest-first order. */
  featuredFirst?: boolean
  /** Keep only the first N projects. */
  limit?: number
}

function applyLimit(items: readonly ProjectMeta[], limit?: number): ProjectMeta[] {
  return typeof limit === 'number' && limit > 0 ? items.slice(0, limit) : [...items]
}

export async function getAllProjects(
  locale: Locale,
  options: ProjectListOptions = {},
  root?: string,
): Promise<ProjectMeta[]> {
  const items = await loadAllProjects(locale, { featuredFirst: options.featuredFirst }, root)
  return applyLimit(items, options.limit)
}

export async function getCodingProjects(
  locale: Locale,
  options: ProjectListOptions = {},
  root?: string,
): Promise<ProjectMeta[]> {
  const items = await loadCodingProjects(locale, { featuredFirst: options.featuredFirst }, root)
  return applyLimit(items, options.limit)
}

export async function getDesignProjects(
  locale: Locale,
  options: ProjectListOptions = {},
  root?: string,
): Promise<ProjectMeta[]> {
  const items = await loadDesignProjects(locale, { featuredFirst: options.featuredFirst }, root)
  return applyLimit(items, options.limit)
}
