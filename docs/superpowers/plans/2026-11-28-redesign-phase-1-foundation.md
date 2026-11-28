# Portfolio Redesign, Phase 1: Foundation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the old interface with a clean, strict, tested base: current framework versions, design tokens for two themes, Geist type, English and Indonesian routing, locale-aware content loading, a bare site shell, and every public URL still answering.

**Architecture:** The old pages and components are deleted; the MDX content, the content loaders, the contact API and the SEO routes are kept. Everything user-facing moves under `app/[locale]/`. Colour lives in CSS variables with dark as the base and a `.light` override, so pages need no per-theme classes. Content is read from `content/<locale>/…` with a per-file fallback to English.

**Tech Stack:** Next.js 16.4.6 (App Router), React 19.3.1, TypeScript 6.0.3, Tailwind CSS 4.3.5, next-intl 4.16.2, next-themes 0.4.6, geist 1.9.2, next-mdx-remote 6, Vitest 5, Playwright 1.65, ESLint 10.

**Spec:** `docs/superpowers/specs/2026-11-28-portfolio-redesign-design.md`

**This plan is phase 1 of 5.** The spec's order of work (section 9) is five phases that each ship working software, so each gets its own plan, written when the phase before it is done. Not in this plan: landing sections, the dither pipeline, the theme wipe transition, the case-study template, the contact form and API hardening, new case studies, translation, image recompression, performance budgets.

## Global Constraints

- Work on branch `redesign-2026`. Commit locally; do not push or merge.
- Commit messages: `<type>: <description>` with types feat, fix, refactor, docs, test, chore, perf, ci. No attribution lines.
- Never write "UniAI" anywhere. The work is "the RAG assistant at Pokja AI, LTDKA Universitas Hasanuddin".
- GPA is 3.93. Facts in spec section 6 override the CV PDF and the old site.
- English is the default locale with no URL prefix; Indonesian lives under `/id`.
- Dark is the base theme; the device preference decides on a first visit.
- WCAG 2.2 AA contrast in both themes. Motion respects `prefers-reduced-motion`.
- No content may be invisible until JavaScript runs or the user scrolls.
- Existing public URLs keep answering or redirect permanently.
- No gradients, glow or glass. No blue-on-black.
- Files under 800 lines, functions under 50 lines, no mutation of inputs, validation at system boundaries.
- Write the test first. Coverage of `lib/**` and `components/**` stays at or above 80%.
- `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` must all exit 0 at the end of every task.
- Version pins: TypeScript stays on 6.0.x because `typescript-eslint` 8 requires `<6.1.0`.

## Review Focus

1. An unknown locale prefix (`/fr`, `/ID`) returns 404, not a crash and not a silent English page. → Task 3.
2. An Indonesian URL for a case study with no translation shows the English body with a visible notice, not a 404. → Task 7.
3. Old URLs with a query string or trailing slash (`/about?ref=cv`, `/shots/`) still redirect, and the query string survives. → Task 7.
4. With JavaScript disabled, every heading and paragraph is readable and the page is dark. → Task 7.
5. A translated file whose `slug` differs from its English original fails the build with a message naming the file. → Task 6.

---

## File structure after this phase

```
app/
  [locale]/layout.tsx            html, fonts, providers, nav, footer
  [locale]/page.tsx              landing skeleton (anchors only)
  [locale]/not-found.tsx
  [locale]/[...rest]/page.tsx    localized 404 for unknown paths
  [locale]/project/page.tsx      plain index
  [locale]/project/[slug]/page.tsx
  [locale]/design/page.tsx
  [locale]/design/[slug]/page.tsx
  api/contact/route.ts           untouched
  fonts.ts  robots.ts  sitemap.ts  opengraph-image.tsx  twitter-image.tsx
components/
  site/nav.tsx  site/footer.tsx  site/skip-link.tsx
  theme/theme-provider.tsx  theme/theme-toggle.tsx
  locale-switch.tsx  structured-data.tsx
content/
  en/projects/*.mdx  en/design/*.mdx  en/shots/*.mdx
  id/projects/  id/design/  id/shots/          (empty for now)
i18n/routing.ts  i18n/request.ts  i18n/navigation.ts
lib/
  content/paths.ts               locale + fallback resolution
  design/contrast.ts             WCAG contrast ratio
  mdx.ts  projects.ts  shots.ts  seo.ts  utils.ts
messages/en.json  messages/id.json
styles/globals.css  styles/tokens.css
tests/unit/*.test.ts(x)  tests/e2e/*.spec.ts
proxy.ts  next.config.ts  vitest.config.ts  playwright.config.ts
```

---

### Task 1: Strip the old interface and make the build strict

**Files:**
- Delete: `app/(marketing)/`, `app/design/`, `app/project/`, `app/shots/`, `app/maintenance/`, `app/page.module.css`, `middleware.ts`, `.eslintrc.json`, `lib/projects-helpers.ts`, and everything in `components/` except `components/structured-data.tsx`
- Modify: `app/layout.tsx`, `next.config.ts`, `package.json`, `lib/mdx.ts`, `lib/projects.ts`, `styles/globals.css`
- Create: `app/page.tsx`, `vitest.config.ts`, `tests/unit/content.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: scripts `typecheck` (`tsc --noEmit`), `lint` (`eslint .`), `test` (`vitest run --coverage`), `test:e2e` (`playwright test`). Loaders unchanged for now: `getCodingProjects()`, `getDesignProjects()`, `getAllProjects()` from `@/lib/projects`; `getAllShots()` from `@/lib/shots`.

- [ ] **Step 1: Install the unit-test tools**

Run: `npm i -D vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event`

- [ ] **Step 2: Create `vitest.config.ts`**

Node environment by default (component tests opt into jsdom with a `// @vitest-environment jsdom` docblock), alias `@` to the repository root, include `tests/unit/**/*.test.{ts,tsx}`, coverage provider v8 over `lib/**` and `components/**` with thresholds of 80 for lines, functions, branches and statements.

- [ ] **Step 3: Write the failing test `tests/unit/content.test.ts`**

```ts
import { describe, expect, it } from 'vitest'
import { getCodingProjects, getDesignProjects } from '@/lib/projects'
import { getAllShots } from '@/lib/shots'

describe('content loaders', () => {
  it('loads the 9 engineering projects with unique slugs', async () => {
    const projects = await getCodingProjects()
    expect(projects).toHaveLength(9)
    expect(new Set(projects.map((p) => p.slug)).size).toBe(9)
    expect(projects.every((p) => p.projectType === 'coding')).toBe(true)
  })
  it('loads the 6 design projects', async () => {
    const projects = await getDesignProjects()
    expect(projects).toHaveLength(6)
    expect(projects.every((p) => p.projectType === 'design')).toBe(true)
  })
  it('gives every project a title, slug and summary', async () => {
    const all = [...(await getCodingProjects()), ...(await getDesignProjects())]
    for (const p of all) {
      expect(p.title, p.file).not.toBe('')
      expect(p.slug, p.file).not.toBe('')
      expect(p.summary, p.file).not.toBe('')
    }
  })
  it('loads the 8 shots', async () => {
    expect(await getAllShots()).toHaveLength(8)
  })
})
```

- [ ] **Step 4: Run it**

Run: `npm test`
Expected: the suite runs. If a test fails, the cause is the loader, not the harness; fix the loader in step 6.

- [ ] **Step 5: Delete the files listed above and remove their dependencies**

Run: `npm rm gsap ogl framer-motion tailwindcss-animate react-hook-form @hookform/resolvers @radix-ui/react-label @radix-ui/react-separator @radix-ui/react-slot class-variance-authority lucide-react`

Keep `resend`, `zod`, `clsx`, `tailwind-merge`, `gray-matter`, `next-mdx-remote`, `@vercel/analytics`, `@vercel/speed-insights`.

- [ ] **Step 6: Make what remains compile and lint**

- `app/layout.tsx`: a minimal `<html lang="en"><body>` that renders children; keep the Google verification meta tag, `Analytics` and `SpeedInsights`. No nav, no footer, no fonts yet.
- `app/page.tsx`: one `<h1>Ikrar Gempur Tirani</h1>`.
- `styles/globals.css`: reduce to the three `@tailwind` directives. Tokens come in Task 4.
- `tailwind.config.ts`: remove the `tailwindcss-animate` plugin line, since the package is gone. The file itself is deleted in Task 4.
- `next.config.ts`: remove `eslint.ignoreDuringBuilds`, `typescript.ignoreBuildErrors`, `output`, `serverExternalPackages`, `experimental`, and the empty `images` block.
- `lib/mdx.ts`: fix the missing `projectType` at line 491 by deriving it from the directory the file was found in. Delete every export that no longer has a caller.
- `lib/projects.ts`: replace the `any` cast in `isFeatured` with the typed `featured` field.

- [ ] **Step 7: Verify**

Run: `npm run typecheck && npm run lint && npm test && npm run build`
Expected: all four exit 0; 4 tests pass.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "refactor: strip the old interface and enforce type and lint checks"
```

---

### Task 2: Upgrade the framework and tooling

**Files:**
- Modify: `package.json`, `package-lock.json`, `eslint.config.mjs`, `tsconfig.json`, `next.config.ts`

**Interfaces:**
- Consumes: the four scripts from Task 1.
- Produces: the versions in the Tech Stack line. `engines.node` is `>=24`.

- [ ] **Step 1: Upgrade the core packages**

Run: `npm i next@16.4.6 react@19.3.1 react-dom@19.3.1 next-mdx-remote@6 zod@4 resend@latest clsx@latest tailwind-merge@latest @vercel/analytics@latest @vercel/speed-insights@latest`
Run: `npm i -D typescript@6.0.3 eslint@10 eslint-config-next@16.4.6 @types/react@19 @types/react-dom@19 @types/node@24`

Tailwind stays on 3 until Task 4.

- [ ] **Step 2: Read the upgrade guide that ships with the installed version**

Read the version 16 upgrade page under `node_modules/next/dist/docs/`. Apply only the changes it requires for the files that still exist. Preview any codemod with its dry-run flag on `app/` before applying it.

- [ ] **Step 3: Update the ESLint config**

`eslint.config.mjs` uses the flat config exported by `eslint-config-next` 16 (core-web-vitals and typescript), and ignores `.next/`, `node_modules/`, `coverage/`, `playwright-report/`, `test-results/`.

- [ ] **Step 4: Verify**

Run: `npm run typecheck && npm run lint && npm test && npm run build`
Expected: all four exit 0. `npm ls next react typescript eslint` shows the pinned versions with no `invalid` or `UNMET` lines.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: upgrade to Next.js 16.4, React 19.3, TypeScript 6 and ESLint 10"
```

---

### Task 3: Locale routing and messages

**Files:**
- Create: `i18n/routing.ts`, `i18n/request.ts`, `i18n/navigation.ts`, `proxy.ts`, `messages/en.json`, `messages/id.json`, `app/[locale]/layout.tsx`, `app/[locale]/page.tsx`, `app/[locale]/not-found.tsx`, `app/[locale]/[...rest]/page.tsx`, `components/locale-switch.tsx`, `playwright.config.ts`, `tests/unit/messages.test.ts`, `tests/unit/locale-switch.test.tsx`, `tests/e2e/locale.spec.ts`
- Modify: `next.config.ts`, `app/layout.tsx`, `package.json`
- Delete: `app/page.tsx`

**Interfaces:**
- Consumes: nothing from earlier tasks beyond the scripts.
- Produces:
  - `i18n/routing.ts`: `export const routing` from `defineRouting({ locales: ['en', 'id'], defaultLocale: 'en', localePrefix: 'as-needed' })`; `export type Locale = 'en' | 'id'`; `export const locales: readonly Locale[]`.
  - `i18n/navigation.ts`: `Link`, `redirect`, `usePathname`, `useRouter`, `getPathname` from `createNavigation(routing)`.
  - `components/locale-switch.tsx`: `export function LocaleSwitch(): JSX.Element`.
  - Message namespaces: `meta`, `nav`, `locale`, `theme`, `notFound`, `fallback`.

- [ ] **Step 1: Install**

Run: `npm i next-intl@4.16.2` and `npm i -D @playwright/test@1.65 @axe-core/playwright` then `npx playwright install chromium`

- [ ] **Step 2: Write the failing unit test `tests/unit/messages.test.ts`**

```ts
import { describe, expect, it } from 'vitest'
import en from '@/messages/en.json'
import id from '@/messages/id.json'

const keys = (o: object, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${p}${k}.`) : [`${p}${k}`])

describe('messages', () => {
  it('has the same keys in both languages', () => {
    expect(keys(id).sort()).toEqual(keys(en).sort())
  })
  it('has no empty strings', () => {
    for (const m of [en, id]) expect(JSON.stringify(m)).not.toMatch(/:""/)
  })
  it('never names the product', () => {
    expect(JSON.stringify([en, id])).not.toMatch(/uniai/i)
  })
})
```

- [ ] **Step 3: Write the message files**

| Key | English | Indonesian |
|---|---|---|
| `meta.title` | Ikrar Gempur Tirani — AI Engineer | Ikrar Gempur Tirani — AI Engineer |
| `meta.description` | AI engineer building retrieval systems, NLP models and the products around them. Informatics Engineering, Hasanuddin University. | AI engineer yang membangun sistem retrieval, model NLP, dan produk di sekitarnya. Teknik Informatika, Universitas Hasanuddin. |
| `nav.skip` | Skip to content | Lompat ke konten |
| `nav.work` | Work | Karya |
| `nav.about` | About | Tentang |
| `nav.contact` | Contact | Kontak |
| `locale.switchTo` | Baca dalam bahasa Indonesia | Read in English |
| `theme.toLight` | Switch to light theme | Ganti ke tema terang |
| `theme.toDark` | Switch to dark theme | Ganti ke tema gelap |
| `notFound.title` | Page not found | Halaman tidak ditemukan |
| `notFound.body` | That address does not lead anywhere on this site. | Alamat itu tidak mengarah ke mana pun di situs ini. |
| `notFound.home` | Back to the start | Kembali ke awal |
| `fallback.notice` | This case study is not available in Indonesian yet. This is the English version. | Studi kasus ini belum tersedia dalam bahasa Indonesia. Yang tampil adalah versi bahasa Inggris. |

`locale.switchTo` is written in the language it switches to, on purpose.

- [ ] **Step 4: Write the failing e2e test `tests/e2e/locale.spec.ts`**

Configure Playwright first: `webServer` runs `npm run build && npm run start -- -p 3100`, `baseURL` `http://localhost:3100`, `locale: 'en-US'`, projects `desktop` (1440×900 chromium) and `mobile` (Pixel 7).

Tests, by name and assertion:
- `serves English at the root`: `/` has `html[lang="en"]`.
- `serves Indonesian under /id`: `/id` has `html[lang="id"]`.
- `drops the prefix for the default locale`: `/en` ends at `/`.
- `rejects unknown locales`: `/fr` and `/ID` respond 404 and show the `notFound.title` text.
- `follows the browser language on a first visit`: a context with `locale: 'id-ID'` opening `/` ends at `/id`.
- `switches language and stays on the same page`: on `/`, activating the switch goes to `/id`; activating it again returns to `/`.
- `remembers an explicit choice`: after switching to English in an `id-ID` context, opening `/` again stays on `/`.

- [ ] **Step 5: Run both to see them fail**

Run: `npm test` and `npm run test:e2e`
Expected: FAIL, modules and routes missing.

- [ ] **Step 6: Implement**

Follow the next-intl 4 App Router setup with i18n routing. Decisions it leaves open:
- The request interceptor file is `proxy.ts` (the Next.js 16 name; confirm against the installed docs). Its matcher skips `/api`, `/_next`, `/_vercel` and any path containing a dot.
- `app/[locale]/layout.tsx` owns `<html lang>`; `app/layout.tsx` becomes a pass-through that returns `children`. It exports `generateStaticParams` over `locales` and calls `setRequestLocale`.
- `LocaleSwitch` is a `Link` from `i18n/navigation` to the current pathname with the other locale. It carries `hrefLang` and `lang` for the target language, shows `EN` or `ID`, and uses `locale.switchTo` as its accessible name.

Also write `tests/unit/locale-switch.test.tsx` (jsdom): rendered under English it links to the Indonesian path and has `hreflang="id"`; under Indonesian it links to the English path.

- [ ] **Step 7: Verify**

Run: `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e`
Expected: all exit 0.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add English and Indonesian routing with next-intl"
```

---

### Task 4: Design tokens, type and Tailwind 4

**Files:**
- Create: `styles/tokens.css`, `lib/design/contrast.ts`, `app/fonts.ts`, `postcss.config.mjs`, `tests/unit/contrast.test.ts`, `tests/unit/tokens.test.ts`
- Modify: `styles/globals.css`, `app/[locale]/layout.tsx`, `package.json`
- Delete: `tailwind.config.ts`, `postcss.config.js`, `components.json`

**Interfaces:**
- Consumes: `app/[locale]/layout.tsx` from Task 3.
- Produces:
  - `lib/design/contrast.ts`: `export function contrastRatio(hexA: string, hexB: string): number` (WCAG 2.x relative luminance; accepts `#RRGGBB`; throws `RangeError` on anything else).
  - CSS variables `--bg --surface --line --fg --muted --subtle --accent --accent-ink --on-accent`.
  - Tailwind colour utilities named after them: `bg-bg`, `bg-surface`, `border-line`, `text-fg`, `text-muted`, `text-subtle`, `bg-accent`, `text-accent-ink`, `text-on-accent`.
  - Font utilities `font-sans`, `font-mono`, `font-pixel`.

- [ ] **Step 1: Write the failing test `tests/unit/contrast.test.ts`**

```ts
import { describe, expect, it } from 'vitest'
import { contrastRatio } from '@/lib/design/contrast'

describe('contrastRatio', () => {
  it('is 21 for black on white', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1)
  })
  it('is 1 for identical colours', () => {
    expect(contrastRatio('#C6F54A', '#C6F54A')).toBeCloseTo(1, 5)
  })
  it('does not depend on argument order', () => {
    expect(contrastRatio('#0A0A0A', '#EDEDEA')).toBe(contrastRatio('#EDEDEA', '#0A0A0A'))
  })
  it('rejects malformed input', () => {
    for (const bad of ['', 'red', '#FFF', '#GGGGGG']) {
      expect(() => contrastRatio(bad, '#000000')).toThrow(RangeError)
    }
  })
})
```

- [ ] **Step 2: Write the failing test `tests/unit/tokens.test.ts`**

It reads `styles/tokens.css`, extracts the declarations of the `:root` block (dark) and the `.light` block into two records, and asserts:
- both blocks define exactly the nine variables listed above;
- in each theme, `fg`, `muted`, `subtle` and `accent-ink` each reach 4.5 against both `bg` and `surface`;
- in each theme, `on-accent` reaches 4.5 against `accent`;
- `accent` has the same value in both themes.

- [ ] **Step 3: Run to see both fail**

Run: `npm test`
Expected: FAIL, `contrast.ts` and `tokens.css` missing.

- [ ] **Step 4: Implement `contrastRatio` and the tokens**

`styles/tokens.css`, exact values:

| Variable | `:root` (dark) | `.light` |
|---|---|---|
| `--bg` | `#0A0A0A` | `#F6F5F0` |
| `--surface` | `#141414` | `#ECEBE5` |
| `--line` | `#2A2A2A` | `#D5D4CD` |
| `--fg` | `#EDEDEA` | `#0B0B0C` |
| `--muted` | `#A3A39E` | `#55554F` |
| `--subtle` | `#8A8A85` | `#64645E` |
| `--accent` | `#C6F54A` | `#C6F54A` |
| `--accent-ink` | `#C6F54A` | `#3F6B00` |
| `--on-accent` | `#0B0B0C` | `#0B0B0C` |

`--accent` is a fill only. Text and thin strokes in the accent colour use `--accent-ink`. `--line` is decorative and is exempt from contrast rules; anything that must be seen to operate a control uses `--subtle` or stronger.

- [ ] **Step 5: Move to Tailwind 4**

Run: `npm i -D tailwindcss@4.3.5 @tailwindcss/postcss@4.3.5 @tailwindcss/typography@latest` and `npm rm autoprefixer postcss`

`styles/globals.css`: `@import "tailwindcss"`, `@import "./tokens.css"`, `@plugin "@tailwindcss/typography"`, a `@custom-variant light` matching `.light` and its descendants, and an `@theme inline` block mapping each `--color-*` to its variable and `--font-sans`, `--font-mono`, `--font-pixel` to the font variables. Base rules: `body` uses `bg-bg text-fg font-sans antialiased`; `::selection` is `--accent` with `--on-accent`; a `prefers-reduced-motion: reduce` block that removes animation and transition durations.

- [ ] **Step 6: Add the fonts**

Run: `npm i geist@1.9.2`

`app/fonts.ts` re-exports Geist Sans, Geist Mono and the square Geist Pixel face. Take the export names and CSS variable names from `node_modules/geist/dist/sans.d.ts`, `mono.d.ts` and `pixel.d.ts`. `app/[locale]/layout.tsx` puts the three variable classes on `<html>`. Remove the Poppins `@import` if any trace of it remains.

- [ ] **Step 7: Verify**

Run: `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e`
Expected: all exit 0. `grep -ri poppins app styles components` prints nothing.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add two-theme design tokens, Geist type and Tailwind 4"
```

---

### Task 5: Theme switching

**Files:**
- Create: `components/theme/theme-provider.tsx`, `components/theme/theme-toggle.tsx`, `tests/unit/theme-toggle.test.tsx`, `tests/e2e/theme.spec.ts`
- Modify: `app/[locale]/layout.tsx`, `app/[locale]/page.tsx`

**Interfaces:**
- Consumes: tokens from Task 4; `theme.toLight` and `theme.toDark` messages from Task 3.
- Produces: `export function ThemeProvider(props: { children: React.ReactNode }): JSX.Element`; `export function ThemeToggle(): JSX.Element`.

- [ ] **Step 1: Install**

Run: `npm i next-themes@0.4.6`

- [ ] **Step 2: Write the failing unit test `tests/unit/theme-toggle.test.tsx`** (jsdom, `next-themes` mocked)

- `offers the light theme while dark is active`: with `resolvedTheme: 'dark'` the button's accessible name is the `theme.toLight` text, and clicking it calls `setTheme('light')`.
- `offers the dark theme while light is active`: the mirror case.
- `renders a button before the theme is known`: with `resolvedTheme: undefined` a button is still in the document and is disabled.

- [ ] **Step 3: Write the failing e2e test `tests/e2e/theme.spec.ts`**

- `is dark for a device that prefers dark`: `colorScheme: 'dark'`, `html` does not have class `light`, and the computed body background is `rgb(10, 10, 10)`.
- `is light for a device that prefers light`: `colorScheme: 'light'`, `html` has class `light`, body background is `rgb(246, 245, 240)`.
- `keeps an explicit choice across a reload`: prefer dark, activate the toggle, reload, still light.
- `has no serious accessibility violations in either theme`: an axe scan of `/` in each theme reports no `serious` or `critical` violations.

- [ ] **Step 4: Run to see them fail**

Run: `npm test` and `npm run test:e2e`
Expected: FAIL, components missing.

- [ ] **Step 5: Implement**

`ThemeProvider` wraps `next-themes` with `attribute="class"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`, and `themes={['light', 'dark']}`. `<html>` gets `suppressHydrationWarning`. `ThemeToggle` is a client component: a `<button type="button">` with the localized accessible name and a 44×44 px minimum hit area. Place it on the stub landing page for now; Task 7 moves it into the nav.

- [ ] **Step 6: Verify**

Run: `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e`
Expected: all exit 0.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add light and dark theme switching"
```

---

### Task 6: Locale-aware content loading

**Files:**
- Move: `content/coding-projects/` → `content/en/projects/`, `content/design-projects/` → `content/en/design/`, `content/shots/` → `content/en/shots/`
- Create: `content/id/projects/.gitkeep`, `content/id/design/.gitkeep`, `content/id/shots/.gitkeep`, `lib/content/paths.ts`, `tests/unit/content-paths.test.ts`
- Modify: `lib/mdx.ts`, `lib/projects.ts`, `lib/shots.ts`, `tests/unit/content.test.ts`

**Interfaces:**
- Consumes: `Locale` from `i18n/routing.ts`.
- Produces:
  - `lib/content/paths.ts`:
    - `export type ContentKind = 'projects' | 'design' | 'shots'`
    - `export function listContentFiles(root: string, kind: ContentKind): Promise<string[]>` — file names in `root/en/<kind>`, sorted; English is the list of record.
    - `export function resolveContentFile(root: string, locale: Locale, kind: ContentKind, file: string): Promise<{ path: string; isFallback: boolean }>`
    - `export class ContentSlugMismatchError extends Error`
  - `ProjectMeta` and `ShotMeta` gain `locale: Locale` (the language of the text actually loaded) and `isFallback: boolean`.
  - `getCodingProjects(locale, options?)`, `getDesignProjects(locale, options?)`, `getAllProjects(locale, options?)`, `getAllShots(locale, options?)`.
  - `getProjectBySlug(locale: Locale, slug: string): Promise<{ meta: ProjectMeta; content: React.ReactElement } | null>` — `null` for an unknown slug. It matches the frontmatter `slug` first, then the file name without extension.
  - `getProjectSlugs(): Promise<string[]>` — frontmatter slugs, from English.
  - `getFileNameAliases(): Promise<Array<{ kind: 'projects' | 'design'; alias: string; slug: string }>>` — every file whose name differs from its slug (for example `nyc311` → `nyc-311-data-mining`).

- [ ] **Step 1: Write the failing test `tests/unit/content-paths.test.ts`**

Build a temporary root with `en/projects/a.mdx`, `en/projects/b.mdx` and `id/projects/a.mdx`.

- `lists files from English`: `listContentFiles(root, 'projects')` is `['a.mdx', 'b.mdx']`.
- `uses the translation when it exists`: `resolveContentFile(root, 'id', 'projects', 'a.mdx')` ends with `id/projects/a.mdx` and `isFallback` is `false`.
- `falls back to English per file`: for `b.mdx` it ends with `en/projects/b.mdx` and `isFallback` is `true`.
- `never falls back for English`: `resolveContentFile(root, 'en', 'projects', 'a.mdx')` has `isFallback: false`.
- `rejects a file that does not exist in English`: `resolveContentFile(root, 'id', 'projects', 'zzz.mdx')` rejects.
- `rejects path traversal`: a `file` of `../../package.json` rejects.

- [ ] **Step 2: Update `tests/unit/content.test.ts`**

Pass `'en'` to every loader call and keep the existing assertions. Add:
- `falls back to English for every Indonesian project today`: `getCodingProjects('id')` has length 9 and every item has `isFallback: true` and `locale: 'en'`.
- `returns null for an unknown slug`: `getProjectBySlug('en', 'does-not-exist')` is `null`.
- `finds a project by file name as well as by slug`: `getProjectBySlug('en', 'nyc311')` and `getProjectBySlug('en', 'nyc-311-data-mining')` both return the same `meta.slug`, `'nyc-311-data-mining'`.
- `fails loudly when a translation changes the slug` (Review Focus 5): with a temporary root where `id/projects/a.mdx` has a different `slug` from `en/projects/a.mdx`, loading rejects with `ContentSlugMismatchError` whose message contains `id/projects/a.mdx`.

To make the last test possible, the loaders read their root from an optional last parameter that defaults to `path.join(process.cwd(), 'content')`.

- [ ] **Step 3: Run to see them fail**

Run: `npm test`
Expected: FAIL, `lib/content/paths.ts` missing and signatures differ.

- [ ] **Step 4: Move the content and implement**

Use `git mv` for the three directories. Implement `lib/content/paths.ts`, then thread `locale` through `lib/mdx.ts`, `lib/projects.ts` and `lib/shots.ts`. Keep each file under 800 lines; if `lib/mdx.ts` does not fit, split the shots loader into `lib/content/shots.ts`.

- [ ] **Step 5: Verify**

Run: `npm run typecheck && npm run lint && npm test && npm run build`
Expected: all exit 0.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: load content per locale with a per-file English fallback"
```

---

### Task 7: Site shell, route skeleton and redirects

**Files:**
- Create: `components/site/nav.tsx`, `components/site/footer.tsx`, `components/site/skip-link.tsx`, `app/[locale]/project/page.tsx`, `app/[locale]/project/[slug]/page.tsx`, `app/[locale]/design/page.tsx`, `app/[locale]/design/[slug]/page.tsx`, `tests/unit/nav.test.tsx`, `tests/e2e/routes.spec.ts`
- Modify: `app/[locale]/layout.tsx`, `app/[locale]/page.tsx`, `next.config.ts`

**Interfaces:**
- Consumes: `LocaleSwitch` (Task 3), `ThemeToggle` (Task 5), the loaders and `getFileNameAliases` (Task 6), `Link` from `i18n/navigation`.
- Produces: `Nav()`, `Footer()`, `SkipLink()`; landing anchors `#work`, `#about`, `#contact`; `<main id="content">`.

This task builds structure only. Pages are plain text on the token colours; the designed versions come in phases 2 and 3.

- [ ] **Step 1: Write the failing unit test `tests/unit/nav.test.tsx`** (jsdom)

- `links to the three landing sections`: links named Work, About, Contact point to `/#work`, `/#about`, `/#contact`.
- `contains the language switch and the theme toggle`.
- `is a navigation landmark with a label`.

- [ ] **Step 2: Write the failing e2e test `tests/e2e/routes.spec.ts`**

- `answers every case-study URL in both languages`: for each of the 9 project slugs and 6 design slugs from `getProjectSlugs()`, `/project/<slug>` or `/design/<slug>` and its `/id` twin respond 200 and show the project title in an `h1`.
- `redirects file-name aliases to the canonical slug`: `/project/nyc311` ends at `/project/nyc-311-data-mining` with a 308.
- `redirects the retired pages`: `/about` → `/#about`, `/contact` → `/#contact`, `/shots` → `/design`, and `/id/about` → `/id#about`, `/id/contact` → `/id#contact`, `/id/shots` → `/id/design`.
- `keeps the query string and tolerates a trailing slash` (Review Focus 3): `/about?ref=cv` ends at `/?ref=cv#about`; `/shots/` ends at `/design`.
- `shows a localized 404 for an unknown slug`: `/project/nope` and `/id/project/nope` respond 404 with the `notFound.title` text in the right language.
- `marks untranslated case studies` (Review Focus 2): `/id/project/nyc-311-data-mining` responds 200, shows the `fallback.notice` text, and the article element has `lang="en"`.
- `is readable without JavaScript` (Review Focus 4): in a context with `javaScriptEnabled: false`, `/` and `/project/nyc-311-data-mining` show a visible `h1`, the body background is `rgb(10, 10, 10)`, and no element inside `main` has computed `opacity: 0` or `visibility: hidden`.
- `lets a keyboard user skip the nav`: the first Tab focuses the skip link and Enter moves focus into `#content`.
- `has no serious accessibility violations`: axe on `/`, `/project` and one case study, in both languages.

- [ ] **Step 3: Run to see them fail**

Run: `npm test` and `npm run test:e2e`
Expected: FAIL, routes missing.

- [ ] **Step 4: Implement**

- `layout.tsx`: `SkipLink`, `Nav`, `<main id="content" tabIndex={-1}>`, `Footer`, inside `ThemeProvider` and `NextIntlClientProvider`.
- Landing: one `h1` with the name and three empty sections with the ids above and an `h2` each.
- Index pages: an `h1` and a list of links to each case study, titles from the loader.
- Case-study pages: `generateStaticParams` over both locales and all slugs; `notFound()` when the loader returns `null`; an `<article lang={meta.locale}>` with the `h1`, the summary, the fallback notice when `meta.isFallback` is true, and the compiled MDX in a `prose` wrapper.
- `next.config.ts` `redirects()`: the six retired-page redirects, plus one permanent redirect per entry of `getFileNameAliases()` for each locale prefix.

- [ ] **Step 5: Verify**

Run: `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e`
Expected: all exit 0.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add the site shell, route skeleton and redirects for retired pages"
```

---

### Task 8: Metadata, sitemap and the facts guard

**Files:**
- Modify: `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts`, `app/opengraph-image.tsx`, `app/twitter-image.tsx`, `components/structured-data.tsx`, `app/[locale]/layout.tsx`, the four page files from Task 7
- Create: `tests/unit/seo.test.ts`, `tests/unit/sitemap.test.ts`, `tests/unit/facts-guard.test.ts`

**Interfaces:**
- Consumes: `locales` (Task 3), loaders (Task 6).
- Produces in `lib/seo.ts`:
  - `export const SITE_URL: string` — `NEXT_PUBLIC_SITE_URL` without a trailing slash, default `https://ikrar.dev`.
  - `export function localizedPath(locale: Locale, pathname: string): string` — `/` + `id` → `/id`; `/project/x` + `en` → `/project/x`.
  - `export function alternatesFor(pathname: string): { canonical: string; languages: Record<'en' | 'id' | 'x-default', string> }`

- [ ] **Step 1: Write the failing tests**

`tests/unit/seo.test.ts`:
- `localizedPath('en', '/')` is `/`; `localizedPath('id', '/')` is `/id`; `localizedPath('id', '/project/x')` is `/id/project/x`.
- `alternatesFor('/project/x')` has `languages.en` `https://ikrar.dev/project/x`, `languages.id` `https://ikrar.dev/id/project/x`, and `languages['x-default']` equal to `languages.en`.
- A pathname without a leading slash throws `RangeError`.

`tests/unit/sitemap.test.ts`:
- contains `https://ikrar.dev/` and `https://ikrar.dev/id`;
- contains every project and design slug in both languages;
- contains no URL ending in `/about`, `/contact` or `/shots`;
- every entry has `alternates.languages` with `en` and `id`.

`tests/unit/facts-guard.test.ts`: walks `app`, `components`, `lib`, `messages`, `content` and `data` and fails, naming the file and line, if any text file matches `/uniai/i` or `/GPA[^\n]{0,12}3\.9[12]\b/`.

- [ ] **Step 2: Run to see them fail**

Run: `npm test`
Expected: FAIL. The guard may report content files; correct them in step 3.

- [ ] **Step 3: Implement**

- `generateMetadata` in the layout and each page: title and description from the `meta` messages or the project, `alternates` from `alternatesFor`, Open Graph `locale` of `en_US` or `id_ID`.
- `app/sitemap.ts`: built from `locales`, the two index pages and all slugs.
- `components/structured-data.tsx`: a `Person` object with name, URL, job title "AI Engineer", `alumniOf` Hasanuddin University, and the GitHub and LinkedIn links. No GPA and no employer product name.
- Open Graph and Twitter images: name and "AI Engineer" on `#0A0A0A` with `#EDEDEA` text.
- Fix whatever the guard reports by using the wording in the Global Constraints.

- [ ] **Step 4: Verify the whole phase**

Run: `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e`
Expected: all exit 0; coverage at or above 80% on every measure.

Then check by hand on `npm run start`: `/` and `/id` render, the language switch and theme toggle work, `/about` lands on `/#about`, and view-source of `/project/nyc-311-data-mining` shows `hreflang` links for `en`, `id` and `x-default`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add two-language metadata, sitemap and a guard for confirmed facts"
```
