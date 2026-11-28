# Portfolio Redesign, Phase 2a: Hero and Selected Work — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the designed first half of the landing page: the visual system of the drawing sheet, the dither pipeline, the site shell, the hero and the selected-work section, in two languages and two themes, and put it in front of the owner before the rest of the page is built in the same language.

**Architecture:** Dithered images are produced ahead of time by a script and committed, so the page ships static 1-bit PNGs and needs no JavaScript to show them. Everything a visitor reads comes from two places: `messages/*.json` for interface text and `data/profile.ts` for facts about the person. The landing page composes section components; each section is a server component unless it has behaviour.

**Tech Stack:** as phase 1, plus `sharp` (dev only) for the dither script.

**Spec:** `docs/superpowers/specs/2026-11-28-portfolio-redesign-design.md`
**Design contract:** `.impeccable/surfaces/app-locale-page-tsx.md` (read with `impeccable surface-brief read "app/[locale]/page.tsx"`). `PRODUCT.md` holds product truth.

**Phase 2 is split in two.** 2a (this plan) ends with a checkpoint: screenshots to the owner. 2b builds the remaining sections (how I build, experience, about, design and leadership, contact, theme transition) and runs the finish review and DESIGN.md. Splitting here is deliberate: the hero and the work rows set the visual language for everything after them, and the owner asked for a perfect result, so they see it before it is multiplied.

## Global Constraints

- All of phase 1's Global Constraints still hold (`docs/superpowers/plans/2026-11-28-redesign-phase-1-foundation.md`). In particular: never "UniAI", GPA 3.93, no team numbers, no content hidden until JavaScript runs, WCAG 2.2 AA in both themes, tests first, coverage at or above 80%, commit locally only.
- After any dependency change, regenerate `node_modules` and `package-lock.json` from scratch and check the lock lists native packages for `darwin-arm64` and `linux-x64-gnu`.
- Read `.claude/skills/impeccable/reference/craft-floor.md` (in the user-level skill folder `~/.claude/skills/impeccable/`) immediately before the first UI edit of each session.
- From the craft floor, binding here: no eyebrow or kicker above a heading; no section numbers; no big-number metric tiles; display type at most 6rem; letter-spacing no tighter than -0.04em; one authored motion moment, not an entrance on every section; selection, caret, focus ring, scrollbar and underline offset themed from the tokens; numerals in data are tabular.
- Bitmap appears only in: the hero portrait, project covers, figure numbers and the footer wordmark (pixel typeface), the theme transition (2b). Monospace is for data: dates, stack names, figure captions, title-block labels. Not for navigation or body text.
- Corners are square everywhere. No gradients, glow, glass or decorative shadows.
- Interface copy goes through the `ux-writing` skill before it is committed, in both languages.
- No screenshot is faked. A project without one uses a drawn figure or no figure.

## Review Focus

1. A long Indonesian headline or title wraps instead of overflowing or shrinking unreadably at 360px wide. → Task 4 and Task 5.
2. With JavaScript disabled, every dithered image is still visible as a dither, and every link in the work section works. → Task 2 and Task 5.
3. With `prefers-reduced-motion`, the resolve interaction swaps instantly, with no stepping animation. → Task 2.
4. A project with no cover does not leave an empty box or a broken image. → Task 5.
5. At 200% browser zoom on a 1280px screen the title block reflows without clipping any cell. → Task 4.

---

## Design decisions (the values every task shares)

**Grid.** 12 columns, max width 80rem, side gutter 1.5rem below 768px and 2.5rem above. Sections are separated by a full-width hairline in `--line`. The hero sits inside a frame: a 1px `--line` border with an 8px tick at each corner drawn in `--subtle`.

**Type scale** (add to `styles/globals.css` as `@theme` text sizes, each with its line height and tracking):

| Token | Size | Line height | Tracking | Face, weight |
|---|---|---|---|---|
| `text-display` | `clamp(2.5rem, 6.4vw, 5.75rem)` | 0.98 | -0.035em | Sans 500 |
| `text-title` | `clamp(1.75rem, 3.2vw, 2.75rem)` | 1.08 | -0.025em | Sans 500 |
| `text-heading` | `1.375rem` | 1.25 | -0.015em | Sans 500 |
| `text-lead` | `clamp(1.0625rem, 1.3vw, 1.25rem)` | 1.5 | 0 | Sans 400 |
| `text-body` | `1rem` | 1.6 | 0 | Sans 400 |
| `text-data` | `0.8125rem` | 1.4 | 0.02em | Mono 400, tabular numerals |
| `text-label` | `0.75rem` | 1.3 | 0.06em | Mono 500, uppercase |
| `text-figure` | `0.75rem` | 1 | 0.04em | Pixel 500, uppercase |

Two-tone statements: the first clause in `--fg`, the rest in `--subtle`.

**Spacing.** Section padding `clamp(4rem, 9vw, 8rem)` top and bottom. More space above a heading than below it.

**Controls.** Primary action: `--accent` fill, `--on-accent` text, 44px tall, square, `text-label`. Secondary action: transparent, 1px `--fg` border, same size. Hover on both swaps fill and text in one 120ms step. Text links are underlined with a 0.2em offset.

**Dither.** Ordered dither with a 4×4 Bayer matrix on a luminance image. Each source is rendered at two grids, `coarse` (long side 96 dither pixels) and `fine` (long side 192), as 1-bit PNGs with transparent paper and opaque ink. They are drawn with `image-rendering: pixelated` inside a box whose aspect ratio equals the bitmap's, and tinted to `--fg` with a CSS mask, so the dither follows the theme.

**Resolve** (the signature interaction). At rest a figure shows its `coarse` dither. On pointer hover or keyboard focus within the figure it steps to `fine` and then to the photograph, 90ms per step, three steps, no easing. On touch devices and with JavaScript disabled it stays a dither; the photograph is reachable on the case-study page. With `prefers-reduced-motion` the swap is instant.

**Hero copy.**

| | English | Indonesian |
|---|---|---|
| Statement | I build retrieval systems and ship the products around them. | Saya membangun sistem retrieval dan merilis produk di sekitarnya. |
| Sentence | Final-year Informatics student at Hasanuddin University. Right now I build the RAG core of the university's academic assistant at Pokja AI, LTDKA. | Mahasiswa tingkat akhir Teknik Informatika, Universitas Hasanuddin. Saat ini saya membangun inti RAG asisten akademik kampus di Pokja AI, LTDKA. |
| Primary action | View work | Lihat karya |
| Secondary action | Download CV (PDF) | Unduh CV (PDF) |

Title block cells, label then value: Role / AI Engineer; Currently / AI Engineer Intern, Pokja AI, LTDKA Universitas Hasanuddin; Education / Informatics Engineering, Hasanuddin University, GPA 3.93; Based in / Makassar, Indonesia; Open to / Full-time AI/ML roles, internships, freelance, research. The Indonesian values translate the descriptions and keep proper names.

**Selected work.** Three large entries in this order, then an indexed list.

| # | Slug | Figure | Headline fact (one sentence, not a tile) |
|---|---|---|---|
| 1 | `pokja-ai-rag-assistant` | drawn pipeline diagram (no screenshot exists) | Six-layer safety and routing pipeline in front of a Qdrant and vLLM retrieval core. |
| 2 | `sulo` | product image from the Sulo repository, dithered | One codebase for a browser extension, an Android app and an iPhone app; data stays on the device. |
| 3 | `nyc-311-data-mining` | a chart from the report, dithered (not the slide-style cover) | 21.3M service requests mined; a six-complaint pattern validated against 11M inspection records. |

Indexed list, in order: `smartfarm-tonasa`, `absa-financial-news`, `ecommerce-trust-simulation`, `chatbot-pustu`, `self-driving-car-rl`, `iconnet-opex-dashboard`, `cirebon-kuring-cafe`, `agent-hub`. Each row: title, category, year, one fact, an arrow. No images in the list.

---

### Task 1: Dither core and script

**Files:**
- Create: `lib/design/dither.ts`, `scripts/dither.mjs`, `tests/unit/dither.test.ts`, `public/dither/` (generated, committed), `lib/design/dither-manifest.json` (generated, committed)
- Modify: `package.json` (script `dither`, devDependency `sharp`)

**Interfaces:**
- Produces:
  - `export function orderedDither(luma: Uint8Array, width: number, height: number): Uint8Array` — one byte per pixel, `1` for ink and `0` for paper; throws `RangeError` when `luma.length !== width * height` or a dimension is not a positive integer.
  - `export const BAYER_4: readonly number[]` — the 16 thresholds, 0 to 15, row by row.
  - `lib/design/dither-manifest.json`: `{ [name: string]: { source: string; width: number; height: number; coarse: { src: string; width: number; height: number }; fine: { src: string; width: number; height: number } } }`.
  - `npm run dither` reads the list of sources at the top of `scripts/dither.mjs` and rewrites `public/dither/*.png` and the manifest. Deterministic: running it twice changes nothing.

- [ ] **Step 1: Write the failing test `tests/unit/dither.test.ts`**

```ts
import { describe, expect, it } from 'vitest'
import { BAYER_4, orderedDither } from '@/lib/design/dither'

const fill = (value: number, n: number) => new Uint8Array(n).fill(value)
const ink = (bits: Uint8Array) => bits.reduce((sum, bit) => sum + bit, 0)

describe('orderedDither', () => {
  it('uses each threshold from 0 to 15 exactly once', () => {
    expect([...BAYER_4].sort((a, b) => a - b)).toEqual([...Array(16).keys()])
  })
  it('turns black into solid ink and white into bare paper', () => {
    expect(ink(orderedDither(fill(0, 64), 8, 8))).toBe(64)
    expect(ink(orderedDither(fill(255, 64), 8, 8))).toBe(0)
  })
  it('inks half the pixels of mid grey', () => {
    expect(ink(orderedDither(fill(128, 64), 8, 8))).toBe(32)
  })
  it('inks more as the image gets darker', () => {
    const density = [224, 160, 96, 32].map((v) => ink(orderedDither(fill(v, 256), 16, 16)))
    expect(density).toEqual([...density].sort((a, b) => a - b))
    expect(new Set(density).size).toBe(4)
  })
  it('returns only zeros and ones, one per pixel', () => {
    const bits = orderedDither(Uint8Array.from({ length: 48 }, (_, i) => i * 5), 8, 6)
    expect(bits).toHaveLength(48)
    expect([...new Set(bits)].sort()).toEqual([0, 1])
  })
  it('is deterministic and leaves its input alone', () => {
    const luma = Uint8Array.from({ length: 64 }, (_, i) => i * 4)
    const copy = Uint8Array.from(luma)
    expect(orderedDither(luma, 8, 8)).toEqual(orderedDither(luma, 8, 8))
    expect(luma).toEqual(copy)
  })
  it.each([[63, 8, 8], [64, 0, 8], [64, 8.5, 8], [64, -8, -8]])(
    'rejects %i bytes for %i by %i', (n, w, h) => {
      expect(() => orderedDither(fill(0, n), w, h)).toThrow(RangeError)
    })
})
```

- [ ] **Step 2: Run it.** `npx vitest run tests/unit/dither.test.ts` — Expected: FAIL, module missing.
- [ ] **Step 3: Implement `orderedDither`.** A pixel is ink when `luma < (threshold + 0.5) * 16`, with `threshold = BAYER_4[(y % 4) * 4 + (x % 4)]`.
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Write `scripts/dither.mjs`.** For each source: read with `sharp`, flatten onto white, resize so the long side is 96 (`coarse`) and 192 (`fine`) with the `lanczos3` kernel, convert to greyscale, raise contrast with `normalise()`, run `orderedDither`, and write a PNG with a 1-bit palette where ink is opaque black and paper is transparent. First source list: `portrait` from `public/images/foto-ikrar.jpg`, cropped to 4:5 around the face. Later tasks add their sources to the same list.
- [ ] **Step 6: Generate and inspect.** `npm run dither`, then open both portrait files and confirm the face is recognisable at `fine` and still reads as a figure at `coarse`. Adjust the crop or contrast until it does; this is a judgement by eye.
- [ ] **Step 7: Verify and commit.** `npm run typecheck && npm run lint && npm test`; commit `feat: add ordered-dither core and image script`.

### Task 2: The dithered figure

**Files:**
- Create: `components/figure/dither-figure.tsx`, `components/figure/resolve.css` (or a block in `styles/globals.css`), `tests/unit/dither-figure.test.tsx`, `tests/e2e/figure.spec.ts`
- Modify: `app/[locale]/page.tsx` (temporary placement of the portrait until Task 4)

**Interfaces:**
- Consumes: the manifest from Task 1.
- Produces: `export function DitherFigure(props: { name: string; alt: string; photo?: { src: string; width: number; height: number }; number?: string; caption?: string; priority?: boolean }): JSX.Element` — a `<figure>`; `number` renders as the pixel-face figure number ("FIG. 00") and `caption` beside it in `text-data`; throws at render when `name` is not in the manifest, naming the missing key.

- [ ] **Step 1: Write the failing unit test** (jsdom): renders a `figure` with the dither image carrying `alt`; renders the number and caption inside a `figcaption`; without `photo` renders no second image; with `photo` the photograph has empty `alt` and `aria-hidden` (the dither already names the subject); throws `Unknown dither "nope"` for a missing name.
- [ ] **Step 2: Write the failing e2e test `tests/e2e/figure.spec.ts`:**
  - `shows the dither at rest`: the dither layer is visible and the photograph's computed opacity is `0`.
  - `resolves to the photograph on hover`: after hovering the figure, within 500ms the photograph's opacity is `1`.
  - `resolves on keyboard focus`: focusing the link that wraps a figure does the same (asserted on the work rows in Task 5; here on a focusable test wrapper is not needed, skip until Task 5 and mark with `test.fixme` naming Task 5).
  - `swaps instantly with reduced motion` (Review Focus 3): with `reducedMotion: 'reduce'`, the photograph's computed `transition-duration` and `animation-duration` are both at most `0.01s`.
  - `is still a dither without JavaScript` (Review Focus 2): with `javaScriptEnabled: false`, the dither layer is visible and has a non-zero size.
  - `stays crisp`: the dither layer's computed `image-rendering` is `pixelated`.
- [ ] **Step 3: Run both** — Expected: FAIL.
- [ ] **Step 4: Implement** with CSS only: the resolve is `:hover` and `:focus-within` on the figure (and on a parent marked `data-resolve-scope`), stepping with `steps()` timing. No client component.
- [ ] **Step 5: Look at it** in both themes at 1440 and 390 wide (`impeccable shot`), fix what the render shows.
- [ ] **Step 6: Verify and commit.** All five checks; commit `feat: add the dithered figure with its resolve interaction`.

### Task 3: Sheet system and site shell

**Files:**
- Modify: `styles/globals.css`, `components/site/nav.tsx`, `components/site/footer.tsx`, `components/site/skip-link.tsx`, `components/theme/theme-toggle.tsx`, `components/locale-switch.tsx`, `messages/*.json`, `tests/unit/nav.test.tsx`, `tests/unit/tokens.test.ts`
- Create: `components/sheet/frame.tsx`, `components/sheet/action.tsx`, `tests/unit/action.test.tsx`, `tests/e2e/shell.spec.ts`

**Interfaces:**
- Produces:
  - `Frame(props: { children: React.ReactNode; className?: string })` — the bordered field with four corner ticks (decorative, `aria-hidden`).
  - `Action(props: { href: string; variant: 'primary' | 'secondary'; children: React.ReactNode; download?: boolean; external?: boolean })` — a link styled as a control; `external` adds `rel="noopener noreferrer"` and `target="_blank"`.
  - The type-scale utilities in the table above.
  - Footer: the oversized wordmark "IKRAR GEMPUR TIRANI" in the pixel face, sized to the container width, decorative duplicate hidden from assistive technology; below it one line with the year, GitHub, LinkedIn, email.

- [ ] **Step 1: Failing tests.** Unit: `Action` renders a link with the right `href`, `download` and `rel`; the nav still passes its phase 1 tests and the wordmark link reads "Ikrar Gempur Tirani". Tokens test gains: `--subtle` on `--surface` and on `--bg` at least 4.5 (already true; keep). E2E `shell.spec.ts`: nav stays one row at 1440 and wraps to at most two rows at 360 with no horizontal scrollbar (`scrollWidth <= clientWidth` on `html`) in both languages; every nav control is at least 44 by 44 CSS pixels; selection colour is the accent (computed `::selection` cannot be read, so assert the stylesheet rule exists); focus ring visible on the first link (outline width at least 2px); axe finds no serious violations in both themes.
- [ ] **Step 2: Run** — Expected: FAIL on the new assertions.
- [ ] **Step 3: Implement.** Theme the caret (`caret-color`), scrollbar (`scrollbar-color`), underline offset and tabular numerals in `globals.css`. Nav: name left, three section links, language, theme; a hairline below. No sticky behaviour.
- [ ] **Step 4: Look at it** in both themes, both languages, 1440 and 360.
- [ ] **Step 5: Verify and commit** `feat: add the sheet system, type scale and designed shell`.

### Task 4: Hero

**Files:**
- Create: `data/profile.ts`, `components/landing/hero.tsx`, `components/landing/title-block.tsx`, `tests/unit/profile.test.ts`, `tests/unit/hero.test.tsx`, `tests/e2e/hero.spec.ts`
- Modify: `app/[locale]/page.tsx`, `messages/*.json`

**Interfaces:**
- Produces:
  - `data/profile.ts`: `export type Fact = { id: 'role' | 'currently' | 'education' | 'basedIn' | 'openTo'; label: string; value: string }`; `export function getFacts(locale: Locale): readonly Fact[]`; `export const CV_PATH = '/cv/Ikrar-Gempur-Tirani-CV.pdf'`; `export const CONTACT = { email, github, linkedin }`.
  - `Hero()` and `TitleBlock(props: { facts: readonly Fact[] })`. The title block is a `<dl>`.

- [ ] **Step 1: Failing tests.** `profile.test.ts`: both languages return the five ids in the same order; no value is empty; the education value contains "3.93" in both; no value matches `/uniai|team 2/i`. `hero.test.tsx`: one `h1` with the statement; the two actions link to `#work` and to `CV_PATH` with `download`; the title block has five term/description pairs. `hero.spec.ts`: at 1440×900 the `h1`, the portrait and the primary action are all inside the first viewport, and the top of the `#work` section is above the fold by at least 48px; at 360×740 the `h1` and the primary action are inside the first viewport; the `h1` has no horizontal overflow at 360 in Indonesian (Review Focus 1); at 1280 wide with the page zoomed to 200% (emulated with a 640px viewport) no title-block cell is clipped (`scrollWidth <= clientWidth` on each) (Review Focus 5); `impeccable first-viewport` passes.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** to the FIRST VIEWPORT block of the design contract: the frame, the statement across eight columns, the portrait figure (`FIG. 00`) in the right four, the sentence under the statement, the two actions, the title block along the bottom edge. Below 768px: statement, sentence, actions, portrait, title block as a two-column grid.
- [ ] **Step 4: Look at it**, both themes, both languages, 1440, 1024, 768, 390, 360. Fix in one batch.
- [ ] **Step 5: Verify and commit** `feat: add the hero as a drawing sheet with a title block`.

### Task 5: Selected work

**Files:**
- Create: `content/en/projects/pokja-ai-rag-assistant.mdx`, `sulo.mdx`, `smartfarm-tonasa.mdx`, `self-driving-car-rl.mdx`, `agent-hub.mdx`; `data/work.ts`; `components/landing/selected-work.tsx`, `components/landing/work-entry.tsx`, `components/landing/work-row.tsx`, `components/figure/pipeline-figure.tsx`; `tests/unit/work.test.ts`, `tests/unit/selected-work.test.tsx`, `tests/e2e/work.spec.ts`
- Modify: `lib/mdx.ts` (frontmatter `fact`), `scripts/dither.mjs` (new sources), `app/[locale]/page.tsx`, `messages/*.json`, `tests/unit/content.test.ts` (counts: 14 engineering projects, 20 in total), `tests/unit/sitemap.test.ts` (entry count), `tests/e2e/routes.spec.ts` (index length)

**Interfaces:**
- Produces:
  - Frontmatter gains `fact: string`, one sentence, required for every slug named in `data/work.ts`. `ProjectMeta.fact: string`.
  - `data/work.ts`: `export const FEATURED: readonly string[]` (three slugs) and `export const LISTED: readonly string[]` (eight slugs), in the orders above; `export async function getSelectedWork(locale: Locale): Promise<{ featured: ProjectMeta[]; listed: ProjectMeta[] }>` — throws naming the slug when one is missing or has no `fact`.
  - `PipelineFigure()` — the retrieval pipeline drawn as an ordered list of stages with connecting rules; each stage names its real component. Reused full-size in 2b.

- [ ] **Step 1: Failing tests.** `work.test.ts`: `getSelectedWork('en')` returns the three and the eight in the planned order; every item has a non-empty `fact` under 160 characters; a slug missing from content makes it reject with that slug in the message (use a temporary content root). `selected-work.test.tsx`: three articles each with a heading that links to its case study; a list of eight rows each linking to `/project/<slug>`; a link to the full index. `work.spec.ts`: each of the 11 links responds 200; the first entry's figure resolves on keyboard focus of its link (closes the `fixme` from Task 2); with JavaScript disabled all 11 links are present and visible (Review Focus 2); an entry whose project has no cover renders no `img` and no empty figure box (Review Focus 4, asserted on `pokja-ai-rag-assistant`, which uses the drawn figure, and on a list row); no horizontal overflow at 360 in Indonesian (Review Focus 1); axe in both themes.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Write the five new case studies.** Each is complete but short: frontmatter (title, slug, year, month, role, tools, category, summary, fact, links) and a body with four headed parts: the problem, the approach, the result, what I would do next. Facts come only from the repository README of each project and from section 6 of the spec. `pokja-ai-rag-assistant` follows the CV's level of detail, names no product and no team structure, and has no screenshots. Add `fact` to the six existing projects named in `LISTED` and `FEATURED`.
- [ ] **Step 4: Implement the section.** Large entries: figure in seven columns, text in five; the title in `text-title`; the summary; the fact as a plain sentence in `--fg`; the stack as one `text-data` line; a text link. The whole entry is one resolve scope. List: one row per project on a hairline grid; the row is the link; hover and focus invert the row to `--fg` on `--bg` swapped.
- [ ] **Step 5: Look at it**, both themes and languages, at 1440, 1024, 768, 390, 360. Fix in one batch.
- [ ] **Step 6: Verify and commit** `feat: add selected work with five new case studies`.

### Task 6: Checkpoint

- [ ] **Step 1:** Run `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e`. Expected: all exit 0.
- [ ] **Step 2:** Run `impeccable detect --json` on the changed UI files and fix what is mechanical.
- [ ] **Step 3:** Capture the landing page at 1440 and 390, in dark and light, English and Indonesian, into `.impeccable/review/`. Open each file and confirm it shows what its name claims.
- [ ] **Step 4:** Send the captures to the owner with how to run the site locally, and stop. Phase 2b is planned after their reaction.
