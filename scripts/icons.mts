/**
 * Renders the raster site icons from the brand files.
 *
 *   npm run icons
 *
 * Writes app/icon.svg (the favicon drawing, whose strokes are heavier so it
 * holds at 16 px), app/favicon.ico (16, 32 and 48 px, for browsers that ask
 * for it) and app/apple-icon.png (180 px, Sel as drawn for app icons).
 */
import fs from 'node:fs/promises'
import sharp from 'sharp'
import { BRAND } from '../lib/brand/colors.ts'

const FAVICON = 'public/brand/favicon.svg'
const APP_ICON = 'public/brand/sel-icon-dark.svg'
const ICO_SIZES = [16, 32, 48] as const
const APPLE_SIZE = 180

const renderPng = (size: number): Promise<Buffer> =>
  sharp(FAVICON, { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer()

/** iOS rounds the corners itself, so the tile fills the whole square. */
const renderAppleIcon = (): Promise<Buffer> =>
  sharp(APP_ICON, { density: 300 }).resize(APPLE_SIZE, APPLE_SIZE).flatten({ background: BRAND.ink }).png({ compressionLevel: 9 }).toBuffer()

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
  await fs.writeFile('app/apple-icon.png', await renderAppleIcon())
  await fs.copyFile(FAVICON, 'app/icon.svg')
  process.stdout.write('Rendered app/icon.svg, app/favicon.ico and app/apple-icon.png\n')
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`)
  process.exit(1)
})
