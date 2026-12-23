# Roadmap

Each stage ships something usable and practises a different part of the stack.

## Stage 0: foundations (done)

- [x] Six books as PDFs, with sources in `content/books/`
- [x] Verified Quran text for Sūrat al-Kahf in `content/quran/`, with a checksum check in CI
- [x] Landing page with a working āyah explorer for al-Kahf 18:1
- [x] Agent rules (`AGENTS.md`, `CLAUDE.md`, Copilot instructions) and CI

## Stage 1: Read (Vue only, no backend)

Goal: everything in the books is readable and explorable in the browser, offline.

- [ ] **Content schema** (`apps/web/src/content/schema.ts`): `Book`, `Chapter`, `Section`, `Block` (paragraph, rule box, example table, āyah block), `AyahWordAnalysis`
- [ ] **Converter**: a Node script that turns `content/books/**.md` into typed JSON at build time, using the same custom syntax as the PDFs (see `docs/CONTENT.md`)
- [ ] **Word-analysis data for al-Kahf 1–110**, converted from the Kahf chapters of each book, extending `verify-quran.mjs` for every file
- [ ] **Router**: `/`, `/books/:book/:chapter`, `/kahf/:ayah`
- [ ] **Reader**: table of contents, chapters, rule boxes, example tables, āyah blocks, reading progress
- [ ] **Āyah explorer** for every āyah of al-Kahf, with each word card linking to the chapter that explains it
- [ ] **Search**: Arabic search that ignores vowel marks, search by root, English search
- [ ] **Reference pages**: pronouns, pointing words, the ten verb families, noun patterns, glossary
- [ ] **Settings**: Arabic and English text size, dark mode
- [ ] **PWA**: installable and readable offline

## Stage 2: Practise (still frontend)

- [ ] Drills generated from data: status / number / gender / type of a word; find the root; weigh a word on فَعَلَ; fill a family's row (ṣarf ṣaghīr)
- [ ] Flashcards with spaced repetition (FSRS), stored locally
- [ ] Daily goal and streak (20–30 minutes)
- [ ] Recitation audio per āyah, from a source whose licence permits it

## Stage 3: Ask (NestJS API)

- [ ] `apps/api` with NestJS, PostgreSQL, Prisma
- [ ] Accounts and progress sync
- [ ] Tutor: answers only from the books' content, cites the chapter, labels answers as AI, declines tafsīr and rulings, rate-limited, keys kept on the server
- [ ] Error reports and a review workflow: draft → reviewed → published
- [ ] Albanian interface and content translations

## Always

- Quran verification in CI
- Accessibility checks on every UI change
- Docs updated with every feature
