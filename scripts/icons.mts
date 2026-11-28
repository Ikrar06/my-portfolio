/**
 * Renders the raster site icons from the vector mark (app/icon.svg).
 *
 *   npm run icons
 *
 * Writes app/favicon.ico (16, 32 and 48 px, for browsers that ask for it) and
 * app/apple-icon.png (180 px). Each size is a whole multiple of the 16-pixel
 * drawing where possible, scaled without smoothing, so the pixels stay sharp.
 */
import fs from 'node:fs/promises'
import sharp from 'sharp'

const SOURCE = 'app/icon.svg'
const ICO_SIZES = [16, 32, 48] as const
const APPLE_SIZE = 180
/** The mark is drawn on a 16-pixel grid; render it large, then scale without smoothing. */
const DRAWING = 16

async function renderPng(size: number): Promise<Buffer> {
  const base = await sharp(SOURCE, { density: 72 * (DRAWING * 8) / DRAWING }).resize(DRAWING * 8, DRAWING * 8).png().toBuffer()
  return sharp(base).resize(size, size, { kernel: 'nearest' }).png({ compressionLevel: 9 }).toBuffer()
}

/** Packs PNG images into an ICO container (each entry stores its PNG as is). */
function packIco(images: ReadonlyArray<{ size: number; png: Buffer }>): Buffer {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)

  let offset = 6 + images.length * 16
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size, 0)
    entry.writeUInt8(size, 1)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(png.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += png.length
    return entry
  })

  return Buffer.concat([header, ...entries, ...images.map(({ png }) => png)])
}

async function main() {
  const images = await Promise.all(ICO_SIZES.map(async (size) => ({ size, png: await renderPng(size) })))
  await fs.writeFile('app/favicon.ico', packIco(images))
  await fs.writeFile('app/apple-icon.png', await renderPng(APPLE_SIZE))
  process.stdout.write('Rendered app/favicon.ico and app/apple-icon.png\n')
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`)
  process.exit(1)
})
