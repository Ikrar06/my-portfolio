import fs from 'node:fs/promises'
import path from 'node:path'
import matter from 'gray-matter'
import type { Locale } from '../../i18n/routing'

export type ContentKind = 'projects' | 'design' | 'shots'
export type ProjectKind = Exclude<ContentKind, 'shots'>

export type ProjectIndexEntry = { kind: ProjectKind; file: string; slug: string }
export type FileNameAlias = { kind: ProjectKind; alias: string; slug: string }

/** English is the list of record: every piece of content exists there first. */
const SOURCE_LOCALE: Locale = 'en'
const PROJECT_KINDS: readonly ProjectKind[] = ['projects', 'design']
const SAFE_FILE_NAME = /^[\w-]+\.mdx$/

/** A translated file declares a different slug from its English original. */
export class ContentSlugMismatchError extends Error {
  constructor(file: string, expected: string, received: string) {
    super(`${file} declares slug "${received}" but its English original uses "${expected}". Slugs must match across languages.`)
    this.name = 'ContentSlugMismatchError'
  }
}

/** A translated file has no English original, so it would never be shown. */
export class ContentOrphanError extends Error {
  constructor(file: string) {
    super(`${file} has no English original with the same file name, so it would never be shown. Rename it to match, or add the English file.`)
    this.name = 'ContentOrphanError'
  }
}

/** A content file is missing frontmatter the site cannot work without. */
export class ContentFrontmatterError extends Error {
  constructor(file: string, missing: string) {
    super(`${file} is missing required frontmatter: ${missing}.`)
    this.name = 'ContentFrontmatterError'
  }
}

/**
 * Builds a path inside the content directory. Without `root` the path is
 * written so the bundler can see it never leaves `content/`; `root` exists so
 * tests can point the loaders at a temporary directory.
 */
function contentPath(root: string | undefined, ...segments: string[]): string {
  return root
    ? path.join(/* turbopackIgnore: true */ root, ...segments)
    : path.join(process.cwd(), 'content', ...segments)
}

function assertSafeFileName(file: string): void {
  if (!SAFE_FILE_NAME.test(file)) {
    throw new RangeError(`"${file}" is not a content file name. Expected something like "my-project.mdx".`)
  }
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath)
    return true
  } catch {
    return false
  }
}

/** The path a file is shown under in error messages, for example `id/projects/a.mdx`. */
export function contentLabel(locale: Locale, kind: ContentKind, file: string): string {
  return `${locale}/${kind}/${file}`
}

const isMdx = (name: string) => name.toLowerCase().endsWith('.mdx')

/** Names of the MDX files in a directory, or none when the directory is absent. */
async function readMdxNames(dir: string): Promise<string[]> {
  try {
    return (await fs.readdir(dir)).filter(isMdx)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

/** Language directories other than English that exist under the content root. */
async function listTranslationLocales(root?: string): Promise<string[]> {
  const entries = await fs.readdir(contentPath(root), { withFileTypes: true })
  return entries.filter((entry) => entry.isDirectory() && entry.name !== SOURCE_LOCALE).map((entry) => entry.name)
}

/** Throws for the first translated file that has no English original. */
async function assertNoOrphans(kind: ContentKind, sources: readonly string[], root?: string): Promise<void> {
  for (const locale of await listTranslationLocales(root)) {
    const translated = await readMdxNames(contentPath(root, locale, kind))
    const orphan = translated.find((name) => !sources.includes(name))
    if (orphan) throw new ContentOrphanError(`${locale}/${kind}/${orphan}`)
  }
}

/**
 * File names of one kind of content, taken from English and sorted. A
 * translation whose name matches no English file fails here, because nothing
 * would ever load it.
 */
export async function listContentFiles(kind: ContentKind, root?: string): Promise<string[]> {
  const entries = await fs.readdir(contentPath(root, SOURCE_LOCALE, kind))
  const sources = entries.filter(isMdx).sort()
  await assertNoOrphans(kind, sources, root)
  return sources
}

/**
 * Where to read a file for a language: the translation when it exists,
 * otherwise the English original.
 */
export async function resolveContentFile(
  locale: Locale,
  kind: ContentKind,
  file: string,
  root?: string,
): Promise<{ path: string; isFallback: boolean }> {
  assertSafeFileName(file)
  const source = contentPath(root, SOURCE_LOCALE, kind, file)
  if (!(await exists(source))) {
    throw new Error(`No content file ${contentLabel(SOURCE_LOCALE, kind, file)}.`)
  }
  if (locale === SOURCE_LOCALE) return { path: source, isFallback: false }

  const translated = contentPath(root, locale, kind, file)
  return (await exists(translated))
    ? { path: translated, isFallback: false }
    : { path: source, isFallback: true }
}

/** Reads the frontmatter of a content file without compiling its body. */
export async function readFrontmatter<T>(filePath: string): Promise<Partial<T>> {
  const raw = await fs.readFile(filePath, 'utf8')
  return matter(raw).data as Partial<T>
}

const baseName = (file: string) => file.replace(/\.mdx$/i, '')

/** Every project and design case study with its slug of record (from English). */
export async function loadProjectIndex(root?: string): Promise<ProjectIndexEntry[]> {
  const perKind = await Promise.all(
    PROJECT_KINDS.map(async (kind) => {
      const files = await listContentFiles(kind, root)
      return Promise.all(
        files.map(async (file): Promise<ProjectIndexEntry> => {
          const fm = await readFrontmatter<{ slug: string }>(contentPath(root, SOURCE_LOCALE, kind, file))
          const slug = typeof fm.slug === 'string' && fm.slug !== '' ? fm.slug : baseName(file)
          return { kind, file, slug }
        }),
      )
    }),
  )
  return perKind.flat()
}

/** Files whose name differs from their slug. Old links used the file name. */
export async function getFileNameAliases(root?: string): Promise<FileNameAlias[]> {
  const index = await loadProjectIndex(root)
  return index
    .filter((entry) => baseName(entry.file) !== entry.slug)
    .map((entry) => ({ kind: entry.kind, alias: baseName(entry.file), slug: entry.slug }))
}
