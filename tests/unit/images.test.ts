import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { resolveImage, resolveImages } from '@/lib/content/images'

let dir = ''

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'images-'))
  fs.mkdirSync(path.join(dir, 'images'), { recursive: true })
  await sharp({ create: { width: 320, height: 200, channels: 3, background: '#2B59FF' } }).png().toFile(path.join(dir, 'images', 'wide.png'))
  await sharp({ create: { width: 90, height: 160, channels: 3, background: '#0A0A0A' } }).jpeg().toFile(path.join(dir, 'images', 'tall.jpg'))
  fs.writeFileSync(path.join(dir, 'images', 'notes.png'), 'this is not an image')
})

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }))

describe('resolveImage', () => {
  it('reports the pixel size of a file under the public directory', async () => {
    expect(await resolveImage('/images/wide.png', dir)).toEqual({ src: '/images/wide.png', width: 320, height: 200 })
    expect(await resolveImage('/images/tall.jpg', dir)).toEqual({ src: '/images/tall.jpg', width: 90, height: 160 })
  })

  it.each([
    ['a file that does not exist', '/images/missing.png'],
    ['a file that is not an image', '/images/notes.png'],
    ['an empty path', ''],
    ['a path outside the public directory', '/../secret.png'],
    ['a remote address', 'https://example.com/a.png'],
  ])('is null for %s', async (_what, src) => {
    expect(await resolveImage(src, dir)).toBeNull()
  })
})

describe('resolveImages', () => {
  it('keeps the images that exist, in order, and drops the rest', async () => {
    const images = await resolveImages(['/images/tall.jpg', '/images/missing.png', '/images/wide.png'], dir)
    expect(images.map((image) => image.src)).toEqual(['/images/tall.jpg', '/images/wide.png'])
  })
})
