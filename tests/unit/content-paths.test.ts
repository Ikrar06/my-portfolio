import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  ContentOrphanError,
  getFileNameAliases,
  listContentFiles,
  loadProjectIndex,
  resolveContentFile,
} from '@/lib/content/paths'

const doc = (slug: string) => `---\ntitle: "T"\nslug: "${slug}"\nsummary: "S"\n---\nBody\n`

let root: string

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'content-paths-'))
  for (const dir of ['en/projects', 'en/design', 'en/shots', 'id/projects', 'id/design', 'id/shots']) {
    await fs.mkdir(path.join(root, dir), { recursive: true })
  }
  await fs.writeFile(path.join(root, 'en/projects/a.mdx'), doc('alpha-project'))
  await fs.writeFile(path.join(root, 'en/projects/b.mdx'), doc('b'))
  await fs.writeFile(path.join(root, 'en/projects/.gitkeep'), '')
  await fs.writeFile(path.join(root, 'en/design/c.mdx'), doc('c'))
  await fs.writeFile(path.join(root, 'id/projects/a.mdx'), doc('alpha-project'))
})

afterAll(async () => {
  await fs.rm(root, { recursive: true, force: true })
})

describe('listContentFiles', () => {
  it('lists MDX files from English, sorted', async () => {
    expect(await listContentFiles('projects', root)).toEqual(['a.mdx', 'b.mdx'])
  })

  it('returns an empty list for an empty kind', async () => {
    expect(await listContentFiles('shots', root)).toEqual([])
  })
})

describe('resolveContentFile', () => {
  it('uses the translation when it exists', async () => {
    const resolved = await resolveContentFile('id', 'projects', 'a.mdx', root)
    expect(resolved.path).toBe(path.join(root, 'id/projects/a.mdx'))
    expect(resolved.isFallback).toBe(false)
  })

  it('falls back to English per file', async () => {
    const resolved = await resolveContentFile('id', 'projects', 'b.mdx', root)
    expect(resolved.path).toBe(path.join(root, 'en/projects/b.mdx'))
    expect(resolved.isFallback).toBe(true)
  })

  it('never falls back for English', async () => {
    const resolved = await resolveContentFile('en', 'projects', 'a.mdx', root)
    expect(resolved.path).toBe(path.join(root, 'en/projects/a.mdx'))
    expect(resolved.isFallback).toBe(false)
  })

  it('rejects a file that does not exist in English', async () => {
    await expect(resolveContentFile('id', 'projects', 'zzz.mdx', root)).rejects.toThrow(/zzz\.mdx/)
  })

  it.each(['../../package.json', '../projects/a.mdx', 'a.txt', 'sub/a.mdx', ''])(
    'rejects the unsafe file name %j',
    async (file) => {
      await expect(resolveContentFile('en', 'projects', file, root)).rejects.toThrow(RangeError)
    },
  )
})

describe('loadProjectIndex', () => {
  it('lists projects and design work with their slugs of record', async () => {
    expect(await loadProjectIndex(root)).toEqual([
      { kind: 'projects', file: 'a.mdx', slug: 'alpha-project' },
      { kind: 'projects', file: 'b.mdx', slug: 'b' },
      { kind: 'design', file: 'c.mdx', slug: 'c' },
    ])
  })
})

describe('getFileNameAliases', () => {
  it('reports files whose name differs from their slug', async () => {
    expect(await getFileNameAliases(root)).toEqual([
      { kind: 'projects', alias: 'a', slug: 'alpha-project' },
    ])
  })

  it('finds the real aliases, including nyc311', async () => {
    const aliases = await getFileNameAliases()
    expect(aliases).toContainEqual({ kind: 'projects', alias: 'nyc311', slug: 'nyc-311-data-mining' })
    expect(aliases.every((a) => a.alias !== a.slug)).toBe(true)
  })
})

describe('orphan translations', () => {
  it('fails loudly for a translation with no English original', async () => {
    const orphan = path.join(root, 'id/projects/misnamed.mdx')
    await fs.writeFile(orphan, doc('misnamed'))
    await expect(loadProjectIndex(root)).rejects.toThrow(ContentOrphanError)
    await expect(loadProjectIndex(root)).rejects.toThrow(/id\/projects\/misnamed\.mdx/)
    await expect(listContentFiles('projects', root)).rejects.toThrow(ContentOrphanError)
    await fs.rm(orphan)
  })

  it('accepts translations that match an English file', async () => {
    await expect(listContentFiles('projects', root)).resolves.toEqual(['a.mdx', 'b.mdx'])
  })
})
