# Roadmap

Each stage ships something usable and practises a different part of the stack.

## Stage 0: foundations (done)

- [x] Six books as PDFs, with sources in `content/books/`
- [x] Verified Quran text for Sūrat al-Kahf in `content/quran/`, with a checksum check in CI
- [x] Landing page with a working āyah explorer for al-Kahf 18:1
- [x] Agent rules (`AGENTS.md`, `CLAUDE.md`, Copilot instructions) and CI

## Stage 1: Read (Vue only, no backend)

Goal: a learner can study all six books on a phone, offline, and open any āyah of al-Kahf to see what the books say about it.

**Written by AI, not checked by a teacher:** AI wrote all six books. As of 23 December 2026, no person who teaches Arabic has checked them, and no reviewer is available. The owner decided to publish anyway. Every page that shows a book's text or analyses says so.

Every merge publishes, so each release is useful by itself. All of them work at 390px without sideways scrolling and by keyboard, and show Arabic right to left.

1. [x] **Read Book 1.** Content schema (`apps/web/src/content/schema.ts`), converter from `content/books/**.md` to typed JSON with the same custom syntax as the PDFs, router (`/`, `/books/:book`, `/books/:book/:chapter`), and a reader with contents, sections, rule boxes, example tables, āyah blocks, and previous and next links.
2. [x] **Explore al-Kahf 1–10.** A page for each āyah (`/kahf/:ayah`) with a card for every word, converted from Book 1, and a link to the chapter that explains the āyah. Roots and verb families are added where Book 2 gives them.
3. [x] **Read Books 2–6** in the same reader, with links between chapters and books: “see Chapter 6” opens that chapter, “Book 5” opens that book, and the end of a book leads to the next one.
4. [x] **Keep my place.** Continue where you stopped and mark chapters as read, stored on the device.
5. [x] **Text size and dark mode.** Arabic and English sizes change separately.
6. [x] **Offline.** Installable, with every chapter readable without a connection. The PDFs still need one.
7. [x] **Explore al-Kahf 11–110.** Word cards, sentence tables and notes, exactly as far as the books go (see `docs/CONTENT.md`). Each page links to its chapter, and a word that the books don't analyse says so.
8. [x] **Search.** Arabic without vowel marks, by root, and in English, in all six books and Sūrat al-Kahf (`/search?q=…`). A root finds only the words to which a book gives that root.
9. [x] **Reference pages.** Pronouns, pointing words, the ten verb families, noun patterns, a glossary with a filter, and the rest of the tables in the six appendices, sorted by subject (`/reference`).

### Left open in Stage 1

- **The word cards don't link to the grammar chapter that explains the word.** The books don't say which grammar chapter explains a word, so each page links to the chapter that explains its āyah.
- **Wide tables on a phone:** the first column stays in view while the table scrolls sideways, but the column headings move away with the page.
- **No person has checked that each card is attached to the right word.** The converter stops when a table row fits no word of its āyah, tests list every row that belongs to two words, and AI agents reviewed the result.
- **Not tested:** Safari, Firefox, a real phone and a screen reader.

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
