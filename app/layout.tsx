// The real document shell lives in app/[locale]/layout.tsx so that <html lang>
// can follow the active language. This root layout only passes children through.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children
}
