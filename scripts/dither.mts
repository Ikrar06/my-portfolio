/**
 * Renders the site's 1-bit dithered images.
 *
 *   npm run dither
 *
 * For every source it writes, at two grids, an `ink` bitmap (dark areas drawn,
 * for the light theme) and a `lit` bitmap (bright areas drawn, for the dark
 * theme), plus, unless a source opts out, the photograph the dither resolves
 * to. Colours come from styles/tokens.css. The output is deterministic and
 * committed.
 *
 * Sources under assets/ are not in the repository (it is public and they are
 * personal photographs). Their rendered dithers are, so the site builds
 * without them; re-rendering needs the originals back in assets/.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { edgeBackground, orderedDither } from '../lib/design/dither.ts'

type Crop = { left: number; top: number; width: number; height: number }

type Source = {
  name: string
  file: string
  crop?: Crop
  /** Remove a plain light background connected to the image edges. */
  removeBackground?: boolean
  /**
   * A subject mask the same size as the photograph: white for the subject,
   * black for the background. Made with scripts/subject-mask.swift. Use it
   * when the subject is as light as the background.
   */
  mask?: string
  /**
   * Draw the same areas on the dark theme as on the light one. For charts:
   * a strong value should stay the dense one, not flip like a photograph.
   */
  sameOnDark?: boolean
  /**
   * Also publish the photograph, for the dither to resolve to. Off for the
   * portrait: the owner prefers not to show his face, so only the dither ships.
   */
  photo?: boolean
}

const SOURCES: readonly Source[] = [
  {
    name: 'portrait',
    file: 'assets/portrait-studio.jpg',
    mask: 'assets/portrait-studio.mask.png',
    crop: { left: 0, top: 700, width: 2000, height: 2100 },
    photo: false,
  },
  // Product image from the Sulo repository (docs-publik/hero-light.png). Its
  // transparent surround is the background.
  { name: 'sulo', file: 'public/images/sulo/hero.png' },
  // Figure 9 of the NYC 311 report: the lift heatmap, cropped to the upper
  // rows of the matrix, where the six core complaint types sit.
  {
    name: 'nyc-311',
    file: 'public/images/nyc311/lift-heatmap.png',
    crop: { left: 1150, top: 470, width: 1900, height: 1190 },
    sameOnDark: true,
  },
]

/** Long side of the coarse grid, in dither pixels. The fine grid is twice that. */
const GRIDS = { coarse: 144 } as const
const POLARITIES = ['ink', 'lit'] as const
const PHOTO_LONG_SIDE = 1152
const OUT_DIR = 'public/dither'
const MANIFEST = 'lib/design/dither-manifest.json'

type Polarity = (typeof POLARITIES)[number]
type Rgb = readonly [number, number, number]
type Size = { width: number; height: number }

async function readForegrounds(): Promise<Record<Polarity, Rgb>> {
  const css = await fs.readFile('styles/tokens.css', 'utf8')
  const fgOf = (selector: string): Rgb => {
    const block = css.match(new RegExp(`(?:^|\\n)${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`))
    const hex = block?.[1].match(/--fg:\s*#([0-9A-Fa-f]{6})/)?.[1]
    if (!hex) throw new Error(`No --fg in the ${selector} block of styles/tokens.css`)
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]
  }
  return { ink: fgOf('.light'), lit: fgOf(':root') }
}

function fitLongSide(size: Size, longSide: number): Size {
  const scale = longSide / Math.max(size.width, size.height)
  return { width: Math.round(size.width * scale), height: Math.round(size.height * scale) }
}

function cropped(source: Source, file = source.file) {
  const image = sharp(file).rotate()
  return source.crop ? image.extract(source.crop) : image
}

const MASK_THRESHOLD = 128
/** Share of full range the lightest tone may reach: 0.9 leaves about one dot in eight. */
const TONE_CEILING = 0.9

/** Which pixels are background: from the mask, from the edges, or none. */
async function readBackground(source: Source, planes: { luma: Uint8Array; chroma: Uint8Array }, size: Size) {
  if (source.mask) {
    const mask = await cropped(source, source.mask)
      .resize(size.width, size.height, { kernel: 'lanczos3', fit: 'fill' })
      .greyscale()
      .raw()
      .toBuffer()
    return Uint8Array.from({ length: size.width * size.height }, (_, i) => (mask[i] < MASK_THRESHOLD ? 1 : 0))
  }
  if (source.removeBackground) return edgeBackground({ ...planes, ...size })
  return readTransparency(source, size)
}

/** Transparent pixels of the source are background; an opaque image has none. */
async function readTransparency(source: Source, size: Size): Promise<Uint8Array> {
  const alpha = await cropped(source)
    .ensureAlpha()
    .extractChannel('alpha')
    .resize(size.width, size.height, { kernel: 'lanczos3', fit: 'fill' })
    .raw()
    .toBuffer()
  return Uint8Array.from({ length: size.width * size.height }, (_, i) => (alpha[i] < MASK_THRESHOLD ? 1 : 0))
}

async function readPlanes(source: Source, { width, height }: Size) {
  const data = await cropped(source)
    .flatten({ background: '#ffffff' })
    .resize(width, height, { kernel: 'lanczos3', fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer()

  const luma = new Uint8Array(width * height)
  const chroma = new Uint8Array(width * height)
  for (let i = 0; i < luma.length; i += 1) {
    const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]
    luma[i] = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b)
    chroma[i] = Math.max(r, g, b) - Math.min(r, g, b)
  }
  return { luma, chroma }
}

/** Stretches the subject's tones to the full range, ignoring the background. */
function normalise(luma: Uint8Array, background: Uint8Array): Uint8Array {
  const subject = [...luma].filter((_, i) => background[i] === 0).sort((a, b) => a - b)
  if (subject.length === 0) return luma
  const low = subject[Math.floor(subject.length * 0.02)]
  const high = subject[Math.floor(subject.length * 0.98)]
  const range = Math.max(1, high - low)
  return Uint8Array.from(luma, (value) => Math.max(0, Math.min(255, Math.round(((value - low) / range) * 255))))
}

async function writeBitmap(file: string, bits: Uint8Array, { width, height }: Size, colour: Rgb) {
  const rgba = Buffer.alloc(width * height * 4)
  bits.forEach((bit, i) => {
    if (bit === 1) rgba.set([...colour, 255], i * 4)
  })
  await sharp(rgba, { raw: { width, height, channels: 4 } })
    .png({ palette: true, colours: 2, compressionLevel: 9, effort: 10 })
    .toFile(file)
}

async function renderGrid(source: Source, grid: string, size: Size, colours: Record<Polarity, Rgb>) {
  const planes = await readPlanes(source, size)
  const background = await readBackground(source, planes, size)
  const tones = normalise(planes.luma, background)
  // Keep the lightest tone just short of empty, so a white shirt on paper (or
  // black hair on a dark page) still carries a faint stipple and keeps its shape.
  const ink = Uint8Array.from(tones, (value) => Math.round(value * TONE_CEILING))
  const lit = source.sameOnDark ? ink : Uint8Array.from(tones, (value) => Math.round((255 - value) * TONE_CEILING))
  const drawn: Record<Polarity, Uint8Array> = {
    ink: orderedDither(ink, size.width, size.height),
    lit: orderedDither(lit, size.width, size.height),
  }

  const files: Partial<Record<Polarity, string>> = {}
  for (const polarity of POLARITIES) {
    const bits = drawn[polarity].map((bit, i) => (background[i] === 1 ? 0 : bit))
    const name = `${source.name}-${grid}-${polarity}.png`
    await writeBitmap(path.join(OUT_DIR, name), bits, size, colours[polarity])
    files[polarity] = `/dither/${name}`
  }
  return { ...size, ...files }
}

/**
 * The photograph the dither resolves to. With a subject mask it is cut out,
 * so the person appears on the page itself instead of inside a white box.
 */
async function renderPhoto(source: Source, size: Size, file: string) {
  const photo = cropped(source).resize(size.width, size.height)
  if (!source.mask) {
    await photo.webp({ quality: 82 }).toFile(file)
    return
  }
  const alpha = await cropped(source, source.mask)
    .resize(size.width, size.height)
    .greyscale()
    .blur(0.6)
    .raw()
    .toBuffer()
  await photo
    .removeAlpha()
    .joinChannel(alpha, { raw: { width: size.width, height: size.height, channels: 1 } })
    .webp({ quality: 84, alphaQuality: 90 })
    .toFile(file)
}

async function renderSource(source: Source, colours: Record<Polarity, Rgb>) {
  const { info } = await cropped(source).toBuffer({ resolveWithObject: true })
  const full: Size = { width: info.width, height: info.height }

  // The fine grid is exactly twice the coarse one, so both fill the same box
  // when each dither pixel is drawn as a whole number of screen pixels.
  const coarse = fitLongSide(full, GRIDS.coarse)
  const fine: Size = { width: coarse.width * 2, height: coarse.height * 2 }
  const grids = {
    coarse: await renderGrid(source, 'coarse', coarse, colours),
    fine: await renderGrid(source, 'fine', fine, colours),
  }

  if (source.photo === false) return { source: source.file, ...full, ...grids }

  const photoSize = fitLongSide(full, Math.min(PHOTO_LONG_SIDE, Math.max(full.width, full.height)))
  const photoName = `${source.name}-photo.webp`
  await renderPhoto(source, photoSize, path.join(OUT_DIR, photoName))
  return { source: source.file, ...full, ...grids, photo: { src: `/dither/${photoName}`, ...photoSize } }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const colours = await readForegrounds()
  const manifest: Record<string, unknown> = {}
  for (const source of SOURCES) {
    manifest[source.name] = await renderSource(source, colours)
  }
  await fs.writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`)
  process.stdout.write(`Rendered ${SOURCES.length} image(s) into ${OUT_DIR}\n`)
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`)
  process.exit(1)
})
