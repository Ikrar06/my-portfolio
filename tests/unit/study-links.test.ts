import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getProjectBySlug } from '@/lib/mdx'

let root = ''

const write = (slug: string, links: string) => {
  const real = fs.readFileSync(path.join(process.cwd(), 'content/en/projects/sulo.mdx'), 'utf8')
  const frontmatter = real
    .match(/^---\n[\s\S]*?\n---\n/)![0]
    .replace(/^slug: .*$/m, `slug: "${slug}"`)
    .replace(/^(liveUrl|githubUrl|reportUrl): .*\n/gm, '')
    .replace(/\n---\n$/, `\n${links}\n---\n`)
  fs.writeFileSync(path.join(root, `en/projects/${slug}.mdx`), `${frontmatter}\nBody.\n`)
}

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'study-links-'))
  for (const dir of ['en/projects', 'en/design', 'en/shots', 'id/projects', 'id/design', 'id/shots']) fs.mkdirSync(path.join(root, dir), { recursive: true })
})

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

describe('the links of a case study', () => {
  it('keeps a full address as written', async () => {
    write('full', 'liveUrl: "https://example.com/app"')
    expect((await getProjectBySlug('en', 'full', root))!.meta.liveUrl).toBe('https://example.com/app')
  })

  it('completes an address written without its scheme, so it never becomes a link inside this site', async () => {
    write('bare', 'liveUrl: "example.com/app"')
    expect((await getProjectBySlug('en', 'bare', root))!.meta.liveUrl).toBe('https://example.com/app')
  })

  it('stops the build on a link that is not a web address, naming the study and the field', async () => {
    write('bad', 'githubUrl: "javascript:alert(1)"')
    await expect(getProjectBySlug('en', 'bad', root)).rejects.toThrow(/bad[^]*githubUrl/)
  })
})
