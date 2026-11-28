# Follow-ups deferred from reviews

Minor findings a review raised and the build did not act on. Each is a candidate for phase 5 (quality pass) unless noted.

## Phase 1 review (2026-11-28)

- M3 loaders do not validate `locale` themselves (unreachable since dynamicParams=false on [locale]; add hasLocale check in resolveContentFile)
- M4 social images live under app/[locale]/ so the English og:image URL 307s before serving
- M5 NEXT_LOCALE is a session cookie; the language choice is forgotten when the browser closes
- M7 frontmatter validation is partial (missing year defaults to current year; slug format, duplicate slugs unchecked; zod available)
- M8 getProjectBySlug runs twice per page (metadata + page); wrap in React cache
- M9 duplication (two [slug]/page.tsx twins, SECTION map in three files, PREFIXES hardcoded in next.config.ts, 'en' literals in lib/mdx.ts)
- M10 LocaleSwitch drops the query string and hash
- M12 SITE_URL uses ?? so an empty env value gives an empty origin; confirm NEXT_PUBLIC_SITE_URL on Vercel is https://ikrar.dev or unset
- M13 next-intl also sends Link rel=alternate headers (two hreflang sources); consider alternateLinks: false
- M14 structured data: alumniOf for a current student; JSON not <-escaped (static today)

## Rulings made during phase 1

- Setup: Ruling: no separate worktree; work on branch redesign-2026 in the main checkout — owner asked for a new branch and approved inline execution there — cost if wrong: main checkout is occupied by this branch until done.
- - T6 getFileNameAliases -> T7 next.config.ts redirects: risk — next.config.ts cannot safely import lib/mdx.ts (alias + MDX/React imports). Ruling: put alias discovery in lib/content/paths.ts using only fs + gray-matter, imported by relative path from next.config.ts — spec only requires old URLs to redirect — cost if wrong: one extra helper to move.
- Task 1: Ruling: @types/node raised to 24 here instead of Task 2 — vitest 5 requires >=22 as a peer — cost if wrong: none, Task 2 pins the same major.
- Task 1: Ruling: app/api/contact/route.ts touched (catch any -> unknown) although the plan lists it as untouched — lint must exit 0 and behaviour is the same — cost if wrong: none; the route is hardened in phase 2.
- Task 1: Ruling: vitest config is vitest.config.mts, not .ts — avoids Vite's CommonJS-config warning — cost if wrong: none.
- Task 1: Ruling: after any dependency change, regenerate node_modules and package-lock.json from scratch and check the lock lists native bindings for darwin-arm64 and linux-x64-gnu — incremental npm operations drop optional native packages (npm bug 4828), which broke vitest locally and would break Tailwind 4 on Vercel — cost if wrong: versions float within their semver ranges on each regeneration.
- Task 1: Ruling: dropped the tag/year/range filters from lib/projects.ts and lib/shots.ts, and deleted lib/utils.ts and lib/seo.ts — no caller is left after the old pages went, and untested dead code kept coverage at 44% against the 80% floor — cost if wrong: phase 2 re-adds a filter or the cn helper with a test (Task 8 recreates lib/seo.ts anyway).
- Task 2: Ruling: ESLint 9, not 10 — the plugins nested in eslint-config-next 16.4.6 (import, jsx-a11y, react) declare peers up to ESLint 9, so npm ls reports eslint 10 as invalid; the spec says stay one major behind when a tool lacks support — cost if wrong: one later bump.
- Task 3: Ruling: 404 and fallback copy changed after a ux-writing pass — notFound.body 'This page doesn't exist or has moved.' / 'Halaman ini tidak ada atau sudah dipindahkan.', notFound.home 'Go to the home page' / 'Ke halaman utama', fallback.notice 'This case study isn't translated yet. You're reading the English version.' / 'Studi kasus ini belum diterjemahkan. Anda sedang membaca versi bahasa Inggris.' — plan's wording blamed the address and gave a vague action — cost if wrong: copy only.
- Task 3: Ruling: tests/e2e/locale.spec.ts was not run red before the implementation (only the unit tests were) — the routes it exercises did not exist, and a red run costs a full build — cost if wrong: an e2e assertion that can never fail goes unnoticed; from Task 5 on, e2e specs are run red first.
- Task 6: Ruling: in lib/content/paths.ts the root is an optional LAST parameter (listContentFiles(kind, root?), resolveContentFile(locale, kind, file, root?)), not the first as the plan's Interfaces block says; also added loadProjectIndex, readFrontmatter, contentLabel and ContentFrontmatterError — production calls then build paths as path.join(process.cwd(), 'content', ...) which Turbopack can scope, and a file without title/summary now fails the build instead of being skipped with a console warning — cost if wrong: Tasks 7 and 8 must use these signatures (they do; read this line).
- Task 7: finding + Ruling: switching ID -> EN through next-intl's Link (or its router) left the address bar on /en when / had been visited before (client router does not apply the server redirect to a cached route). LocaleSwitch is now a plain <a href='/<locale>/...'> so the browser makes a full request and the server sets the cookie and redirects — cost if wrong: language switches reload the page instead of soft-navigating.
- Final: Ruling: unknown addresses now get one static, bilingual 404 document (app/global-not-found.tsx, experimental.globalNotFound, dynamicParams = false, catch-all route removed) instead of a 404 in the visitor's language rendered on demand — the on-demand 404 was blank without JavaScript and cached per URL without bound; a static page cannot know the language, so it shows English then Indonesian — cost if wrong: relies on an experimental Next.js flag; fallback is to restore app/[locale]/[...rest]/page.tsx.
- Final: Ruling: /ID redirects to /id (next-intl matches prefixes case-insensitively) rather than 404 as the plan's Review Focus 1 said — a visitor who mistypes the case lands on the page they meant — cost if wrong: none.
- Final: Ruling: public/robots.txt deleted; app/robots.ts is the one source (it follows the site address). The static file's Crawl-delay: 1 is dropped — it shadowed the route and Google ignores Crawl-delay — cost if wrong: one line to add to robots.ts.
