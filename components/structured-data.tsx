import { SITE_NAME, SITE_URL } from '@/lib/seo'

const PERSON = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: SITE_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/images/foto-ikrar.jpg`,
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
  sameAs: ['https://github.com/Ikrar06', 'https://www.linkedin.com/in/ikrargempurtirani/'],
} as const

/** Who the site is about, for search engines. Static; contains no user input. */
export function StructuredData() {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON) }} />
}
