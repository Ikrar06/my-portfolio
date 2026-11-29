import { describe, expect, it } from 'vitest'
import { studyStructuredData } from '@/lib/seo-study'
import { getProjectBySlug } from '@/lib/projects'
import { SITE_URL } from '@/lib/seo'

describe('what a case study tells a search engine about itself', () => {
  it('names the work, its author, its language and where it sits in the site', async () => {
    const study = await getProjectBySlug('id', 'sulo')
    const data = studyStructuredData(study!.meta, 'project', 'id', { index: 'Semua karya' })
    const [work, crumbs] = data['@graph']
    expect(work).toMatchObject({
      '@type': 'CreativeWork',
      name: study!.meta.title,
      url: `${SITE_URL}/id/project/sulo`,
      inLanguage: 'id',
      dateCreated: '2026',
      author: { '@type': 'Person', name: 'Ikrar Gempur Tirani', url: SITE_URL },
    })
    expect(work.description).toBe(study!.meta.summary)
    expect(work.keywords).toContain('TypeScript')
    expect(crumbs['@type']).toBe('BreadcrumbList')
    expect(crumbs.itemListElement.map((item: { name: string; item: string }) => [item.name, item.item])).toEqual([
      ['Ikrar Gempur Tirani', `${SITE_URL}/id`],
      ['Semua karya', `${SITE_URL}/id/project`],
      [study!.meta.title, `${SITE_URL}/id/project/sulo`],
    ])
  })

  it('says the language the text is actually in when a study falls back to English', async () => {
    const study = await getProjectBySlug('en', 'sulo')
    const data = studyStructuredData({ ...study!.meta, locale: 'en', isFallback: true }, 'project', 'id', { index: 'Semua karya' })
    expect(data['@graph'][0].inLanguage).toBe('en')
  })

  it('cannot break out of its script element', async () => {
    const study = await getProjectBySlug('en', 'sulo')
    const { studyStructuredDataJson } = await import('@/lib/seo-study')
    const json = studyStructuredDataJson({ ...study!.meta, title: 'A </script><script>alert(1)</script> title' }, 'project', 'en', { index: 'All work' })
    expect(json).not.toContain('</script')
    expect(JSON.parse(json)['@graph'][0].name).toBe('A </script><script>alert(1)</script> title')
  })
})
