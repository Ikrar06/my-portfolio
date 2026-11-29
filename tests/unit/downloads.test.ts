import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDownloads, parseDownloads } from '@/lib/github/downloads'

const asset = (name: string, count: number) => ({ name, download_count: count })

const releases = () => [
  { tag_name: 'v1.1.0', draft: false, assets: [asset('sulo-1.1.0-android.apk', 349), asset('sulo-1.1.0-android.apk.sha256', 1), asset('sulo-1.1.0-ekstensi.zip', 8), asset('sulo-1.1.0-ios.ipa', 68)] },
  { tag_name: 'v1.0.0', draft: false, assets: [asset('sulo-1.0.0-android.apk', 288), asset('sulo-1.0.0-ekstensi.zip', 29), asset('sulo-1.0.0-ekstensi.zip.sha256', 2)] },
  { tag_name: 'v2.0.0-draft', draft: true, assets: [asset('sulo-2.0.0-android.apk', 5)] },
]

const answer = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }))

afterEach(() => vi.restoreAllMocks())

describe('counting the downloads of a project', () => {
  it('adds up each kind of app across the published releases, leaving out checksums and drafts', () => {
    expect(parseDownloads(releases())).toEqual({ total: 742, android: 637, iphone: 68, extension: 37, releases: 2 })
  })

  it('refuses a reply that is not a list of releases', () => {
    expect(() => parseDownloads({ message: 'Not Found' })).toThrow()
  })

  it('has nothing to say about a project with no published release', () => {
    expect(parseDownloads([])).toEqual({ total: 0, android: 0, iphone: 0, extension: 0, releases: 0 })
  })
})

describe('asking GitHub for them', () => {
  it('asks nothing without a token, and nothing for a name that is not a repository', async () => {
    const fetcher = answer(releases())
    expect(await getDownloads('Ikrar06/sulo', {}, fetcher)).toBeNull()
    expect(await getDownloads('../../user', { GITHUB_TOKEN: 'secret-token' }, fetcher)).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('asks for that repository only, and keeps the answer for an hour', async () => {
    const fetcher = answer(releases())
    expect((await getDownloads('Ikrar06/sulo', { GITHUB_TOKEN: 'secret-token' }, fetcher))?.total).toBe(742)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit & { next?: { revalidate?: number } }]
    expect(url).toBe('https://api.github.com/repos/Ikrar06/sulo/releases?per_page=100')
    expect(new Headers(init.headers).get('authorization')).toBe('bearer secret-token')
    expect(init.next?.revalidate).toBe(3_600)
  })

  it('shows nothing, and says why without the token, when GitHub fails', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await getDownloads('Ikrar06/sulo', { GITHUB_TOKEN: 'secret-token' }, answer({ message: 'rate limited' }, 403))).toBeNull()
    expect(logged).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(logged.mock.calls)).not.toContain('secret-token')
  })

  it('shows nothing when nothing has been downloaded yet', async () => {
    expect(await getDownloads('Ikrar06/sulo', { GITHUB_TOKEN: 'secret-token' }, answer([]))).toBeNull()
  })
})
