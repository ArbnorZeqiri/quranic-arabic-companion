# Architecture

## Overview

```
content/ (source of truth)          apps/web (Vue 3 + Vite)              apps/api (NestJS, planned)
├─ quran/   verified, read-only ──► lib/quran.ts ──► components          ──► progress, tutor, reviews
├─ translations/  published, read-only ──► convert-books.ts ──► typed JSON ──► āyah pages
└─ books/   markdown sources   ──► convert-books.ts ──► typed JSON ──► views
```

- **One source of truth.** Content lives in `content/`. The app never stores its own copy of Qurʾānic text or rewrites the books; it reads and renders them.
- **Static first.** The app needs no server: content is bundled, progress is kept locally. The API arrives in Stage 3 for accounts, and the app keeps working without one.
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
| Routing | vue-router | the official router; addresses without `#`, so every chapter can be shared |
| State | `ref` / `reactive` and composables; Pinia only if needed | keep it simple |
| Fonts | Self-hosted Amiri, Amiri Quran, Literata (woff2) | correct Arabic rendering, offline |
| Hosting | GitHub Pages | free, deploys from Actions |

### Reading Quran text

`apps/web/src/lib/quran.ts` is the only module that reads `content/quran/`. Al-Kahf is part of the main bundle; every other sūrah is a separate file that is fetched when a page quotes it. The module returns verses and words exactly as stored, plus `forDisplay()` for the open-tanween codepoint mapping that Amiri Quran needs. A small plugin in `apps/web/vite.config.ts` bundles only the number and text of each āyah, so the transliteration in the stored files is not published. Word-analysis data refers to words by index.

### Converting the books

`scripts/convert-books.ts` is a plain Node script rather than a Vite plugin: its output can be opened and read, and it can be tested without the app. Node runs the TypeScript directly (22.18 or newer), and the parser is our own, because the books use a small, fixed syntax and a general Markdown library would let mistakes through. One JSON file per chapter keeps each page's download small. See `docs/CONTENT.md`.

### The reader

| Address | Page |
|---|---|
| `/books/1` | contents of a book, and its PDF |
| `/books/1/3` | a chapter; also `introduction`, `appendix` and `afterword` |
| `/kahf` | the 110 āyāt of al-Kahf, by the book that explains them |
| `/kahf/18` | one āyah with a published translation, and what the book says about it, with a card for each word that it describes |
| `/practice/describe` | a drill |
| `/practice/cards/terms` | a deck of flashcards |
| `/search?q=…` | search; the address holds the query, so it can be shared |
| `/privacy` | what the app saves on the device, and what others can see |

- **Links between chapters:** the converter finds the chapter numbers in the books’ text (see `docs/CONTENT.md`), so the app only renders them. The last chapter of a book links to the next book.
- **Loading:** `apps/web/src/router.ts` loads a chapter and the sūrahs it quotes before the page opens, so a page never shows without its text and a link to a section can scroll to it.
- **Rendering:** `components/reader/BlockList.vue` has one branch for each kind of block in the schema, and `InlineText.vue` one for each kind of text. `QuranText.vue` is the only component that shows āyāt.
- **Al-Kahf:** the last chapter of each book goes through a part of the sūrah. `scripts/books/kahf.ts` finds the explanation of each āyah there, and which words each row of a word table describes. It writes only places and word indices to `kahf.json`, and the build stops when a row doesn't fit its āyah. `lib/kahf.ts` then takes the text from the chapter, so nothing is written twice.
- **GitHub Pages** only serves files that exist. The build therefore writes an `index.html` for every page, with its own title and description, and a `404.html` that opens the app for any other address.
- **Tests:** `apps/web/test/reader.test.ts` renders every page in Node. It checks that each Quran quote equals the stored text, that no markup is left over, that every internal link leads somewhere and that the links to chapters don’t change the text.

### Recitation

`/kahf/<āyah>` has a button that plays the āyah.

- **No copies:** the recordings stay on the Quran Foundation's server. `lib/recitation.ts` has only the reciter's name and the rule for the addresses. See `docs/ATTRIBUTIONS.md` for the terms.
- **Nothing before the first press:** the `Audio` object is made when someone presses “Listen”, so opening a page doesn't contact the Foundation. After that, its server sees what any web server sees, such as the reader's IP address.
- **The state comes from the browser's events,** not from the button, so it also fits when someone pauses with a headset. A failed recording is thrown away, and the next press loads it again.
- **Offline** the button stays, but a recording plays only if the browser still has it in its own cache. The Foundation's server tells the browser how long it may reuse the file. The service worker leaves requests to other sites alone.
- **`test/recitation.test.ts`** runs the player with a stand-in for the browser's audio.

### Reference pages

`/reference` lists the tables of the appendices by subject, and `/reference/<topic>` shows one subject.

- **No copies:** a topic in `apps/web/src/content/reference.ts` is only an address and a list of places: book, chapter and section, and the chapters that explain the table. `lib/reference.ts` loads those sections from the books' JSON, and `pages/TopicPage.vue` shows them with the reader's `BlockList.vue`.
- **Adding a table to an appendix:** put its section in a topic too. `apps/web/test/reference.test.ts` fails if an appendix section belongs to no topic or to two, or if a place doesn't exist. Section ids come from the headings in the books, so a changed heading needs a change here.
- **The glossary's filter** (`lib/filter.ts`) ignores capitals, vowel marks and the signs on letters. The glossary has no Latin spelling of its terms, so the filter works one out from the vowels to compare with. That spelling is never shown.

### Practice

`/practice` lists the drills, and `/practice/<drill>` is one drill, in rounds of ten questions.

- **Questions come from the books.** `content/practice.ts` holds only the title of each drill and the chapters that teach it. `lib/practice.ts` makes a question from each row of a table, so the answers are written only once. Words of al-Kahf come through the same cards as the āyah pages, and verbs from the tables of Books 2 and 6. `apps/web/test/practice.test.ts` compares every answer with the table.
- **No question where the book is not clear:** a value that isn't one of the choices, such as an empty column, gives no question. What a table adds in brackets, such as “naṣb (in place)”, is shown with the answer. There is no question about the gender of the name of Allah, or of a broken plural, which can be treated as feminine in a sentence.
- **Two ways to answer:** choosing options (`ChoiceFields.vue`) and putting tiles in places (`PlaceFields.vue`). Tiles are buttons that go to the next empty place, so they work by touch, mouse and keyboard without dragging.
- **Roots and patterns:** `lib/roots.ts` puts a root into a pattern and compares the result with the word. The pattern drill only asks about nouns whose pattern can be seen in this way, so not about نَارٌ on فَعَلٌ, where a weak letter changed. The other options are the patterns nearest to the right one, without any that the word would fit too.
- **A second root** that a book gives only in its text, as for اِتَّخَذَ, is in `data/second-roots.ts` with its chapter. The root drill accepts both roots and links the chapter.
- **A round** has up to five questions that went wrong the last time, then new ones in the order of the sūrah. A round goes on after a look at another page, until the app is closed, and its result stays until the reader starts another one or goes back to the list of drills.
- **`lib/practice-results.ts`** saves whether the last answer to each question was right.

### Flashcards

`/practice/cards/<deck>` goes through the cards of a deck that are due, then up to ten new ones a day.

- **A card is a row of a table in the books.** `content/decks.ts` says which tables belong to a deck and which column is the front. `lib/decks.ts` loads them. If two tables explain the same word, as for حَتَّى, each has its own question, so there are two cards.
- **When a card comes back** is decided by FSRS-6 (`lib/fsrs.ts`), the method that Anki uses too. It is one small file without a dependency, and `test/fsrs.test.ts` compares it with the test values of the reference implementation.
- **`lib/card-schedule.ts`** saves what is known about each card. The id of a card is its deck and its front, and the heading before the table where `content/decks.ts` names one. So a change of these in the book makes a new card. The old one is forgotten when the deck is opened.
- **Days** start at four in the morning where the reader is (`lib/days.ts`), so an evening that ends after midnight counts as one day. A card that comes back in two days is due from that morning on, whatever the hour of the last answer.

### Daily goal

- **What counts:** `lib/study-time.ts` adds ten seconds at a time while a chapter, an āyah, a reference table, a drill or a deck is open and in view, until three minutes after the last touch, key, scroll or mouse movement. Two windows side by side count once.
- **`lib/daily-goal.ts`** saves the goal, the seconds of the last day and the days on which the goal was reached. A new goal decides about today, and takes no earlier day away. Today breaks the row of days only when it is over.
- **`lib/clock.ts`** is a reactive clock, so a page that stays open overnight shows the new day.

### Offline

- **What is saved:** on the first visit, a service worker (`apps/web/offline/service-worker.js`) saves the whole app on the device, about 1.5 MB to download. The PDFs are not saved.
- **The list of files** comes from the build: `offline/plugin.ts` writes `sw.js` with the name and checksum of every file. A new version downloads only the files that changed.
- **Newest first:** a page comes from the network, and from the device when there is no connection or no answer within three seconds. The other files come from the device, because their name or checksum changes with their content.
- **New versions** wait until someone chooses "Update now" or until no page of the app is open. So nothing changes while someone reads.
- **To switch it off,** publish a `sw.js` that deletes its caches and calls `self.registration.unregister()`. Removing the file is not enough: devices that have it keep it.
- **In the dev server** there is no service worker. Test it with `npm run build` and `npm run preview`.

### Search

`/search?q=…` searches the six books and every āyah of al-Kahf in the browser, without a search library.

- **Index:** `scripts/books/search.ts` writes `generated/en/search.json` as part of `npm run content`. A passage is a chapter, a section, a heading or an āyah block, with its texts and its address. An āyah is stored as a place (sūrah, āyah, word indices), never as text. It is a normal file of the build (about 156 KB compressed) that loads with the first search.
- **Comparing letters:** `lib/normalise.ts` reduces what someone types and every word of the index to the same plain letters: no capitals, vowel marks or signs, one form of alif, ى as ي and ة as ه. The muṣḥaf spells some words differently from standard spelling. `content/spelling.ts` holds those rules, and the converter uses the same ones to locate quotes.
- **Order:** `lib/search.ts` puts titles before running text, and in each of them phrases before whole words, and whole words before parts of words.
- **Roots:** a root written letter by letter (ك ت ب or ك-ت-ب) finds only the words to which a book gives that root. Written as one word (كتب), it is searched both ways. See `docs/CONTENT.md`.
- **Quoted āyāt:** an Arabic search also needs the other sūrahs that the books quote (about 209 KB compressed). They load after the index, and the page shows what it has found until then.
- **Marks:** only whole words are marked, because a mark inside an Arabic word can break the joining of its letters.
- **Tests:** `scripts/books/search.test.ts` checks the index, and `apps/web/test/search.test.ts` the searches, the page and that every result leads to an existing place.

### What the app keeps on the device

There are no accounts and no server, so everything is in the browser's `localStorage`.

- **`lib/storage.ts`** is the only module that touches it. `stored(name, parse)` gives a reactive object that is saved with every change. If the storage is blocked or full, the app goes on with what it has in memory, and `ProgressNote.vue` says that progress isn't saved. Every value that is read goes through `parse`, which replaces anything it doesn't know with the default, so data of an older version can't break a page.
- **`lib/progress.ts`** holds the last place in each book and the chapters marked as read.
- **`lib/practice-results.ts`**, **`lib/card-schedule.ts`** and **`lib/daily-goal.ts`** hold what the sections above describe.
- **`lib/settings.ts`** holds the text sizes and the choice of light or dark.
- **`lib/reading-place.ts`** finds the place on the page. A place is the index of a block of text in the chapter, not a number of pixels, so it survives a change of screen or text size. After an edit to the book it can be a few paragraphs off. The address `/books/1/3#continue-reading` opens a chapter at that place.
- **`pages/PrivacyPage.vue`** tells readers what is saved and which servers their browser contacts. `test/privacy.test.ts` fails when the code saves another field, uses the storage in another file, or names another server. It can't see an address that is put together from parts, or what a package does. When it fails, change the page and its date first, and the test after that.
- **Other tabs:** the browser sends them a `storage` event, and `main.ts` then reads the saved values again. It also does so when the Back button brings a page back from memory.

### Text sizes and dark mode

`lib/appearance.ts` writes the settings on the `<html>` element (`data-theme`, `data-arabic`, `data-english`), and `styles/main.css` has a rule for each value. A value without a rule changes nothing.

- **Colours** are custom properties with two values, `light-dark(on a light page, on a dark one)`. The browser picks one by `color-scheme`, which follows the device until the reader chooses, and is always light in print. The build rewrites `light-dark()` for browsers that don't know it.
- **Areas that are dark on every page** (header, top of the landing page, footer) use `--on-lapis` and `--on-gold` for text, never `--paper` or `--ink`, because those two change places in dark mode.
- **Book colours:** an element with the class `accent` and a `--book` colour gets `--accent`, which is lighter on a dark page. Text on a filled button uses `--on-accent`.
- **Before the first paint:** a small script in `index.html` reads the saved choice and sets `data-theme`, so a dark page never flashes white. Keep its storage name in step with `lib/storage.ts`; a test compares them.
- **Sizes:** `rem` grows with the English size. Arabic sizes are multiplied by `--arabic-scale`; see `docs/ARABIC-TYPOGRAPHY.md`.

## The app's own text

- **One file for each language:** `apps/web/src/messages/en.ts` has every text that doesn't come from the books. The type of that object is `Messages`, and a translation has that type, so TypeScript reports a missing text. A test fails if a template has text of its own.
- **The language is in the address:** `lib/language.ts` reads it once, when the page loads. `/sq/…` is Albanian and everything else is English. The link to the other language is a plain link, so the app starts again with the other texts, books and translation. It also saves the choice, and the plain home page then opens `/sq/`.
- **Loading:** English texts and the list of books are in the first download. The Albanian ones are loaded with `await` at the top of a file, so every file that uses them waits for them.
- **The home page's word data:** `data/kahf-1-sq.ts` holds only the Albanian texts and takes the words from `data/kahf-1.ts`.
- **Numbers and names:** a message that needs one is a function, so each language can use its own plurals.
- **Links inside a sentence:** a message marks them with a tag, such as `<report>Report it</report>`. `components/MessageText.vue` gives each tag to the slot with that name, and the page draws the link there.
- **Where it is used:** the app imports `messages` and the functions for titles from `lib/language.ts`. `vite.config.ts` gets the same titles from `content/titles.ts`, for the HTML file of each page.

## API (Stage 3)

NestJS modules: `auth` and `progress`, later `reviews` and `tutor`. PostgreSQL with Prisma. The tutor module calls a language model with retrieved passages from the books only, and returns the chapter references it used. Model keys stay server-side.

## Decisions

| # | Decision | Status |
|---|---|---|
| 1 | Quran text comes from the King Fahd Complex Uthmani text via quran-json, verified by checksum | accepted |
| 2 | No UI component library; hand-written CSS | accepted |
| 3 | Static site first, API later | accepted |
| 4 | Claude Code is the lead agent; Copilot takes scoped issues | accepted |
| 5 | An account is optional. Without one, progress stays on the device, as before | accepted |
| 6 | Albanian under `/sq/`, with English as the source. A translated chapter has exactly the blocks of the English one, so ids and saved progress work in both languages | accepted |
| 7 | The API runs on Vercel and its PostgreSQL database at Neon (24 December 2026). The web app stays on GitHub Pages | accepted |
| 8 | Two ways to sign in: Google first, and a link by email once there is a domain (25 December 2026). No passwords, and a token instead of a cookie, because the app and the API are on different sites: see `docs/ACCOUNTS.md` | accepted |
