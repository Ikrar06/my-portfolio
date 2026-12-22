import fs from 'node:fs/promises'
import { compileMDX } from 'next-mdx-remote/rsc'
import { createElement } from 'react'
import { sectionIds, type Heading } from './content/headings'
import type { GalleryImage } from './content/galleries'
import { proseComponents, proseShots, remarkProseTables } from '@/components/case-study/prose/components'
import type { Locale } from '@/i18n/routing'
import {
  ContentFrontmatterError,
  ContentSlugMismatchError,
  contentLabel,
  listContentFiles,
  loadProjectIndex,
  readFrontmatter,
  resolveContentFile,
  type ProjectIndexEntry,
  type ProjectKind,
} from './content/paths'

/** ====== TYPES ====== */
// Define the type for social media sections
export type SocialMediaSection = {
  title?: string
  description?: string
  images?: string[]
  captions?: string[]
}

export type ProjectFrontmatter = {
  title: string
  slug?: string
  year: number
  month?: number // 1-12, untuk sorting yang lebih presisi
  role?: string
  tools?: string[]
  skills?: string[]
  tags?: string[]
  category?: string
  duration?: string
  team?: string
  client?: string
  organization?: string
  organizationType?: string
  organizationWork?: boolean
  competitionWork?: boolean
  competitionName?: string
  competitionCategory?: string
  // ← ADD EVENT FIELDS
  eventWork?: boolean
  eventName?: string
  eventType?: string
  eventRole?: string
  eventDuration?: string
  eventLocation?: string
  summary: string
  cover?: string
  final?: string[]
  captions?: unknown
  applications?: string[]
  explorations?: string[]
  socialPosts?: string[]
  socialMediaSections?: SocialMediaSection[]
  campaigns?: string[]
  brandMaterials?: string[]
  // ← ADD EVENT-SPECIFIC ARRAYS
  eventMaterials?: string[]
  eventDocumentation?: string[]
  eventPromotion?: string[]
  metrics?: string[]
  credits?: string[]
  challenges?: string
  solutions?: string
  impact?: string
  testimonial?: {
    quote: string
    author: string
    role?: string
    company?: string
  }
  /** A GitHub repository, "owner/name", whose release downloads the study shows. */
  releases?: string
  /** What people who use the work wrote about it, unnamed. */
  voices?: unknown
  /** How helpful people who use the work said it is: each person's score, and the top of the scale. */
  rating?: unknown
  /** A short recording of the thing working. */
  clip?: { src?: string; poster?: string; caption?: string }
  liveUrl?: string
  githubUrl?: string
  reportUrl?: string
  /** The slides a project was pitched with. */
  slidesUrl?: string
  behanceUrl?: string
  dribbbleUrl?: string
  instagramUrl?: string
  linkedinUrl?: string
  featured?: boolean
}

export type ShotFrontmatter = {
  title: string
  year: number
  tags: string[]
  images: string[]
  caption?: string
}

// Extended type that guarantees non-undefined values for processed projects
export type ProjectMeta = {
  title: string
  slug: string
  file: string
  projectType: 'coding' | 'design'
  year: number
  month: number // default 12 jika tidak ada
  role: string
  tools: string[]
  skills: string[]
  tags: string[]
  category: string
  duration: string
  team: string
  client: string
  organization: string
  organizationType: string
  organizationWork: boolean
  competitionWork: boolean
  competitionName: string
  competitionCategory: string
  // ← ADD EVENT FIELDS
  eventWork: boolean
  eventName: string
  eventType: string
  eventRole: string
  eventDuration: string
  eventLocation: string
  summary: string
  cover: string
  final: string[]
  /** What each image shows, by its path: a short line set under it. */
  captions: Record<string, string>
  applications: string[]
  explorations: string[]
  socialPosts: string[]
  socialMediaSections: SocialMediaSection[]
  campaigns: string[]
  brandMaterials: string[]
  // ← ADD EVENT-SPECIFIC ARRAYS
  eventMaterials: string[]
  eventDocumentation: string[]
  eventPromotion: string[]
  metrics: string[]
  credits: string[]
  challenges: string
  solutions: string
  impact: string
  testimonial?: {
    quote: string
    author: string
    role?: string
    company?: string
  }
  releases: string
  /** What people who use the work wrote about it, unnamed, each in the language they wrote it in. */
  voices: Voice[]
  /** Each person's score of how helpful the work is, out of the scale; null when the study has none. */
  rating: Rating | null
  /** The study's recording as its frontmatter names it, or null. */
  clip: { src: string; poster: string; caption: string } | null
  liveUrl: string
  githubUrl: string
  reportUrl: string
  slidesUrl: string
  behanceUrl: string
  dribbbleUrl: string
  instagramUrl: string
  linkedinUrl: string
  featured: boolean
  /** Language of the text that was actually loaded. */
  locale: Locale
  /** True when the requested language had no translation and English was used. */
  isFallback: boolean
}

/**
 * One thing a person who uses the work wrote about it: their words as they
 * wrote them and in their language, who they are without a name ("Student,
 * iPhone"), and, on a page in another language, a translation.
 */
export type Voice = { quote: string; lang: Locale; who: string; translation: string }

const LOCALES: readonly string[] = ['en', 'id']

/** The voices of a study; an entry without words, a language of the site or a description of who wrote it is left out. */
function voicesOf(value: unknown): Voice[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    if (entry === null || typeof entry !== 'object') return []
    const { quote, lang, who, translation } = entry as Record<string, unknown>
    if (typeof quote !== 'string' || !quote.trim() || typeof who !== 'string' || !who.trim() || typeof lang !== 'string' || !LOCALES.includes(lang)) return []
    return [{ quote: quote.trim(), lang: lang as Locale, who: who.trim(), translation: typeof translation === 'string' ? translation.trim() : '' }]
  })
}

export type Rating = { scores: number[]; scale: number }

/** A rating is whole scores from 1 to its scale, at least one; anything else is no rating at all. */
function ratingOf(value: unknown): Rating | null {
  if (value === null || typeof value !== 'object') return null
  const { scores, scale } = value as Record<string, unknown>
  if (!Number.isInteger(scale) || (scale as number) < 2 || !Array.isArray(scores) || scores.length === 0) return null
  const valid = scores.every((score) => Number.isInteger(score) && score >= 1 && score <= (scale as number))
  return valid ? { scores: scores as number[], scale: scale as number } : null
}

/** The captions of a study: a map from image path to one line of text; anything else is ignored. */
function captionsOf(value: unknown): Record<string, string> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].trim() !== ''))
}

export type ShotMeta = ShotFrontmatter & { file: string; locale: Locale; isFallback: boolean }

export type Compiled<T> = {
  meta: T
  content: React.ReactElement
}

type LoadOptions = { featuredFirst?: boolean }

type MetaContext = {
  file: string
  slug: string
  kind: ProjectKind
  locale: Locale
  isFallback: boolean
}

const PROJECT_TYPE: Record<ProjectKind, ProjectMeta['projectType']> = {
  projects: 'coding',
  design: 'design',
}

const DEFAULT_MONTH = 12

function ensureArray<T>(value: T[] | undefined): T[] {
  return Array.isArray(value) ? value : []
}

function ensureString(value: string | undefined): string {
  return typeof value === 'string' ? value : ''
}

function ensureSocialMediaSections(value: SocialMediaSection[] | undefined): SocialMediaSection[] {
  return ensureArray(value).map((section) => ({
    title: ensureString(section.title),
    description: ensureString(section.description),
    images: ensureArray(section.images),
    captions: ensureArray(section.captions),
  }))
}

function organizationFields(fm: Partial<ProjectFrontmatter>) {
  return {
    organization: ensureString(fm.organization),
    organizationType: ensureString(fm.organizationType),
    organizationWork: fm.organizationWork === true,
    competitionWork: fm.competitionWork === true,
    competitionName: ensureString(fm.competitionName),
    competitionCategory: ensureString(fm.competitionCategory),
    eventWork: fm.eventWork === true,
    eventName: ensureString(fm.eventName),
    eventType: ensureString(fm.eventType),
    eventRole: ensureString(fm.eventRole),
    eventDuration: ensureString(fm.eventDuration),
    eventLocation: ensureString(fm.eventLocation),
  }
}

function mediaFields(fm: Partial<ProjectFrontmatter>) {
  return {
    cover: ensureString(fm.cover),
    final: ensureArray(fm.final),
    captions: captionsOf(fm.captions),
    applications: ensureArray(fm.applications),
    explorations: ensureArray(fm.explorations),
    socialPosts: ensureArray(fm.socialPosts),
    socialMediaSections: ensureSocialMediaSections(fm.socialMediaSections),
    campaigns: ensureArray(fm.campaigns),
    brandMaterials: ensureArray(fm.brandMaterials),
    eventMaterials: ensureArray(fm.eventMaterials),
    eventDocumentation: ensureArray(fm.eventDocumentation),
    eventPromotion: ensureArray(fm.eventPromotion),
  }
}

const LINK_FIELDS = ['liveUrl', 'githubUrl', 'reportUrl', 'slidesUrl', 'behanceUrl', 'dribbbleUrl', 'instagramUrl', 'linkedinUrl'] as const

const WEB_ADDRESS = /^https?:\/\/\S+$/i
const SITE_PATH = /^\/[^/\s]\S*$/
const BARE_HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i

/**
 * A link is a web address or a path on this site. One written without its
 * scheme is completed, because the browser would read it as a page of this
 * site; anything else stops the build instead of shipping a dead or unsafe link.
 */
function ensureLink(value: string | undefined, field: string, file: string): string {
  const link = ensureString(value).trim()
  if (!link || WEB_ADDRESS.test(link) || SITE_PATH.test(link)) return link
  if (BARE_HOST.test(link)) return `https://${link}`
  throw new Error(`${file}: ${field} is not a web address: "${link}"`)
}

function linkFields(fm: Partial<ProjectFrontmatter>, file: string) {
  return Object.fromEntries(LINK_FIELDS.map((field) => [field, ensureLink(fm[field], field, file)])) as Record<(typeof LINK_FIELDS)[number], string>
}

function toProjectMeta(fm: Partial<ProjectFrontmatter>, ctx: MetaContext): ProjectMeta {
  return {
    title: ensureString(fm.title),
    slug: ctx.slug,
    file: ctx.file,
    projectType: PROJECT_TYPE[ctx.kind],
    year: fm.year || new Date().getFullYear(),
    month: fm.month || DEFAULT_MONTH,
    role: ensureString(fm.role),
    tools: ensureArray(fm.tools),
    skills: ensureArray(fm.skills),
    tags: ensureArray(fm.tags),
    category: ensureString(fm.category) || 'Uncategorized',
    duration: ensureString(fm.duration),
    team: ensureString(fm.team),
    client: ensureString(fm.client),
    summary: ensureString(fm.summary),
    metrics: ensureArray(fm.metrics),
    credits: ensureArray(fm.credits),
    challenges: ensureString(fm.challenges),
    solutions: ensureString(fm.solutions),
    impact: ensureString(fm.impact),
    testimonial: fm.testimonial,
    featured: fm.featured === true,
    locale: ctx.locale,
    isFallback: ctx.isFallback,
    ...organizationFields(fm),
    ...mediaFields(fm),
    ...linkFields(fm, ctx.file),
    releases: ensureString(fm.releases),
    voices: voicesOf(fm.voices),
    rating: ratingOf(fm.rating),
    clip: fm.clip && typeof fm.clip.src === 'string' ? { src: fm.clip.src, poster: ensureString(fm.clip.poster), caption: ensureString(fm.clip.caption) } : null,
  }
}

/** Newest first by year then month; optionally featured projects first. */
function sortProjects(items: readonly ProjectMeta[], featuredFirst: boolean): ProjectMeta[] {
  return [...items].sort((a, b) => {
    if (featuredFirst && a.featured !== b.featured) return a.featured ? -1 : 1
    if (b.year !== a.year) return b.year - a.year
    return b.month - a.month
  })
}

type LoadedProject = { meta: ProjectMeta; path: string }

/** Reads one project for a language, falling back to English when untranslated. */
async function loadProject(locale: Locale, entry: ProjectIndexEntry, root?: string): Promise<LoadedProject> {
  const resolved = await resolveContentFile(locale, entry.kind, entry.file, root)
  const loadedLocale: Locale = resolved.isFallback ? 'en' : locale
  const label = contentLabel(loadedLocale, entry.kind, entry.file)
  const fm = await readFrontmatter<ProjectFrontmatter>(resolved.path)

  const missing = (['title', 'summary'] as const).filter((key) => !fm[key])
  if (missing.length > 0) throw new ContentFrontmatterError(label, missing.join(', '))
  if (typeof fm.slug === 'string' && fm.slug !== '' && fm.slug !== entry.slug) {
    throw new ContentSlugMismatchError(label, entry.slug, fm.slug)
  }

  const meta = toProjectMeta(fm, {
    file: entry.file,
    slug: entry.slug,
    kind: entry.kind,
    locale: loadedLocale,
    isFallback: resolved.isFallback,
  })
  return { meta, path: resolved.path }
}

async function loadProjects(
  locale: Locale,
  kinds: readonly ProjectKind[],
  options: LoadOptions,
  root?: string,
): Promise<ProjectMeta[]> {
  const index = await loadProjectIndex(root)
  const wanted = index.filter((entry) => kinds.includes(entry.kind))
  const loaded = await Promise.all(wanted.map((entry) => loadProject(locale, entry, root)))
  return sortProjects(loaded.map((project) => project.meta), options.featuredFirst === true)
}

/** Engineering case studies. */
export function getCodingProjects(locale: Locale, options: LoadOptions = {}, root?: string): Promise<ProjectMeta[]> {
  return loadProjects(locale, ['projects'], options, root)
}

/** Design case studies. */
export function getDesignProjects(locale: Locale, options: LoadOptions = {}, root?: string): Promise<ProjectMeta[]> {
  return loadProjects(locale, ['design'], options, root)
}

/** Engineering and design case studies together. */
export function getAllProjects(locale: Locale, options: LoadOptions = {}, root?: string): Promise<ProjectMeta[]> {
  return loadProjects(locale, ['projects', 'design'], options, root)
}

/** Slugs of record for every case study, the same in every language. */
export async function getProjectSlugs(root?: string): Promise<string[]> {
  const index = await loadProjectIndex(root)
  return index.map((entry) => entry.slug)
}

/**
 * One case study with its compiled body, or null when nothing matches.
 * Matches the slug first, then the file name, because old links used either.
 */
export async function getProjectBySlug(
  locale: Locale,
  slug: string,
  root?: string,
): Promise<(Compiled<ProjectMeta> & { headings: Heading[]; placed: GalleryImage[] }) | null> {
  const index = await loadProjectIndex(root)
  const entry =
    index.find((candidate) => candidate.slug === slug) ??
    index.find((candidate) => candidate.file.replace(/\.mdx$/i, '') === slug)
  if (!entry) return null

  const project = await loadProject(locale, entry, root)
  const source = await fs.readFile(project.path, 'utf8')
  let headings: Heading[] = []
  const shots = proseShots(project.meta.captions)
  const { content } = await compileMDX({
    source,
    options: {
      parseFrontmatter: true,
      mdxOptions: { remarkPlugins: [sectionIds((found) => (headings = found)), remarkProseTables, shots.plugin] },
    },
    // The page already has its one top-level heading: a `#` in the body is a section of it.
    // Flows written as text, the tables and the images are drawn by components/case-study/prose.
    components: {
      h1: (props: React.ComponentProps<'h2'>) => createElement('h2', props),
      ...proseComponents(project.meta.locale, shots.placed),
    },
  })
  return { meta: project.meta, content, headings, placed: [...shots.placed.values()] }
}

function isShot(fm: Partial<ShotFrontmatter>): fm is ShotFrontmatter {
  return Boolean(fm.title) && typeof fm.year === 'number' && Array.isArray(fm.tags) && Array.isArray(fm.images)
}

/** Standalone design shots, newest first. */
export async function getAllShots(locale: Locale, root?: string): Promise<ShotMeta[]> {
  const files = await listContentFiles('shots', root)
  const shots = await Promise.all(
    files.map(async (file): Promise<ShotMeta> => {
      const resolved = await resolveContentFile(locale, 'shots', file, root)
      const loadedLocale: Locale = resolved.isFallback ? 'en' : locale
      const fm = await readFrontmatter<ShotFrontmatter>(resolved.path)
      if (!isShot(fm)) {
        throw new ContentFrontmatterError(contentLabel(loadedLocale, 'shots', file), 'title, year, tags or images')
      }
      return { ...fm, file, locale: loadedLocale, isFallback: resolved.isFallback }
    }),
  )
  return [...shots].sort((a, b) => b.year - a.year)
}
