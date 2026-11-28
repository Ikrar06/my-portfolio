import { notFound } from 'next/navigation'

// Any path no other route claims ends here, so the 404 page is rendered inside
// the locale layout and speaks the visitor's language.
export default function CatchAll() {
  notFound()
}
