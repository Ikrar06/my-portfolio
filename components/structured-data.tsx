import { PROFILES } from '@/data/profile'
import { SITE_NAME, SITE_URL } from '@/lib/seo'

const PERSON = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: SITE_NAME,
  url: SITE_URL,
  jobTitle: 'AI Engineer',
  alumniOf: {
    '@type': 'CollegeOrUniversity',
    name: 'Hasanuddin University',
    sameAs: 'https://www.unhas.ac.id/',
  },
  knowsAbout: [
    'Retrieval-Augmented Generation',
    'Natural Language Processing',
    'Machine Learning',
    'LLM serving',
    'Data Science',
  ],
  sameAs: PROFILES.map((profile) => profile.href),
}

/** Who the site is about, for search engines. Static; contains no user input. */
export function StructuredData() {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }} />
}
