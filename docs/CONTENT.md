# Content

## Quran text

- Files: `content/quran/<number>-<name>.json`, verbatim copies of `dist/chapters/<number>.json` from the npm package `quran-json@3.1.2` (King Fahd Complex Uthmani text, riwāyah of Ḥafṣ, via QuranEnc).
- Stored today: Sūrat al-Kahf and the 50 other sūrahs that the books quote. Al-Kahf loads with the app, the others when a page quotes them.
- Protected by `content/quran/SHA256SUMS` and `scripts/verify-quran.mjs`.
- More sūrahs are added the same way: copy the file unchanged, record its checksum, never edit it. `npm run verify:quran` fails if a file has no checksum, if its number or āyah numbering is wrong, or if the books quote a sūrah that is not stored.
- **Encoding note.** The source uses U+0657, U+065E and U+0656 for open fatḥatān, ḍammatān and kasratān. Amiri Quran draws U+08F0, U+08F1 and U+08F2 instead, so `forDisplay()` maps them at render time.

## Published translations

- **Files:** `content/translations/<id>.csv`, each a complete, unchanged download from QuranEnc.com with its own ID and version in the first lines. `content/translations/README.md` names the publisher and says how to store a newer version, and `docs/ATTRIBUTIONS.md` has the terms.
- **Stored today:** `english_saheeh`, the English translation of the Noor International Center. It was chosen because it puts the words it adds in square brackets, which helps a learner to compare it with the Arabic. `albanian_rwwad`, the Albanian translation of the Rowwad Translation Center, is for the Albanian pages. QuranEnc has two in Albanian; this one is newer and still maintained.
- **Why the CSV file:** QuranEnc's API also returns the Arabic text, and storing that would make a second copy of the Quran.
- **In the app:** `npm run content` writes only al-Kahf to `generated/en/kahf-translation.json` and `generated/sq/kahf-translation.json` (the type is `Translation` in `schema.ts`). `scripts/books/translation.ts` reads the file and takes the marks of the footnotes, such as `[779]`, out of the text.
- **On the page:** `/kahf/:ayah` shows it directly under the āyah with `TranslationText.vue`: every letter, bracket and footnote as in the source, with the publisher, the version and a link. The landing page credits it too. The book's own rendering stands further down, under "What Book N says", and says that AI wrote it.
- **Checks:** `npm run verify:quran` compares the checksum and fails if an āyah, a footnote or its mark is missing. `npm test` puts every āyah together again and compares it with the file.
- **New versions:** QuranEnc's terms ask us to keep the copy up to date. `npm run check:translations` compares its version with QuranEnc's list. GitHub runs it on the 3rd of every month (`.github/workflows/translations.yml`), without Claude or any other agent. If the version is different, or if the check can't be made, the run fails, and GitHub emails the person who last changed the schedule in that file. A person then replaces the file as `content/translations/README.md` describes. GitHub switches the schedule off after 60 days without activity in the repository, and it can be switched on again under Actions.
- The books' own English meanings (`MEAN:`) are something else: AI wrote them, to explain the grammar.

## Book sources (`content/books/b1` … `b6`)

Each book folder has a `meta.json` (title, colour, file name) and chapter files `NN-name.md` read in order. They are Markdown with a few extensions:

| Syntax | Meaning |
|---|---|
| `# Title` | chapter (numbered); `# *Title` = unnumbered (introductions, appendices) |
| `:::rule Title` … `:::` | a box; kinds: `rule`, `note`, `tip`, `warn`, `quran`, `summary` |
| `EX: arabic \| transliteration \| english` | a row in an example table; consecutive lines form one table. The transliteration may be left out |
| `AR: arabic \|\| english` | a large centred Arabic line; the translation may be left out |
| `<p class="lead">…</p>` | the opening paragraph of a chapter |
| `**bold**`, `*italic*`, `\*` | as in Markdown; `<strong>` and `<em>` mean the same |
| `Chapter 4`, `Chapters 4–5`, `Book 2, Chapter 4` | becomes a link to that chapter (see below) |
| `AYAH: 18:5` then `MEAN: …` | an āyah block: text from the Quran file, meaning in plain English |
| `{q:2:255}` | inline quote of a whole āyah |
| `{q:2:255\|لا إله إلا هو}` | inline quote of part of an āyah, located by its letters (written without vowels) and printed exactly as in the source |

AI wrote the Arabic outside these tokens, in standard spelling with full vowels. New Quranic text must always be a token. Many older phrases are not tokens yet: see [issue 13](https://github.com/ArbnorZeqiri/quranic-arabic-companion/issues/13).

### From Markdown to JSON

`npm run content` runs `scripts/convert-books.ts`, which writes the books as JSON to `apps/web/src/content/generated/en/` (not in git; a translation gets a folder of its own, such as `sq/`). It also runs before the dev server, the typecheck and the build; after changing a book source while the dev server runs, run it again by hand. The types are in `apps/web/src/content/schema.ts`.

- The converter knows only the syntax above. Anything else stops the build with the file and line. Paragraphs, list items and table rows each take one line, and an empty line follows every block except a heading.
- A chapter's address is its printed number, or `introduction`, `appendix` or `afterword`.
- A `{q:…}` quote becomes the sūrah, the āyah and the indices of its words, so the app reads the text from `content/quran/`. The letters in the token only locate the quote and never enter the JSON. Write them in standard spelling without vowels. Word by word they must match exactly one place in the āyah; `scripts/books/quran.ts` lists the spellings that may differ from the muṣḥaf.
- A chapter number in the text becomes a link, and the words stay as they are. Without a book it means a chapter of the same book. The build stops if the chapter doesn't exist, or if a sentence names a book and a chapter in any other way than `Book 2, Chapter 4`, because the link could then go to the wrong book. Titles hold no links. A book without a chapter number, as in “(Book 3)”, and words such as “the next chapter” stay plain text.
- **Translated books** are in `content/books/bN/sq/`, with the same file names. Every line must say the same as the English line with that number: `scripts/books/compare.ts` compares the Arabic, quotes, numbers, links and grammar terms, and `npm run check:books` lists every difference. It also lists lines in which the terms, the Arabic or the numbers have another order than in English. The build accepts those, because a sentence can need another order, but “rafʿ” and “naṣb” in the wrong places would look the same, so read them again. The converter then gives the translated chapter the ids of the English one, and its tables the English text (`source`), by which the app finds columns and answers. A language is left out of the output until all six books are there. The rules for translators are in `docs/ALBANIAN.md`.
- `npm test` checks the syntax rules, turns each converted book back into Markdown to compare it with its source, and checks that chapter addresses stay the same.

### From JSON to PDF

`npm run print` makes the six PDFs again, and `npm run print 1 4` only those two. It needs an installed Chrome or Edge.

- The page `apps/web/print/` shows a whole book with the components of the reader, so the PDFs say the same as the app, and their āyāt come from `content/quran/`. The page exists only in the dev server.
- The script prints each book twice, because the page numbers of the contents are known only after the first time. Then it adds the bookmarks (`scripts/books/pdf.ts`).
- `content/books/pdfs.json` records the edition date and the text that each PDF was made from. `npm test` fails if a book changes without a new PDF. So after a correction, run `npm run print` and commit the PDFs with it.
- Look at the new PDFs before you commit them. No test sees whether a page looks right.

### Roots for the search

The search index (`generated/en/search.json`) takes roots only from what the books write, never from the letters of a word. A word gets a root in three cases:

- it stands in a table that has a "Root" column. With several words and several roots in one row, they are paired in order, and a cell that can't be paired stops the build
- the root follows it directly: `word (root)` or `word → root`
- it is an example under a paragraph that names one root and ends in "builds:"

Two roots with a slash between them are two views, and both are kept. Any other place that writes out a root only mentions it, and the search lists it separately. Today the books write out 191 roots, and 175 of them have words: 293 different words in all. Most words therefore have no stated root, and the search page says so.

## Word-analysis data

Modelled on `apps/web/src/data/kahf-1.ts`:

```ts
interface AnalysedWord {
  token: number          // index of the word in the āyah split on spaces
  parts: WordPart[]      // attached particles and pronouns are separate parts
}
interface WordPart {
  label: string          // standard spelling with full vowels, e.g. 'عَبْدِ'
  kind: 'ism' | 'fi‘l' | 'ḥarf'
  pronoun?: boolean
  gloss: string
  status?: string; number?: string; gender?: string; type?: string; root?: string
  role: string           // one or two sentences from the book's analysis
}
```

This file is only used on the landing page. The pages of the āyāt (`/kahf/:ayah`) take their cards from the word tables in the Kahf chapters, so there is no second copy to keep in step. `apps/web/src/data/kahf-roots.ts` adds the roots that Book 2 states for words in āyāt 1–10, with the place where it states them.

The Kahf chapters of the six books cover all 110 āyāt, but not every word:

| Āyāt | Book | What it gives |
|---|---|---|
| 1–10 | 1 | a table of every word |
| 11–20 | 2 | a table of the verbs and nouns, without particles and pronouns |
| 21–31 | 3 | a table of the sentences in every āyah, with notes |
| 32–59 | 4 | notes on phrases |
| 60–82 | 5 | notes on phrases |
| 83–110 | 6 | a table of the important words |

A few neighbouring āyāt share one analysis (for example 89 and 90). The app shows only what the books say. A fact that they don't give, such as a root, is left out, and a word that they don't analyse is labelled as such.

Every new data file with token indices must be added to `verify-quran.mjs` so that they are checked. `generated/kahf.json` is not one of them: the converter makes its indices from the word tables, and stops if a row fits no word of its āyah or stands in the wrong order.

## Review states (later)

`draft` → `reviewed` (a teacher has checked it) → `published`. AI-generated content always starts as `draft`. Until this workflow exists, the rule in `AGENTS.md` applies: AI-written content may be published with the notice below.

## Written by AI, not checked by a teacher

AI wrote all six books and the word analyses taken from them. As of 23 December 2026, no person who teaches Arabic has checked them. The owner decided to publish them anyway, because no reviewer is available, after a review with AI. The site must say both things, that AI wrote them and that no teacher has checked them, wherever it shows a book's text, its PDF or an analysis taken from it. The PDFs say both on the cover, on page 2 and at the foot of every page. The mistakes found in that review are corrected in `content/books/`, and in the PDFs that have an edition date on the cover. Older PDFs still contain them, and the site says so. When a person who knows Arabic grammar has checked a book, record here which book and when, and change the notice to name only the books that are left unchecked. That AI wrote the books stays on the site after a check. Ask that person before writing down their name: this repository is public.
