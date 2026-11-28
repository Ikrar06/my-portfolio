/**
 * Renders the site's 1-bit dithered images.
 *
 *   npm run dither
 *
 * For every source it writes, at two grids, an `ink` bitmap (dark areas drawn,
 * for the light theme) and a `lit` bitmap (bright areas drawn, for the dark
 * theme), plus the cropped photograph the dither resolves to. Colours come
 * from styles/tokens.css. The output is deterministic and committed.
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
}

const SOURCES: readonly Source[] = [
  {
    name: 'portrait',
    file: 'public/images/foto-ikrar.jpg',
    crop: { left: 160, top: 235, width: 400, height: 500 },
    removeBackground: true,
  },
]

/** Long side of the coarse grid, in dither pixels. The fine grid is twice that. */
const GRIDS = { coarse: 144 } as const
const POLARITIES = ['ink', 'lit'] as const
const PHOTO_LONG_SIDE = 960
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

function cropped(source: Source) {
  const image = sharp(source.file).rotate()
  return source.crop ? image.extract(source.crop) : image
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
  const { luma, chroma } = await readPlanes(source, size)
  const background = source.removeBackground
    ? edgeBackground({ luma, chroma, ...size })
    : new Uint8Array(size.width * size.height)
  const tones = normalise(luma, background)
  const inverted = Uint8Array.from(tones, (value) => 255 - value)
  const drawn: Record<Polarity, Uint8Array> = {
    ink: orderedDither(tones, size.width, size.height),
    lit: orderedDither(inverted, size.width, size.height),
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

  const photoSize = fitLongSide(full, Math.min(PHOTO_LONG_SIDE, Math.max(full.width, full.height)))
  const photoName = `${source.name}-photo.webp`
  await cropped(source)
    .resize(photoSize.width, photoSize.height)
    .webp({ quality: 82 })
    .toFile(path.join(OUT_DIR, photoName))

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
