import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

export type ResolvedImage = { src: string; width: number; height: number }

const PUBLIC_DIR = path.join(process.cwd(), 'public')

/**
 * The pixel size of an image under the public directory, or null when it
 * cannot be shown: the file is missing, is not an image, or the path does not
 * stay inside the public directory. Pages are built ahead of time, so this
 * runs at build and a missing screenshot is left out instead of shown broken.
 */
export async function resolveImage(src: string, publicDir: string = PUBLIC_DIR): Promise<ResolvedImage | null> {
  if (!src.startsWith('/') || src.startsWith('//')) return null
  const file = path.join(publicDir, src)
  if (path.relative(publicDir, file).startsWith('..')) return null

  try {
    await fs.access(file)
    const { width, height } = await sharp(file).metadata()
    return width && height ? { src, width, height } : null
  } catch {
    // Missing or unreadable: the caller leaves the image out.
    return null
  }
}

/** The images of a list that can be shown, in their original order. */
export async function resolveImages(sources: readonly string[], publicDir: string = PUBLIC_DIR): Promise<ResolvedImage[]> {
  const resolved = await Promise.all(sources.map((src) => resolveImage(src, publicDir)))
  return resolved.filter((image): image is ResolvedImage => image !== null)
}
