# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: recruiters and hiring managers for AI/ML engineering roles.** They arrive from a CV link, LinkedIn or GitHub, skim for well under a minute, and decide whether to read a case study, download the CV or get in touch. The site should be most convincing to them.
- **Also served, without a separate track:** freelance clients who need a system built, and researchers or lecturers considering a collaboration. The same page has to make sense to them.
- Visitors read English or Indonesian. Indonesian visitors are common (Makassar, Hasanuddin University, local companies).

## Product Purpose

The personal portfolio of Ikrar Gempur Tirani at ikrar.dev. It shows who he is, what he has shipped, and how he works, and it routes a visitor from one landing page to a detailed case study, the CV, or contact.

Success: a recruiter for an AI role understands within 30 seconds that Ikrar is an AI/ML engineer who takes work from data and training to a deployed product, and takes one of three actions: opens a case study, downloads the CV, or writes to him.

## Positioning

An AI engineer whose strongest field is NLP, and who covers the whole path from data to deployed product. He is not to be presented as a RAG engineer only: he also trains and fine-tunes models, works in computer vision and data science, and builds full-stack products. Three things are true together and are rare in one final-year student:

- He builds the retrieval core of an institutional academic assistant at Pokja AI, LTDKA Universitas Hasanuddin: embedding and reranking, a vector database, semantic caching, a six-layer safety and routing pipeline, OCR ingestion, and model serving with vLLM on a GPU.
- He ships full products, alone or in small teams: Sulo (browser extension, Android and iPhone apps), a cafe operating system, an internal finance dashboard hardened after a penetration test.
- He led a creative media team, so he cares how a product communicates, not only how it works.

## Operating Context

- Reached from a CV, LinkedIn, GitHub or a direct link; often on a phone first, then a laptop.
- Visitors skim, then read one case study in depth. Case studies are long-form MDX.
- Open to, as of November 2026: full-time AI/ML roles, internships, freelance projects, and research collaborations. No start date has been stated.
- Based in Makassar, Indonesia.

## Capabilities and Constraints

- One landing page plus detail pages: an index of engineering work, case studies, and an archive of design work. `/about` and `/contact` are sections of the landing page.
- English (no URL prefix) and Indonesian (`/id`). Light and dark themes of equal quality.
- AI engineering leads; design work is one compact section plus an archive.
- Content lives in MDX under `content/<locale>/`. Untranslated case studies fall back to English with a notice.
- Deployed on Vercel. Next.js 16, React 19, Tailwind CSS 4, next-intl, next-themes.
- A contact form sends email through Resend (`app/api/contact/route.ts`).
- No CMS, no blog, no chatbot or LLM feature on the site.
- Undecided: what the case study for the Pokja AI assistant may show beyond what the CV already says (the owner asked for no product name and no description of team structure).

## Brand Commitments

- Name: Ikrar Gempur Tirani. Domain: ikrar.dev.
- Never write the product name "UniAI". Refer to "the RAG assistant at Pokja AI, LTDKA Universitas Hasanuddin". Do not describe team numbers or team structure there.
- The hero hook is a plain portfolio statement, not a provocation: the owner rejected "I build retrieval systems and ship the products around them" and "Models are the easy part" and a version naming NLP. He chose "Building AI that works outside the notebook. From data and training to deployment." A joke in the second line was tried and rejected as cringe: keep the hook plain. The hook names no single field.
- The accent colour is blue, by the owner's stated preference.
- No photograph of the owner's face is published; he prefers not to show it.
- Voice: first person, plain, specific. Numbers come with their context; no superlatives the work does not support.
- The owner's stated taste, binding: clean, tidy, professional and impressive. The earlier bitmap look is retired (December 2026): the site is drawn in the "Sel" identity, with plain fills, rounded shapes and one signal colour. No standalone "proof numbers" section. Visual references the owner collected: `/Users/ikrargempurtirani/Documents/reference`.
- Confirmed facts that override older material are listed in `docs/superpowers/specs/2026-11-28-portfolio-redesign-design.md`, section 6 (GPA 3.93, employer naming, dates, project figures).

## Evidence on Hand

- Portrait: none is published, by the owner's choice. The two old photographs were removed from `public/images/` on 2026-11-28.
- CV: `public/cv/Ikrar-Gempur-Tirani-CV.pdf`, compiled on 2026-11-28 from `cv/Ikrar-Gempur-Tirani-CV.tex` with `tectonic -o public/cv cv/Ikrar-Gempur-Tirani-CV.tex`.
- 16 engineering case studies and 6 design case studies in `content/en/`, with covers under `public/images/` for most. Reports: `public/reports/`.
- Real figures, each tied to a project: 21.3M NYC 311 records mined; 90.6% accuracy and 0.907 F1-macro on 2,916 validation pairs from 10,686 financial headlines (validation, not test: the set also drove early stopping); 92.61% intent accuracy for the Puskesmas chatbot; 530 fake and 1,200 genuine reviews in the trust simulation; Instagram growth of 46% and 1M+ views as GDGoC Head of Creative Media.
- Public repositories at github.com/Ikrar06, including Sulo (public product images in its repository), Smartfarm Tonasa (live demo), self-driving car RL, agent-hub, dehazing.
- **Absent, do not fabricate:** screenshots for Cirebon Kuring Cafe and the ICONNET dashboard (the owner will send them); any screenshot of the Pokja AI assistant; testimonials; client logos; a load-test result (500 concurrent users is a target, not a result).

## Product Principles

1. The work is the proof. Every claim sits next to the project that earned it.
2. Thirty seconds first. A skimming recruiter gets the whole story from the landing page; depth is one click away.
3. Honest numbers. Targets are called targets, null results are reported, and nothing is rounded up.
4. One person, whole path. Show data, model, serving and product as one continuous practice.
5. Two languages, two themes, one quality bar. Neither Indonesian nor the light theme is a lesser version.

## Accessibility & Inclusion

WCAG 2.2 AA in both themes. Motion respects `prefers-reduced-motion`. All content is readable without JavaScript.
