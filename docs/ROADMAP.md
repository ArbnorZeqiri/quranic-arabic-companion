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
10. [x] **A published translation.** Each āyah of al-Kahf has the English translation of the Noor International Center from QuranEnc.com under it, unchanged and with its footnotes. The books' own renderings, which AI wrote, stay with the explanation.

### Left open in Stage 1

- **The word cards don't link to the grammar chapter that explains the word.** The books don't say which grammar chapter explains a word, so each page links to the chapter that explains its āyah.
- **Wide tables on a phone:** the first column stays in view while the table scrolls sideways, but the column headings move away with the page.
- **No person has checked that each card is attached to the right word.** The converter stops when a table row fits no word of its āyah, tests list every row that belongs to two words, and AI agents reviewed the result.
- **Not tested:** Safari, Firefox, a real phone and a screen reader.

## Stage 2: Practise (still frontend)

Goal: a learner can practise what the books teach, on the words of al-Kahf, in short rounds on a phone and offline.

Every question and every answer comes from the books, nearly always from a table. Nothing is made up for the drills. Where a table leaves a column empty, there is no question about it, and where the books give a word two roots, both are right. Every page says that AI wrote the answers and that no teacher has checked them.

1. [x] **Word drills.** A page with all drills (`/practice`) and rounds of ten words (`/practice/:drill`): ism, fiʿl or ḥarf, and the status, number, gender and type of an ism, for every word of al-Kahf 1–10. Wrong words come back, and the results stay on the device.
2. [x] **Root, pattern and verb drills.** Find the root letters of the words that Books 1, 2 and 6 analyse; choose the pattern of a noun (weigh it on فَعَلَ); put the forms of a verb in their places (ṣarf ṣaghīr).
3. [x] **Flashcards** with spaced repetition (FSRS), stored on the device: 128 cards in seven decks (`/practice/cards/:deck`), such as grammar terms, particles, pronouns and verb families.
4. [x] **Daily goal and days in a row** on `/practice`: 10, 20 or 30 minutes, or no goal. Drills, flashcards and reading count.
5. [x] **Recitation audio per āyah** of al-Kahf, played from the Quran Foundation's server. See “Recitation audio” below.

### Recitation audio

Checked on 24 December 2026:

- **Quran Foundation** (Quran.com) is the only source found with written terms that cover this. Its [developer terms](https://api-docs.quran.foundation/legal/developer-terms/) (20 November 2026) let a website play recordings from its servers if the site credits the Foundation and the reciter. Copies on our own server may be kept for a week at most. A reader may download recordings to listen offline, under more conditions. Whether the duties for websites in section 2.2 also cover an app that only plays them isn't clear: see `ATTRIBUTIONS.md`. Each time someone plays an āyah, their browser contacts the Foundation's server.
- **alquran.cloud** allows streaming and downloads for personal and educational use, but says that it can't give permission for a specific use. The reciters keep their rights.
- **EveryAyah** has one file per āyah but states no licence.
- **King Fahd Complex:** its new website, still in a trial version, has no audio page.

The owner chose the Foundation's recordings on the same day, and decided to publish them knowing that it isn't clear whether sections 2.2 and 3.2 of its terms apply (see `ATTRIBUTIONS.md`). The button can be taken off quickly if the Foundation objects. Its other reciters are possible too, but some of their files come from EveryAyah.

## Stage 3: Albanian and accounts

Two parts that don't depend on each other. The owner decided on both on 24 December 2026.

### Albanian (no server)

Goal: everything that the app has in English is there in Albanian too, under `/sq/`: the interface, the six books, the āyah pages, drills, flashcards, reference tables and search. Both languages share the progress on the device.

AI translates the books, and no teacher has checked the result, so every page in Albanian says both. The rules and the list of terms are in `docs/ALBANIAN.md`.

1. [x] **All interface text in one place** (`apps/web/src/messages/`), so that a page holds no text of its own.
2. [x] **A published Albanian translation** of al-Kahf from QuranEnc.com, stored unchanged and checked like the English one.
3. [x] **Translated books in the converter**, which compares each chapter with the English one and stops if a line, an Arabic word, an āyah, a number or a link differs.
4. [x] **The six books in Albanian,** published together. An AI agent translated each book, and a second one compared it with the English.
5. [x] **Switch it on:** the pages under `/sq/`, a language link on every page, drills, cards and search in Albanian, all of it offline too.

Not part of this stage: PDFs in Albanian.

### Accounts and progress sync (NestJS API)

Goal: a learner who wants to can sign in and find the same progress on every device. Without an account, everything keeps working as it does today, and the progress stays on the device.

1. [ ] `apps/api` with NestJS, PostgreSQL and Prisma, tested in CI
2. [ ] Register the app at Google and see whether Google accepts its addresses and wants terms of service, before the sign-in is built ([why](ACCOUNTS.md#2-google))
3. [ ] Accounts: sign in with Google ([how it works](ACCOUNTS.md)), sign out on one or all devices, get a copy of the saved data, delete the account
4. [ ] Sync: reading places, chapters marked as read, drill results, flashcard schedules and study time. When two devices differ, nothing that was learned gets lost.
5. [ ] The privacy page says which data is stored, where and for how long
6. [ ] Put it online: the API on Vercel and the database at Neon, as the owner decided
7. [ ] Sign in with a link by email too, once there is a domain for it

Only the owner can do some of this: register the app at Google, create the projects at Vercel and Neon, enter the secrets there, and later choose a service that sends emails, which needs a domain of its own. The list is in [ACCOUNTS.md](ACCOUNTS.md).

## Later

- Tutor: answers only from the books' content, cites the chapter, labels answers as AI, declines tafsīr and rulings, rate-limited, keys kept on the server
- Error reports and a review workflow: draft → reviewed → published

## Always

- Quran verification in CI
- Accessibility checks on every UI change
- Docs updated with every feature
