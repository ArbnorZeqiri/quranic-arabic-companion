// Checks that a translated chapter can't differ from the English one unnoticed.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test } from 'node:test'
import type { Block } from '../../apps/web/src/content/schema.ts'
import { compareLines, findReordered } from './compare.ts'
import { convertBook, countChapters, type BookMeta } from './convert.ts'
import { albanian, english } from './languages.ts'
import { buildSearchIndex } from './search.ts'
import { readBooks, readQuran, readTranslatedBook, root, sourceOf } from './sources.ts'
import { joinWithSource } from './translated.ts'

const quran = readQuran()
const counts = new Map([[1, 9], [2, 9]])
const numbers = { english: { book: 1, counts }, translated: { book: 1, counts, language: albanian } }

const file = (text: string) => ({ name: 'test.md', text })
const compare = (source: string, translated: string) =>
  compareLines(file(source), file(translated), quran, numbers).map(({ line, message }) => `${line}: ${message}`)

/** Every message must be about this. A changed word gives two: one is missing and one is new. */
function assertRefused(source: string, translated: string, message: RegExp) {
  const found = compare(source, translated)
  assert.ok(found.length > 0, `nothing found in: ${translated}`)
  for (const text of found) assert.match(text, message)
}

test('a translation with the same content is accepted', () => {
  const pairs = [
    ['The word كِتَابٌ is **singular** (Chapter 3).', 'Fjala كِتَابٌ (Kapitulli 3) është **njëjës**.'],
    ['See Book 2, Chapter 4 and Chapters 5–6.', 'Shihni Librin 2, Kapitullin 4 dhe Kapitujt 5–6.'],
    ['Two ḥurūf cause jarr on both isms', 'Dy ḥarf-e e çojnë në jarr secilin ism'],
    ['| **Rafʿ** | the 3 doers |', '| **Rafʿ-i** | 3 vepruesit |'],
    ['EX: كِتَابٌ | kitābun | a book', 'EX: كِتَابٌ | kitābun | një libër'],
    ['EX: {q:18:1} | — | the first āyah', 'EX: {q:18:1} | — | ajeti i parë'],
    ['<p class="lead">A lead.</p>', '<p class="lead">Një hyrje.</p>'],
  ]
  for (const [source, translated] of pairs) assert.deepEqual(compare(source!, translated!), [], translated)
})

test('a change of the Arabic, a quote, a number or a term is refused', () => {
  assertRefused('the word كِتَابٌ', 'fjala كِتَابٍ', /^1: Arabic (?:missing|not in English): /)
  assertRefused('see {q:18:1} here', 'shihni {q:18:2} këtu', /quotes of the Quran/)
  assertRefused('there are 14 persons', 'janë 13 veta', /numbers/)
  assertRefused('verbs of Family III', 'foljet e Familjes IV', /Roman numbers/)
  // The mistake that is the easiest to make and the hardest to see.
  assertRefused('the object is in naṣb', 'kundrinori është në rafʿ', /terms/)
  assertRefused('EX: كِتَابٌ | kitābun | a book', 'EX: كِتَابٌ | kitabun | një libër', /transliteration must stay "kitābun"/)
  assertRefused('AYAH: 18:5', 'AYAH: 18:6', /must be the same as in English/)
})

test('a link to another chapter or book is refused', () => {
  assertRefused('see Chapter 3 and 4 words', 'shihni Kapitullin 4 dhe 3 fjalë', /links to "1\/4", the English line to "1\/3"/)
  assertRefused('see Chapter 3 now', 'shihni kapitullin 3 tani', /links to "", the English line to "1\/3"/)
})

test('a different structure is refused, with the line', () => {
  assert.match(compare('One\n\n- Two', 'Një\n\nDy')[0]!, /^3: must start like the English line: - Two/)
  assert.match(compare('One\n\nTwo', 'Një')[0]!, /^2: the English file has 3 lines, this one 1/)
  assertRefused('| a | b |', '| a |', /has 1 parts, the English line 2/)
  assertRefused('| a | b |', '| a | |', /part 2: must not be empty/)
})

test('a line that nobody translated is refused', () => {
  assertRefused('This whole line is still English', 'This whole line is still English', /is not translated/)
})

const meta: BookMeta = { num: 1, title: '', short: '', subtitle: '', ar_title: '', accent: '', file: '', blurb: '' }
const convert = (text: string, language = english) =>
  convertBook(meta, [file(text)], quran, new Map([[1, countChapters([file(text)])]]), language)

test('a translated chapter gets the addresses and the table text of the English one', () => {
  const source = convert('# One\n\n## The root\n\n### More\n\n| Word | Root |\n|---|---|\n| كِتَابٌ book | ك ت ب |\n\n# *Appendix: Tables\n\nEnd')
  const translated = convert('# Një\n\n## Rrënja\n\n### Më shumë\n\n| Fjala | Rrënja |\n|---|---|\n| كِتَابٌ libër | ك ت ب |\n\n# *Shtojcë: tabelat\n\nFund', albanian)
  const { book, chapters } = joinWithSource(translated, source)

  assert.deepEqual(chapters.map(({ id }) => id), ['1', 'appendix'])
  assert.deepEqual(book.chapters[0]!.sections, [{ id: 'the-root', title: ['Rrënja'] }])
  const [heading, table] = chapters[0]!.sections[0]!.blocks as [Block & { type: 'heading' }, Block & { type: 'table' }]
  assert.equal(heading.id, 'more')
  assert.deepEqual(table.source, { header: ['Word', 'Root'], rows: [['كِتَابٌ book', 'ك ت ب']] })

  // The search finds the "Root" column by the English text.
  const roots = buildSearchIndex([book], chapters, albanian).roots
  assert.deepEqual(roots.map(({ letters, places }) => [letters, places[0]!.words]), [['ك ت ب', ['كِتَابٌ']]])
})

test('every translated chapter agrees with the English one', () => {
  const books = readBooks()
  const all = new Map(books.map(({ meta, files }) => [meta.num, countChapters(files)]))
  for (const book of books) {
    for (const translated of readTranslatedBook(book, albanian)?.files ?? []) {
      const place = { book: book.meta.num, counts: all }
      const found = compareLines(sourceOf(translated, book), translated, quran, {
        english: place,
        translated: { ...place, language: albanian },
      })
      assert.deepEqual(found, [], translated.name)
    }
  }
})

const inBook1 = { book: 1, counts: new Map([[1, 14]]) }
const check = (english: string, translated: string) => {
  const [source, translation] = [{ name: 'en', text: english }, { name: 'sq', text: translated }]
  return {
    errors: compareLines(source, translation, quran, { english: inBook1, translated: { ...inBook1, language: albanian } }).map(({ message }) => message),
    notes: findReordered(source, translation).map(({ message }) => message),
  }
}

test('Arabic phrases, endings and verb families must be the same', () => {
  const wrong: [english: string, translated: string][] = [
    ['The كِتَابُ اللَّهِ is here.', 'Këtu është اللَّهِ كِتَابُ.'],
    ['EX: كِتَابُ اللَّهِ | kitābu llāhi | the Book of Allah', 'EX: اللَّهِ كِتَابُ | kitābu llāhi | Libri i Allahut'],
    ['It ends in *-un*.', 'Mbaron me *-an*.'],
    ['Family V is long.', 'Familja X është e gjatë.'],
    ['Families I, V and X', 'Familjet I, V dhe IX'],
    ['the pattern *fāʿil*', 'modeli *mafʿūl*'],
  ]
  for (const [english, translated] of wrong) assert.notDeepEqual(check(english, translated).errors, [], translated)

  const right: [english: string, translated: string][] = [
    ['The verbal nouns of IV and X, as I said.', 'Emrat prejfoljorë të Familjeve IV dhe X, siç thashë.'],
    ['AR: نِعْمَ + doer (with الْ)', 'AR: نِعْمَ + vepruesi (me الْ)'],
    ['an ending like *-ed*', 'një mbaresë si *-va*'],
  ]
  for (const [english, translated] of right) assert.deepEqual(check(english, translated), { errors: [], notes: [] }, translated)
})

test('another order is a note, because it can be right', () => {
  const [english, translated] = ['The doer is in rafʿ, the object in naṣb.', 'Vepruesi është në naṣb, kundrinori në rafʿ.']
  assert.deepEqual(check(english, translated), { errors: [], notes: ['terms in English: rafʿ naṣb | here: naṣb rafʿ'] })
  assert.equal(check('from 3 to 7', 'nga 7 te 3').notes.length, 1)
  assert.equal(check('rafʿ and rafʿ', 'rafʿ').notes.length, 1)
})

test('chapters without a meta.json stop the build', () => {
  // Inside the repository, because the folder of a book is written from there.
  const folder = mkdtempSync(join(root, 'node_modules/.book-'))
  try {
    const book = { ...readBooks()[0]!, folder: relative(root, folder) }
    assert.equal(readTranslatedBook(book, albanian), undefined)
    mkdirSync(join(folder, 'sq'))
    assert.equal(readTranslatedBook(book, albanian), undefined)
    writeFileSync(join(folder, 'sq/01-words.md'), '# Fjalët')
    assert.throws(() => readTranslatedBook(book, albanian), /has chapters but no meta\.json/)
  } finally {
    rmSync(folder, { recursive: true })
  }
})
