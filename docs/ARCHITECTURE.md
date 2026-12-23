# Architecture

## Overview

```
content/ (source of truth)          apps/web (Vue 3 + Vite)              apps/api (NestJS, planned)
├─ quran/   verified, read-only ──► lib/quran.ts ──► components          ──► progress, tutor, reviews
└─ books/   markdown sources   ──► convert-books.ts ──► typed JSON ──► views
```

- **One source of truth.** Content lives in `content/`. The app never stores its own copy of Qurʾānic text or rewrites the books; it reads and renders them.
- **Static first.** Stages 1 and 2 need no server: content is bundled, progress is kept locally. The API arrives in Stage 3 for things that genuinely need one.
- **Typed content.** Every piece of content has a TypeScript type, and the converter fails the build if a book source does not match it.

## Monorepo

npm workspaces, `apps/*`. Shared packages (`packages/content` for the schema, shared between web and API) will be added when the API arrives; until then the schema lives in `apps/web/src/content/`.

## Web app

| Concern | Choice | Why |
|---|---|---|
| Framework | Vue 3.5, `<script setup>`, Composition API | learning goal; small and fast |
| Build | Vite 8 | default for Vue |
| Language | TypeScript, strict | learning goal; content types |
| Styling | Plain scoped CSS + custom properties | learning goal; full control over Arabic typography |
| Routing | vue-router (Stage 1) | |
| State | `ref` / `reactive` and composables; Pinia only if needed | keep it simple |
| Fonts | Self-hosted Amiri, Amiri Quran, Literata (woff2) | correct Arabic rendering, offline |
| Hosting | GitHub Pages | free, deploys from Actions |

### Reading Quran text

`apps/web/src/lib/quran.ts` is the only module that reads `content/quran/`. It returns verses and words exactly as stored, plus `forDisplay()` for the open-tanween codepoint mapping that Amiri Quran needs. A small plugin in `apps/web/vite.config.ts` bundles only the number and text of each āyah, so the transliteration in the stored files is not published. Word-analysis data refers to words by index.

### Converting the books

`scripts/convert-books.ts` is a plain Node script rather than a Vite plugin: its output can be opened and read, and it can be tested without the app. Node runs the TypeScript directly (22.18 or newer), and the parser is our own, because the books use a small, fixed syntax and a general Markdown library would let mistakes through. One JSON file per chapter keeps each page's download small. See `docs/CONTENT.md`.

## API (Stage 3)

NestJS modules: `auth`, `progress`, `reviews`, `tutor`. PostgreSQL with Prisma. The tutor module calls a language model with retrieved passages from the books only, and returns the chapter references it used. Model keys stay server-side.

## Decisions

| # | Decision | Status |
|---|---|---|
| 1 | Quran text comes from the King Fahd Complex Uthmani text via quran-json, verified by checksum | accepted |
| 2 | No UI component library; hand-written CSS | accepted |
| 3 | Static site first, API later | accepted |
| 4 | Claude Code is the lead agent; Copilot takes scoped issues | accepted |
