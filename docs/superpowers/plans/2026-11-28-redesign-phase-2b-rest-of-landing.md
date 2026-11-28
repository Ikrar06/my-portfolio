# Portfolio Redesign, Phase 2b: The Rest of the Landing Page — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the landing page in the visual language set by the hero and the work section: experience, about, leadership and design, contact with a working form, the theme transition, then the design finish review, DESIGN.md and the whole-branch code review.

**Architecture:** Each section is a server component fed from typed, localised data files under `data/`, so no fact is written twice. The contact form is the one client component; it shares a `zod` schema with its API route.

**Tech Stack:** as phases 1 and 2a.

**Spec:** `docs/superpowers/specs/2026-11-28-portfolio-redesign-design.md`
**Design contract:** `.impeccable/surfaces/app-locale-page-tsx.md`. **Product truth:** `PRODUCT.md`.
**Rulings so far:** `docs/superpowers/followups.md` (read the phase 2a list first: the hero figure, the accent colour, the hook and the figure style all changed at the owner's request and those decisions bind here).

## Global Constraints

- Everything in the Global Constraints of the phase 1 and phase 2a plans still holds.
- Figures are drawn in code (SVG or HTML) and play in held steps on hover or focus. No raster image is dithered, and no photograph of the owner is published.
- The accent is blue (`--accent`). The owner is an AI/ML engineer whose range is the point: never present him as a RAG engineer only.
- No eyebrow above a heading, no section numbers, no big-number tiles, square corners, one motion grammar (held steps).
- Never "UniAI"; GPA 3.93; no team numbers; DSITD only as "DSITD until July 2026".
- Interface copy passes the `ux-writing` checks before commit, in both languages.
- A commit happens only after `typecheck`, `lint`, `test` and `test:e2e` each exit 0, checked by exit code.

## Decisions

**"How I build" is dropped.** The spec's fourth section was a pipeline diagram. The hero figure (an AI system, layer by layer) and FIG. 01 already say it; a third diagram would repeat them and tilt the page toward one kind of system.

**Section order after the work:** Experience, About, Leadership and design, Contact.

**Experience** holds the three engineering roles; the two leadership roles sit in the next section with the design archive. Roles and dates follow the CV and spec section 6:

| Role | Organisation | Dates |
|---|---|---|
| AI Engineer Intern | Pokja AI, LTDKA Universitas Hasanuddin (DSITD until July 2026) | Feb 2026 – Present |
| Full Stack Developer Intern | PLN Icon Plus (ICONNET), SBU Sulawesi & IBT | Feb 2026 – Apr 2026 |
| Full Stack Developer, freelance | Cirebon Kuring Cafe | Jun 2025 – Jan 2026 |
| Head of Creative Media | Google Developer Group on Campus, Hasanuddin University | Aug 2025 – Aug 2026 |
| Publication, Design and Documentation Coordinator | Recursion UH | Sep 2024 – Apr 2025 |

**About** is a short first-person bio beside the skills from the CV, grouped as the CV groups them.

**Leadership and design** has FIG. 04, a drawn chart of the community's growth under his lead (2,800 to 4,100 followers, a record 515K views in a month against a baseline one twenty-fifth of that), the two roles, and a link to the design archive.

**Contact** has the email address as the largest element, GitHub and LinkedIn, and a three-field form. The API validates with the shared schema, ignores submissions that fill a hidden honeypot field, and limits each address to 5 messages in 10 minutes. The limiter is in memory, which on a serverless host is per instance: a best-effort guard, with a platform rule recorded as a follow-up.

**Theme transition.** Changing the theme wipes the page in a coarse pixel pattern using the View Transitions API; without that API, or with reduced motion, the theme changes at once.

---

### Task 1: Experience

**Files:** Create `data/experience.ts`, `components/landing/experience.tsx`, `tests/unit/experience.test.ts(x)`, `tests/e2e/sections.spec.ts`. Modify `app/[locale]/page.tsx`, `messages/*.json`.

**Interfaces:** `export type Role = { id: string; title: string; organisation: string; note?: string; start: string; end: string | null; summary: string; links: ReadonlyArray<{ label: string; href: string }> }`; `export function getExperience(locale: Locale): { engineering: readonly Role[]; leadership: readonly Role[] }` (dates as `YYYY-MM`; `end: null` means present); `export function formatPeriod(role: Pick<Role, 'start' | 'end'>, locale: Locale, present: string): string`; `Experience(props: { roles: readonly Role[] })`.

- [ ] Failing tests: three engineering and two leadership roles in both languages, same ids and dates; newest first; every `href` starts with `/project/`; no forbidden wording; `formatPeriod` gives `Feb 2026 – Present` and `Feb 2026 – Sekarang`, and `Jun 2025 – Jan 2026`; the component renders an ordered list of three roles under a level-2 heading, each with a level-3 heading, a `<time>` range and its links.
- [ ] Implement, look at it in both themes and languages at 1440 and 390, verify, commit `feat: add the experience section`.

### Task 2: About

**Files:** Create `data/about.ts`, `components/landing/about.tsx`, `tests/unit/about.test.ts(x)`. Modify the page, messages, `tests/e2e/sections.spec.ts`.

**Interfaces:** `getAbout(locale): { bio: readonly string[]; skills: ReadonlyArray<{ id: string; label: string; items: readonly string[] }> }`; `About(props: ReturnType<typeof getAbout>)`.

- [ ] Failing tests: two or three bio paragraphs per language; the seven CV skill groups in order with non-empty items; item lists identical across languages (names of tools are not translated) while labels differ; the component renders the bio and a description list of seven groups.
- [ ] Implement, look, verify, commit `feat: add the about section`.

### Task 3: Leadership and design

**Files:** Create `components/figure/growth-figure.tsx`, `components/landing/leadership.tsx`, tests. Modify the page, messages, `tests/unit/figures.test.tsx`, `tests/e2e/sections.spec.ts`.

- [ ] Failing tests: the figure is a `role="img"` drawing with the two follower counts and the 515K figure as text, steps numbered from 1; the section lists the two roles and links to `/design`.
- [ ] Implement, look, verify, commit `feat: add leadership and design with a growth figure`.

### Task 4: Contact

**Files:** Create `lib/contact/schema.ts`, `lib/contact/rate-limit.ts`, `components/landing/contact.tsx`, `components/landing/contact-form.tsx`, tests (unit for schema, limiter, route and form; e2e for the section). Modify `app/api/contact/route.ts`, the page, messages.

**Interfaces:** `contactSchema` (name 2–80, email, message 10–4000, `website` honeypot must be empty); `createRateLimiter({ limit, windowMs, now }): { check(key: string): { allowed: boolean; retryAfterSeconds: number } }`; route responses `{ success: true }` or `{ success: false, error: 'invalid' | 'rate_limited' | 'unavailable', fields?: string[] }` with status 200, 400, 429 or 503.

- [ ] Failing tests first for each unit; the route test stubs the mail client. The e2e test intercepts `/api/contact` so no mail is sent.
- [ ] Implement, look, verify, commit `feat: add contact with a validated, rate-limited form`.

### Task 5: Theme transition

**Files:** Modify `components/theme/theme-toggle.tsx`, `styles/globals.css`, tests.

- [ ] Failing tests: the toggle calls `document.startViewTransition` when it exists and motion is allowed; calls `setTheme` directly when it does not exist or motion is reduced; the theme ends up changed either way.
- [ ] Implement, look, verify, commit `feat: wipe the page in pixels when the theme changes`.

### Task 6: Finish

- [ ] `impeccable first-viewport` and one capture pass per breakpoint into `.impeccable/review/`; open each file.
- [ ] `impeccable detect --json` on the changed targets; fix what is mechanical.
- [ ] Spawn `impeccable-finish-reviewer` with the packet the playbook lists; act on its disposition in one batch.
- [ ] Spawn `impeccable-documenter` to write `DESIGN.md` and `.impeccable/design.json`.
- [ ] Whole-branch code review by a fresh reviewer (phases 2a and 2b together); one fix pass, each fix test-first.
- [ ] Record rulings and deferred minors in `docs/superpowers/followups.md`; report to the owner.
