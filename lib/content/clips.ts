import path from 'node:path'
import { existsExactly, publicFile, resolveImage, type ResolvedImage } from './images'

const PUBLIC_DIR = path.join(process.cwd(), 'public')
const VIDEO = /\.mp4$/i

/** What a study's frontmatter says about its clip. */
export type ClipSource = { src: string; poster: string; caption: string }

export type Clip = {
  src: string
  /** The still shown before the visitor starts it; it also gives the clip its size. */
  poster: ResolvedImage | null
  caption: string
}

/**
 * The short recording a study shows, when it names one and the file is there.
 * Anything else (no clip, a missing file, a path out of the public folder, a
 * file that is not a video) leaves the study without one rather than with a
 * broken player.
 */
export async function resolveClip(source: ClipSource | null, publicDir: string = PUBLIC_DIR): Promise<Clip | null> {
  if (!source || !source.src.startsWith('/') || source.src.startsWith('//') || !VIDEO.test(source.src)) return null
  if (path.relative(publicDir, publicFile(source.src, publicDir)).startsWith('..')) return null
  // The same exact-spelling check the images use: a wrong capital letter is a missing file on the server.
  if (!(await existsExactly(publicDir, source.src))) return null
  return { src: source.src, poster: source.poster ? await resolveImage(source.poster, publicDir) : null, caption: source.caption }
}
