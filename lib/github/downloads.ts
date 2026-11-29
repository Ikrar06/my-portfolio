import { z } from 'zod'

const ONE_HOUR = 3_600
const TIME_LIMIT = 8_000
/** "owner/name", nothing else: the value comes from a content file and goes into a URL. */
const REPOSITORY = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\/[A-Za-z0-9._-]+$/

const releasesSchema = z.array(
  z.object({
    draft: z.boolean().optional(),
    assets: z.array(z.object({ name: z.string(), download_count: z.number().int().nonnegative() })),
  }),
)

/** Which app a release file is, by its extension. Checksums and anything else are not apps. */
const KIND_OF: ReadonlyArray<readonly [RegExp, 'android' | 'iphone' | 'extension']> = [
  [/\.apk$/i, 'android'],
  [/\.ipa$/i, 'iphone'],
  [/\.zip$/i, 'extension'],
]

export type Downloads = {
  total: number
  android: number
  iphone: number
  extension: number
  /** Published releases counted. */
  releases: number
}

/** Adds up GitHub's download counts per kind of app. Throws when the reply is not a list of releases. */
export function parseDownloads(reply: unknown): Downloads {
  const published = releasesSchema.parse(reply).filter((release) => !release.draft)
  const counts = { android: 0, iphone: 0, extension: 0 }
  for (const asset of published.flatMap((release) => release.assets)) {
    const kind = KIND_OF.find(([pattern]) => pattern.test(asset.name))?.[1]
    if (kind) counts[kind] += asset.download_count
  }
  return { total: counts.android + counts.iphone + counts.extension, ...counts, releases: published.length }
}

/**
 * How often a project's release files have been downloaded, as GitHub counts
 * them, kept for an hour. Without a token, for a name that is not a
 * repository, when GitHub fails, or when nothing has been downloaded, there is
 * nothing to show and the page leaves the block out.
 */
export async function getDownloads(repository: string, env: Record<string, string | undefined> = process.env, fetcher: typeof fetch = fetch): Promise<Downloads | null> {
  const token = env.GITHUB_TOKEN?.trim()
  if (!token || !REPOSITORY.test(repository)) return null

  try {
    const response = await fetcher(`https://api.github.com/repos/${repository}/releases?per_page=100`, {
      headers: { authorization: `bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'portfolio' },
      signal: AbortSignal.timeout(TIME_LIMIT),
      next: { revalidate: ONE_HOUR },
    })
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
    const downloads = parseDownloads(await response.json())
    return downloads.total > 0 ? downloads : null
  } catch (error) {
    console.error(`Downloads of ${repository} are not shown:`, error instanceof Error ? error.message : 'unknown error')
    return null
  }
}
