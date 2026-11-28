import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StructuredData } from '@/components/structured-data'
import { NAME, PROFILES } from '@/data/profile'

const data = () => {
  const html = renderToStaticMarkup(<StructuredData />)
  const json = html.replace(/^<script type="application\/ld\+json">/, '').replace(/<\/script>$/, '')
  return JSON.parse(json) as { '@type': string; name: string; sameAs: string[] }
}

describe('StructuredData', () => {
  it('describes one person by name', () => {
    expect(data()['@type']).toBe('Person')
    expect(data().name).toBe(NAME)
  })

  it('claims exactly the profiles the page links to', () => {
    expect(data().sameAs).toEqual(PROFILES.map((profile) => profile.href))
  })
})
