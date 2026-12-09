# vdzhagaev.tech

Personal site of Vyacheslav Dzhagaev, built as an "engineering journal" with [Astro](https://astro.build). Static output, deployed to GitHub Pages (custom domain via `public/CNAME`).

## Run

```sh
pnpm install
pnpm dev      # dev server at http://localhost:4321
pnpm build    # static site in dist/
pnpm preview  # serve dist/ locally
pnpm check    # astro check (types and templates)
pnpm cv:pdf   # build, then print /cv/ and /ru/cv/ to public/cv.pdf and public/cv-ru.pdf (headless Chromium)
pnpm og       # render link previews public/og.png and public/og-ru.png from scripts/og.html
```

## Where things live

| What | Where |
|---|---|
| Journal entries (work cases) | `src/content/cases/en/<slug>.md`, `src/content/cases/ru/<slug>.md` — same slug in both languages; frontmatter schema in `src/content.config.ts` |
| Home page (EN + RU text) | `src/components/HomePage.astro` |
| CV | `src/pages/cv.astro`, `src/pages/ru/cv.astro` |
| Now page | `src/components/NowPage.astro` |
| Shared layout, header nav, language switch | `src/layouts/Base.astro` |
| UI strings, path helpers | `src/i18n.ts` |
| Colours (Gold and Blood) and base typography | `src/styles/global.css` — the only place colours are defined |
| Static files (generated CV PDFs and OG images, CNAME, favicon) | `public/` |
| CV print stylesheet (A4, light) | `src/styles/cv.css`, `@media print` |
| The previous static site, kept for reference | `legacy/` (not built) |

EN is served at `/`, RU at `/ru/`. Each page links to its counterpart.

Content lives in two collections (schema in `src/content.config.ts`); every file exists once per language with the same slug.

- **Projects** — `src/content/projects/{en,ru}/<slug>.md`, frontmatter only: `title`, `short`, optional `period`, `role`, `stack`, `description` (2–4 bullets), `metrics`, optional `flow` (diagram) and `timeline` (project decision log), `next`, `placeholder`, `order`. Page: `/projects/<slug>/`.
- **Cases** — `src/content/cases/{en,ru}/<slug>.md`: one decision, incident or optimisation. Frontmatter: `title`, `short` (≤ 60 chars), `project` (a project slug), optional `area` (a sub-area shown next to the project, e.g. `gateway`), `type` (architecture · reliability · incident · performance · ai · integration · frontend · process), `period`, `role`, `stack`, `metrics` (measured speed/time only, gold; an optional leading `[env]` such as `[prod]`, `[prod copy]`, `[local]` is shown as a small label), optional `headline` (one concise metric for the home tile and list rows; defaults to the first metric), `facts` (grey), `featured`, `order`, optional `flow`, `timeline`, `related`. The Markdown body holds the sections: Контекст / Ограничение / Варианты / Решение и цена / Что было потом / Результат / Что бы сделал иначе (EN: Context / Constraint / Options / Decision and cost / What happened next / Result / What I'd do differently). Page: `/cases/<slug>/`.
- Adding a case is just a new pair of files: it appears on `/cases/` (newest first, filterable by project and type), on its project page (chronological chapters), and on the home page if `featured: true` (in `order`).
- Decision logs (`timeline`): `date`, `title`, `decided`, optional `why` / `ledTo` / `rejected`, `badges` (`fixed` only for a real fix; `new problem`, `reversed`, `open`), optional `id` / `see`. A `reversed` entry is drawn on a side branch that merges back at its `see` entry. Deep links: `#log-<id>`, `?filter=fixed`, `?expand=all`.

Fonts, self-hosted through `@fontsource` packages: Atkinson Hyperlegible Mono with Geist Mono for Cyrillic (mono and console accents), Onest (headings), IBM Plex Sans (body), Caveat (labels of the rough.js diagrams). Flow diagrams are drawn with `roughjs` at build time with a seed from the caption, so builds are deterministic. `/colophon/` describes how the site is made.

## Note on older CPUs

The npm scripts run Astro through `scripts/astro.mjs`. On x86-64 Linux CPUs without AVX, Astro's native compiler binding crashes with `SIGILL`; the wrapper detects this and makes it fall back to the WebAssembly build (`@astrojs/compiler-binding-wasm32-wasi`, installed because `pnpm-workspace.yaml` adds `wasm32` to `supportedArchitectures`). On other machines it just runs `astro` as usual.

The render scripts need a `chromium` binary on PATH (override with `CHROMIUM=/path/to/chrome`). Regenerate the PDFs after any CV change.

`metrics` and `highlight` are gold and reserved for measured speed/time improvements (counts, percentages and cold-vs-warm readings go to `facts`); non-measured facts go in `facts` (neutral tags). The `fixed` badge marks only entries where a real bug, mistake or incident was fixed.
