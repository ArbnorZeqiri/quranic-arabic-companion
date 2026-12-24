// Checks the search index: where its roots come from, where its results lead, and that it holds
// no Quran text. No āyah is written here: they are read from content/quran/.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import type { Block, Book, Chapter } from '../../apps/web/src/content/schema.ts'
import type { SearchIndex } from '../../apps/web/src/content/search-index.ts'
import { convertBook, type BookMeta } from './convert.ts'
import { buildSearchIndex } from './search.ts'

const root = join(import.meta.dirname, '../..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')
const generated = 'apps/web/src/content/generated/en'

const file = read(`${generated}/search.json`)
const index = JSON.parse(file) as SearchIndex
const books = JSON.parse(read(`${generated}/books.json`)) as Book[]
const chapters = books.flatMap(({ number, chapters }) =>
  chapters.map(({ id }) => JSON.parse(read(`${generated}/${number}/${id}.json`)) as Chapter),
)
const sources = readdirSync(join(root, 'content/books'), { recursive: true, encoding: 'utf8' })
  .filter((name) => /^b\d+[\\/][^\\/]+\.md$/.test(name)) // not the translations in b1/sq/
  .map((name) => read(`content/books/${name}`))
const surahs = readdirSync(join(root, 'content/quran'))
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(read(`content/quran/${name}`)) as { id: number; verses: { id: number; text: string }[] })

/** The roots in a small chapter, with the words that got each one. */
function rootsIn(text: string): Record<string, string[]> {
  const meta: BookMeta = { num: 1, title: '', short: '', subtitle: '', ar_title: '', accent: '', file: '', blurb: '' }
  const { book, chapters } = convertBook(meta, [{ name: 'test.md', text: `# Title\n\n${text}` }], new Map(), new Map())
  const { roots } = buildSearchIndex([book], chapters)
  return Object.fromEntries(roots.map(({ letters, places }) => [letters, places.flatMap(({ words }) => words)]))
}
const table = (words: string, root: string) => `| Word | Root | Note |\n|---|---|---|\n| ${words} | ${root} | note |`

test('a table gives its words the root that stands next to them', () => {
  assert.deepEqual(rootsIn(table('كَاتِبٌ *writer*', 'ك ت ب')), { 'ك ت ب': ['كَاتِبٌ'] })
  assert.deepEqual(rootsIn(table('كَاتِبٌ، كِتَابٌ', 'ك ت ب')), { 'ك ت ب': ['كَاتِبٌ', 'كِتَابٌ'] })
  assert.deepEqual(rootsIn(table('قِيَامٌ، صِيَامٌ', 'ق و م، ص و م')), { 'ق و م': ['قِيَامٌ'], 'ص و م': ['صِيَامٌ'] })
  // two views on one word: both are kept
  assert.deepEqual(rootsIn(table('سَنَةٌ', 'س ن و / س ن ه')), { 'س ن و': ['سَنَةٌ'], 'س ن ه': ['سَنَةٌ'] })
  assert.deepEqual(rootsIn(table('فِي', '—')), {})
  assert.deepEqual(
    rootsIn('| Root | Core idea | Some words |\n|---|---|---|\n| ك ت ب | writing | كَاتِبٌ، كِتَابٌ |'),
    { 'ك ت ب': ['كَاتِبٌ', 'كِتَابٌ'] },
  )
})

test('a root column that cannot be read stops the build', () => {
  assert.throws(() => rootsIn(table('كَاتِبٌ', 'كَتَبَ')), /no root or no word/)
  assert.throws(() => rootsIn(table('writer', 'ك ت ب')), /no root or no word/)
  assert.throws(() => rootsIn(table('قِيَامٌ، صِيَامٌ، نَائِمٌ', 'ق و م، ص و م')), /3 words but 2 roots/)
})

test('in a sentence, only a word directly before its root gets it', () => {
  assert.deepEqual(rootsIn('Compare قَالَ (ق و ل)، بَاعَ (ب ي ع).'), { 'ق و ل': ['قَالَ'], 'ب ي ع': ['بَاعَ'] })
  assert.deepEqual(rootsIn('- يَعْبُدُونَ → ع ب د'), { 'ع ب د': ['يَعْبُدُونَ'] })
  assert.deepEqual(rootsIn('The word مِيزَانٌ *balance* (from و ز ن).'), { 'و ز ن': [] })
  assert.deepEqual(rootsIn('After لَنْ, يَجِدَ comes from و ج د.'), { 'و ج د': [] })
  assert.deepEqual(rootsIn('The hidden letter is و (س م و).'), { 'س م و': [] })
  assert.deepEqual(rootsIn('The root ع ل م. From it Arabic builds:\n\nEX: عَالِمٌ | ʿālimun | one who knows'), {
    'ع ل م': ['عَالِمٌ'],
  })
  assert.deepEqual(rootsIn('Take the root ع ل م and see:\n\nEX: كَاتِبٌ | kātibun | a writer'), { 'ع ل م': [] })
})

test('every root that the books write out is in the index, and no other', () => {
  const written = new Set<string>()
  for (const source of sources) {
    // three or four single letters, and not part of a longer row such as the alphabet
    for (const [run] of source.matchAll(/(?<![\u0621-\u0652])[\u0621-\u064A](?: [\u0621-\u064A](?![\u0621-\u0652]))+/g)) {
      if (run.length === 5 || run.length === 7) written.add(run)
    }
  }
  assert.ok(written.size > 150, `only ${written.size} roots found`)
  assert.deepEqual(index.roots.map(({ letters }) => letters).sort(), [...written].sort())
})

test('every word with a root stands next to that root in a book', () => {
  let count = 0
  for (const { letters, places } of index.roots) {
    for (const { passage: number, text, words } of places) {
      const passage = index.passages[number]!
      const strings = (texts: typeof passage.texts) => texts.flat().filter((piece) => typeof piece === 'string').join(' ')
      for (const word of words) {
        count++
        assert.ok(strings([passage.texts[text]!]).includes(word), `${word} is not in its text`)
      }
      // The examples of the introduction to Book 2 have their root in the sentence above them.
      const isIntroduction = passage.book === 2 && passage.chapter === 'introduction'
      const where = isIntroduction ? strings(passage.texts) : strings([passage.texts[text]!])
      assert.ok(where.includes(letters), `${words.join()} has no root ${letters} in its text`)
    }
  }
  assert.ok(count > 300, `only ${count} words have a root`)
})

test('every address in the index exists in its book', () => {
  const headings = (blocks: Block[]): string[] =>
    blocks.flatMap((block) => {
      if (block.type === 'heading') return [block.id]
      if (block.type === 'ayah') return [`ayah-${block.ref.surah}-${block.ref.ayah}`]
      return block.type === 'box' ? headings(block.blocks) : []
    })
  for (const { book, chapter: id, section, anchor, texts } of index.passages) {
    if (id === undefined) {
      assert.ok(books.some(({ number }) => number === book))
      continue
    }
    const chapter = chapters.find((chapter) => chapter.book === book && chapter.id === id)
    assert.ok(chapter, `${book}/${id}`)
    const part = section === undefined ? undefined : chapter.sections.find(({ id }) => id === section)
    if (section !== undefined) assert.ok(part, `${book}/${id} has no section ${section}`)
    if (anchor === undefined) continue
    const anchors = [section, ...headings(part ? part.blocks : chapter.opening)]
    assert.ok(anchors.includes(anchor), `${book}/${id} has no place ${anchor} (${texts.length} texts)`)
  }
})

test('all text of the books is in the index, except the headers of tables', () => {
  const strings = (node: unknown): string[] => {
    if (typeof node === 'string') return [node]
    if (typeof node !== 'object' || node === null) return []
    if (Array.isArray(node)) return node.flatMap(strings)
    const { type, header, kind, id, ref, ...rest } = node as Record<string, unknown>
    return Object.values(rest).flatMap(strings)
  }
  const indexed = index.passages.flatMap(({ title, texts }) => [title, ...texts].flat()).filter((p) => typeof p === 'string')
  const all = indexed.join('\n')
  for (const { book, id, title, opening, sections } of chapters) {
    for (const text of strings([title, opening, sections])) assert.ok(all.includes(text), `${book}/${id}: ${text}`)
  }
})

test('the index holds no Quran text, only the places of the quotes', () => {
  const quotes = (node: unknown): string[] => {
    if (typeof node !== 'object' || node === null) return []
    const { type, ref } = node as { type?: string; ref?: unknown }
    if (type === 'quran') return [JSON.stringify(ref)]
    return Object.values(node).flatMap(quotes)
  }
  const indexed = index.passages.flatMap(({ texts }) => texts.flat()).filter((piece) => typeof piece === 'object')
  assert.deepEqual(
    indexed.map((piece) => JSON.stringify(piece)).sort(),
    chapters.flatMap(({ opening, sections }) => quotes([opening, sections])).sort(),
  )
  // The sources spell out some phrases of āyāt themselves (issue 13). Anything else that two
  // words in a row share with the stored text would have come from a quote.
  const pairs = (text: string) =>
    (text.match(/[\u0610-\u08FF]+(?: [\u0610-\u08FF]+)+/g) ?? []).flatMap((phrase) => {
      const words = phrase.split(' ')
      return words.slice(1).map((word, i) => `${words[i]} ${word}`)
    })
  const inIndex = new Set(pairs(file))
  const inSources = new Set(sources.flatMap(pairs))
  for (const { id, verses } of surahs) {
    for (const { id: ayah, text } of verses) {
      for (const pair of pairs(text)) assert.ok(!inIndex.has(pair) || inSources.has(pair), `${id}:${ayah} is in the index`)
    }
  }
})

test('the letters that only locate a quote are not in the index', () => {
  const locators = sources.flatMap((source) => [...source.matchAll(/\{q:\d+:\d+\|([^}]+)\}/g)].map(([, letters]) => letters!))
  assert.ok(locators.length > 400)
  for (const letters of locators) {
    // Not as a part of something longer, because one bare letter or word can stand anywhere.
    assert.ok(!new RegExp(`(?<![\\u0621-\\u0670])${letters}(?![\\u0621-\\u0670])`).test(file), letters)
  }
})

test('the index is small enough for a phone', () => {
  const size = gzipSync(file).length
  assert.ok(size < 200 * 1024, `${size} bytes compressed`)
})
