# Content

## Quran text

- Files: `content/quran/<number>-<name>.json`, verbatim copies of `dist/chapters/<number>.json` from the npm package `quran-json@3.1.2` (King Fahd Complex Uthmani text, riwāyah of Ḥafṣ, via QuranEnc).
- Stored today: Sūrat al-Kahf and the 50 other sūrahs that the books quote. The app loads only al-Kahf so far.
- Protected by `content/quran/SHA256SUMS` and `scripts/verify-quran.mjs`.
- More sūrahs are added the same way: copy the file unchanged, record its checksum, never edit it. `npm run verify:quran` fails if a file has no checksum, if its number or āyah numbering is wrong, or if the books quote a sūrah that is not stored.
- **Encoding note.** The source uses U+0657, U+065E and U+0656 for open fatḥatān, ḍammatān and kasratān. Amiri Quran draws U+08F0, U+08F1 and U+08F2 instead, so `forDisplay()` maps them at render time.

## Book sources (`content/books/b1` … `b6`)

Each book folder has a `meta.json` (title, colour, file name) and chapter files `NN-name.md` read in order. They are Markdown with a few extensions, originally used to typeset the PDFs:

| Syntax | Meaning |
|---|---|
| `# Title` | chapter (numbered); `# *Title` = unnumbered (introductions, appendices) |
| `:::rule Title` … `:::` | a box; kinds: `rule`, `note`, `tip`, `warn`, `quran`, `summary` |
| `EX: arabic \| transliteration \| english` | a row in an example table; consecutive lines form one table. The transliteration may be left out |
| `AR: arabic \|\| english` | a large centred Arabic line; the translation may be left out |
| `<p class="lead">…</p>` | the opening paragraph of a chapter |
| `**bold**`, `*italic*`, `\*` | as in Markdown; `<strong>` and `<em>` mean the same |
| `AYAH: 18:5` then `MEAN: …` | an āyah block: text from the Quran file, meaning in plain English |
| `{q:2:255}` | inline quote of a whole āyah |
| `{q:2:255\|لا إله إلا هو}` | inline quote of part of an āyah, located by its letters (vowels ignored) and printed exactly as in the source |

Arabic outside these tokens is written by hand in standard spelling with full vowels. Quranic text is never typed by hand: it is always a token.

### From Markdown to JSON

`npm run content` runs `scripts/convert-books.ts`, which writes the books as JSON to `apps/web/src/content/generated/` (not in git). It also runs before the dev server, the typecheck and the build; after changing a book source while the dev server runs, run it again by hand. The types are in `apps/web/src/content/schema.ts`.

- The converter knows only the syntax above. Anything else stops the build with the file and line. Paragraphs, list items and table rows each take one line, and an empty line follows every paragraph, list, table, group of `EX` lines, `AR` line and `AYAH` block.
- A chapter's address is its printed number, or `introduction`, `appendix` or `afterword`.
- A `{q:…}` quote becomes the sūrah, the āyah and the indices of its words, so the app reads the text from `content/quran/`. The letters in the token only locate the quote and never enter the JSON. Write them in standard spelling without vowels. Word by word they must match exactly one place in the āyah; `scripts/books/quran.ts` lists the spellings that may differ from the muṣḥaf.
- `npm test` checks the syntax rules, turns each converted book back into Markdown to compare it with its source, and checks that chapter addresses stay the same.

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

The Kahf chapters of the six books contain the analyses for all 110 āyāt in table form; converting them is a Stage 1 task. Every new data file must be added to `verify-quran.mjs` so its token indices are checked.

## Review states (Stage 3)

`draft` → `reviewed` (a teacher has checked it) → `published`. AI-generated content always starts as `draft`.
