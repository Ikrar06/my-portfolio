import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

/** `ground` is set for artwork on a transparent ground: the tone to put behind it so it reads in either theme. */
export type ResolvedImage = { src: string; width: number; height: number; ground?: 'dark' | 'light' }

const PUBLIC_DIR = path.join(process.cwd(), 'public')

/**
 * The file a public path names. For the site's own public folder the path is
 * written out, so the build can see that only that folder is read at run time
 * and ships it with the pages that need it, instead of the whole project. A
 * folder passed in is a test's.
 */
export const publicFile = (src: string, publicDir: string = PUBLIC_DIR): string =>
  publicDir === PUBLIC_DIR ? path.join(process.cwd(), 'public', src) : path.join(/* turbopackIgnore: true */ publicDir, src)

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT' || (error as NodeJS.ErrnoException)?.code === 'ENOTDIR'

/**
 * Whether a path exists with exactly this spelling. A laptop's file system
 * forgives a wrong capital letter and the server's does not, so each part of
 * the path is checked against the real names in its folder.
 */
export async function existsExactly(publicDir: string, src: string): Promise<boolean> {
  let dir = publicDir
  for (const part of src.split('/').filter(Boolean)) {
    try {
      if (!(await fs.readdir(dir)).includes(part)) return false
    } catch (error) {
      if (isMissing(error)) return false
      throw error
    }
    dir = path.join(dir, part)
  }
  return true
}

/** The tone of ground that artwork with transparency needs: dark behind light artwork, light behind dark. */
async function groundFor(file: string): Promise<'dark' | 'light' | undefined> {
  const { data, info } = await sharp(file).ensureAlpha().resize(32, 32, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true })
  let weight = 0
  let light = 0
  for (let at = 0; at < data.length; at += info.channels) {
    const alpha = data[at + 3] / 255
    weight += alpha
    light += alpha * (0.2126 * data[at] + 0.7152 * data[at + 1] + 0.0722 * data[at + 2])
  }
  const covered = weight / (info.width * info.height)
  if (covered > 0.98 || weight === 0) return undefined
  return light / weight > 140 ? 'dark' : 'light'
}

/**
 * The pixel size of an image under the public directory, or null when there is
 * no such file: it is missing, the path does not stay inside the public
 * directory, or its spelling differs in letter case. Pages are built ahead of
 * time, so this runs at build and a screenshot that has not been made yet is
 * left out instead of shown broken. A file that is there but cannot be read
 * as an image is an error, so it is noticed at build rather than quietly dropped.
 */
export async function resolveImage(src: string, publicDir: string = PUBLIC_DIR): Promise<ResolvedImage | null> {
  if (!src.startsWith('/') || src.startsWith('//')) return null
  const file = publicFile(src, publicDir)
  if (path.relative(publicDir, file).startsWith('..')) return null
  if (!(await existsExactly(publicDir, src))) return null

  try {
    const { width, height, hasAlpha } = await sharp(file).metadata()
    if (!width || !height) throw new Error('it has no pixel size')
    const ground = hasAlpha ? await groundFor(file) : undefined
    return { src, width, height, ...(ground ? { ground } : {}) }
  } catch (error) {
    throw new Error(`${src} exists but cannot be shown as an image: ${error instanceof Error ? error.message : String(error)}`, { cause: error })
  }
}

/** The images of a list that can be shown, in their original order. */
export async function resolveImages(sources: readonly string[], publicDir: string = PUBLIC_DIR): Promise<ResolvedImage[]> {
  const resolved = await Promise.all(sources.map((src) => resolveImage(src, publicDir)))
  return resolved.filter((image): image is ResolvedImage => image !== null)
}

/** The class for the ground behind an image: declared for transparent artwork, none otherwise. */
export const groundClass = (image: ResolvedImage) => (image.ground === 'dark' ? 'bg-[#0A0A0A]' : image.ground === 'light' ? 'bg-[#F6F5F0]' : '')
