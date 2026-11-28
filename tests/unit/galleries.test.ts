import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { GALLERY_KINDS, getGalleries, type GallerySource } from '@/lib/content/galleries'

let dir = ''
const EMPTY: GallerySource = {
  final: [], applications: [], explorations: [], socialPosts: [], socialMediaSections: [], campaigns: [],
  brandMaterials: [], eventMaterials: [], eventDocumentation: [], eventPromotion: [],
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'galleries-'))
  for (const name of ['a.png', 'b.png', 'c.png']) {
    await sharp({ create: { width: 40, height: 30, channels: 3, background: '#EDEDEA' } }).png().toFile(path.join(dir, name))
  }
})

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }))

describe('getGalleries', () => {
  it('is empty for a study with no images', async () => {
    expect(await getGalleries(EMPTY, dir)).toEqual([])
  })

  it('returns one gallery per filled list, in the order the page shows them', async () => {
    const galleries = await getGalleries({ ...EMPTY, explorations: ['/c.png'], final: ['/a.png', '/b.png'] }, dir)
    expect(galleries.map((gallery) => gallery.kind)).toEqual(['final', 'explorations'])
    expect(galleries[0].images).toEqual([
      { src: '/a.png', width: 40, height: 30 },
      { src: '/b.png', width: 40, height: 30 },
    ])
    expect(GALLERY_KINDS.indexOf('final')).toBeLessThan(GALLERY_KINDS.indexOf('explorations'))
  })

  it('leaves out images whose files are missing, and a gallery left with none', async () => {
    const galleries = await getGalleries({ ...EMPTY, final: ['/a.png', '/gone.png'], applications: ['/gone.png', '/also-gone.png'] }, dir)
    expect(galleries).toHaveLength(1)
    expect(galleries[0].images.map((image) => image.src)).toEqual(['/a.png'])
  })

  it('turns each social media section into its own titled gallery, with a caption beside each image that has one', async () => {
    const galleries = await getGalleries(
      {
        ...EMPTY,
        socialMediaSections: [
          { title: 'Recruitment', description: 'Open recruitment posts', images: ['/a.png', '/gone.png', '/b.png'], captions: ['First', 'Lost', 'Third'] },
          { title: 'Empty', images: ['/gone.png'] },
          { images: ['/c.png'] },
        ],
      },
      dir,
    )
    expect(galleries).toHaveLength(2)
    expect(galleries[0]).toMatchObject({ kind: 'socialMediaSections', title: 'Recruitment', description: 'Open recruitment posts' })
    expect(galleries[0].images).toEqual([
      { src: '/a.png', width: 40, height: 30, caption: 'First' },
      { src: '/b.png', width: 40, height: 30, caption: 'Third' },
    ])
    expect(galleries[1].title).toBeUndefined()
  })

  it('gives every gallery a key that is unique on the page', async () => {
    const galleries = await getGalleries({ ...EMPTY, final: ['/a.png'], socialMediaSections: [{ images: ['/b.png'] }, { images: ['/c.png'] }] }, dir)
    expect(new Set(galleries.map((gallery) => gallery.key)).size).toBe(3)
  })

  it('puts a caption beside each image of a plain list that the study describes, and none beside the rest', async () => {
    const galleries = await getGalleries({ ...EMPTY, final: ['/a.png', '/b.png'], captions: { '/a.png': 'The owner dashboard', '/gone.png': 'Never shown' } }, dir)
    expect(galleries[0].images).toEqual([
      { src: '/a.png', width: 40, height: 30, caption: 'The owner dashboard' },
      { src: '/b.png', width: 40, height: 30 },
    ])
  })
})

