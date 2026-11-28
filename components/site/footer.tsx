/** Site footer. The designed version arrives with the landing page. */
export function Footer() {
  return (
    <footer className="border-t border-line">
      <p className="mx-auto max-w-5xl px-6 py-8 font-mono text-sm text-muted">
        © {new Date().getFullYear()} Ikrar Gempur Tirani
      </p>
    </footer>
  )
}
