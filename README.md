# ikrar.dev

The source of my portfolio, [ikrar.dev](https://ikrar.dev): one landing page, sixteen engineering case studies, a design archive, in English and Indonesian, light and dark.

I'm Ikrar Gempur Tirani, an AI engineer in my final year of Informatics Engineering at Universitas Hasanuddin, Makassar.

## What is worth a look in this repository

- **Every figure is drawn in code.** The diagrams on the landing page (the system figure in the hero, the pipeline, the shared core, the complaint graph, the growth chart, the year of GitHub activity) are SVG and HTML built from data, with tone carried by 4×4 Bayer dot patterns. Nothing in the work section is an image file. See [components/figure/](components/figure/).
- **It reads whole without JavaScript, under reduced motion and in print.** Motion is layered on: a block arrives once when it comes into view and is then static, so scrolling itself drives nothing. See [lib/motion/arrive.ts](lib/motion/arrive.ts).
- **Content is data.** Case studies are MDX files with typed frontmatter in [content/](content/), one per language. A missing image, a mistyped link or a study with no translation is handled at build time, not left to break a page. See [lib/content/](lib/content/) and [lib/mdx.ts](lib/mdx.ts).
- **Live numbers come from the source.** The contribution calendar and the release downloads on the Sulo study are read from GitHub on the server and cached; without a token the page simply leaves them out. See [lib/github/](lib/github/).
- **It is tested like a product.** Unit tests (Vitest) and end-to-end tests (Playwright, on a laptop and a phone profile) cover content rules, layout at several widths, keyboard use, and accessibility checks with axe in both themes.
- **The design system is written down.** [DESIGN.md](DESIGN.md) records the rules the interface follows, and [PRODUCT.md](PRODUCT.md) who it is for.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · next-intl · next-themes · MDX (next-mdx-remote) · zod · Resend for the contact form · Vitest · Playwright · deployed on Vercel.

## Run it

Requires Node.js 24 or later.

```bash
git clone https://github.com/Ikrar06/my-portfolio.git
cd my-portfolio
npm ci
cp .env.example .env.local   # every value is optional for local work
npm run dev                  # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build and server |
| `npm run typecheck` | Route types and TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Unit tests with coverage |
| `npm run test:e2e` | Builds the site and runs the end-to-end tests |

The end-to-end tests need the Playwright browsers once: `npx playwright install chromium`.

## Environment

All are optional. What is missing is left out of the page rather than breaking it.

| Variable | Used for | Without it |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical links, the sitemap, social cards | Falls back to the production address |
| `RESEND_API_KEY`, `CONTACT_TO` | Sending the contact form | The form reports that it cannot send |
| `RESEND_FROM` | The sender of that mail | A default sender is used |
| `GITHUB_TOKEN` | The contribution calendar and release downloads (a classic token with `read:user` is enough) | Those two blocks are not shown |

## Layout of the repository

```
app/          routes: the landing page, /project, /design, the contact API
components/   figure/ (drawn figures), landing/, case-study/, sheet/ (shared parts), site/ (header, footer)
content/      en/ and id/: projects, design studies, single pieces, as MDX
data/         the landing page's own text: profile, experience, selected work
lib/          content loading, GitHub, contact, motion, SEO
messages/     interface text in both languages
styles/       design tokens and global styles
tests/        unit/ and e2e/
cv/           the CV's LaTeX source
```

## Adding a case study

Create `content/en/projects/<name>.mdx` with the frontmatter the others use (title, slug, year, role, tools, summary, challenges, solutions, impact), then the same file under `content/id/projects/` for the Indonesian text. Images go in `public/images/` and are named in the frontmatter (`cover`, `final`, `captions`); one that is missing is skipped. The study appears in the index by itself; the landing page's selection is a short list in [data/work.ts](data/work.ts).
