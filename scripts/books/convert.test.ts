// Run: npm test   (Node's own test runner, so there is no extra dependency)
// No āyah is written here: quotes are taken from content/quran/ and stripped of their vowels.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import type { Block, Chapter, Inline } from '../../apps/web/src/content/schema.ts'
import { convertBook, slug, type BookMeta } from './convert.ts'
import { parseInline, splitOutsideBraces } from './inline.ts'
import { findQuote, letters, type QuranText } from './quran.ts'

const root = join(import.meta.dirname, '../..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

const kahf = JSON.parse(read('content/quran/18-al-kahf.json')) as { verses: { text: string }[] }
const quran: QuranText = new Map([[18, kahf.verses.map((verse) => verse.text)]])
const wordsOf = (ayah: number, first: number, last: number) =>
  (kahf.verses[ayah - 1]?.text ?? '').split(' ').slice(first, last + 1).join(' ')

const meta: BookMeta = { num: 1, title: '', short: '', subtitle: '', ar_title: '', accent: '', file: '', blurb: '' }
const convert = (text: string) => convertBook(meta, [{ name: 'test.md', text }], quran).chapters
/** The blocks of a chapter that has this text and no sections. */
const blocks = (text: string) => convert(`# Title\n\n${text}`)[0]?.opening
const inline = (text: string) => parseInline(text, quran)

test('a quote is found by its letters, wherever it stands in the āyah', () => {
  for (const [first, last] of [[0, 1], [3, 5], [8, 10]] as const) {
    assert.deepEqual(findQuote(quran, 18, 1, letters(wordsOf(1, first, last))), { surah: 18, ayah: 1, words: [first, last] })
  }
})

test('a quote may leave out the "and" that is attached to its first word', () => {
  const quote = letters(wordsOf(1, 7, 8)).slice(1)
  assert.deepEqual(findQuote(quran, 18, 1, quote), { surah: 18, ayah: 1, words: [7, 8] })
})

test('a quote that is missing, cut short or ambiguous is refused', () => {
  assert.throws(() => findQuote(quran, 18, 2, letters(wordsOf(1, 0, 3))), /not a run of whole words/)
  assert.throws(() => findQuote(quran, 18, 1, letters(wordsOf(1, 6, 6)).slice(0, -1)), /not a run of whole words/)
  const twice: QuranText = new Map([[1, ['كَلِمَةٌ ثُمَّ كَلِمَةٌ']]])
  assert.throws(() => findQuote(twice, 1, 1, 'كلمة'), /occurs 2 times/)
  assert.throws(() => findQuote(quran, 18, 111), /no āyah 18:111/)
})

test('a quote from a sūrah that is not stored keeps its reference, not its letters', () => {
  assert.deepEqual(inline('See {q:2:1|كلمة}.'), ['See ', { type: 'quran-missing', surah: 2, ayah: 1 }, '.'])
})

test('Arabic inside English becomes its own piece', () => {
  assert.deepEqual(inline('The word كِتَابٌ جَدِيدٌ here'), [
    'The word ',
    { type: 'arabic', text: 'كِتَابٌ جَدِيدٌ' },
    ' here',
  ])
})

test('bold and italic can be nested, and a star after a word is only a star', () => {
  assert.deepEqual(inline('*that **you** teach*'), [
    { type: 'em', content: ['that ', { type: 'strong', content: ['you'] }, ' teach'] },
  ])
  assert.deepEqual(inline('*tell **you***'), [{ type: 'em', content: ['tell ', { type: 'strong', content: ['you'] }] }])
  assert.deepEqual(inline('**a *b***'), [{ type: 'strong', content: ['a ', { type: 'em', content: ['b'] }] }])
  assert.deepEqual(inline('<strong>a</strong>'), [{ type: 'strong', content: ['a'] }])
  assert.deepEqual(inline('masc.*'), ['masc.*'])
  assert.deepEqual(inline('\\* note'), ['* note'])
  assert.throws(() => inline('a **b'), /never closed/)
})

test('a separator inside a quote does not split a row', () => {
  assert.deepEqual(splitOutsideBraces('{q:2:1|a} | b | c', '|'), ['{q:2:1|a}', 'b', 'c'])
})

test('every kind of block is read', () => {
  const kinds = blocks(
    [
      '<p class="lead">Lead</p>',
      'Text',
      '- a\n- b',
      '2. a\n3. b',
      '| A | B |\n|---|---|\n| 1 | 2 |',
      'EX: كِتَابٌ | kitābun | a book\nEX: كِتَابٌ | a comment',
      'AR: كِتَابٌ || a book',
      'AYAH: 18:1\nMEAN: Meaning',
      ':::rule Title\nText\n\n- a\n:::',
      '### Heading',
    ].join('\n\n'),
  )
  assert.deepEqual(kinds?.map((block) => block.type), [
    'paragraph', 'paragraph', 'list', 'list', 'table', 'examples', 'arabic-line', 'ayah', 'box', 'heading',
  ])
  assert.deepEqual(kinds?.[3], { type: 'list', start: 2, items: [['a'], ['b']] })
})

test('a mistake in a source file stops the conversion and names the line', () => {
  const mistakes: [string, RegExp][] = [
    ['| A | B |\n|---|---|\n| 1 |', /test\.md:3: .*1 cells/],
    ['| A |\n| 1 |', /second line of a table/],
    [':::rule Title\nText', /never closed/],
    [':::other Title\n:::', /unknown box/],
    ['1. a\n3. b', /count up/],
    ['AYAH: 18:1', /MEAN/],
    ['AYAH: 18:111\nMEAN: x', /not in content\/quran/],
    ['EX: a', /2 or 3 parts/],
    ['XX: a', /unknown syntax/],
    ['> quote', /unknown syntax/],
    ['[text](address)', /unknown syntax/],
    ['one\ntwo', /on one line/],
  ]
  for (const [text, message] of mistakes) assert.throws(() => blocks(text), message, text)
})

test('chapters are numbered as in the printed book, and sections get readable anchors', () => {
  const chapters = convert('# *Introduction to Book 1\n\n# One\n\n## Status: *rafʿ*\n\n## Status: rafʿ\n\n# Two')
  assert.deepEqual(chapters.map(({ id }) => id), ['introduction', '1', '2'])
  assert.deepEqual(chapters[1]?.sections.map(({ id }) => id), ['status-raf', 'status-raf-2'])
  assert.equal(slug('Sūrat al-Kahf, Āyāt 1–10: Word by Word'), 'surat-al-kahf-ayat-1-10-word-by-word')
})

// The real books: every character of the sources must arrive, in the same order.

const flat = (node: Inline | Inline[]): string => {
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(flat).join('')
  switch (node.type) {
    case 'arabic': return node.text
    case 'quran': return `⟦${node.ref.surah}:${node.ref.ayah}⟧`
    case 'quran-missing': return `⟦${node.surah}:${node.ayah}⟧`
    default: return flat(node.content)
  }
}
const flatBlock = (block: Block): string => {
  switch (block.type) {
    case 'list': return block.items.map(flat).join('')
    case 'table': return [block.header, ...block.rows].flat().map(flat).join('')
    case 'examples': return block.rows.flatMap((row) => [row.arabic, row.transliteration ?? [], row.english]).map(flat).join('')
    case 'arabic-line': return flat(block.arabic) + flat(block.english ?? [])
    case 'ayah': return `⟦${block.ref.surah}:${block.ref.ayah}⟧` + flat(block.meaning)
    case 'box': return flat(block.title) + block.blocks.map(flatBlock).join('')
    default: return flat(block.content)
  }
}
const flatChapter = ({ title, opening, sections }: Chapter) =>
  flat(title) + opening.map(flatBlock).join('') + sections.map((s) => flat(s.title) + s.blocks.map(flatBlock).join('')).join('')

/** The source without its syntax, removed with plain search and replace rather than the parser. */
const withoutSyntax = (markdown: string) =>
  markdown
    .replace(/^\|[-:| ]+\|$/gm, '')
    .replace(/^:::\w*/gm, '')
    .replace(/^(- |\d+\. )/gm, '')
    .replace(/^#+ /gm, '')
    .replace(/^AYAH: (\d+):(\d+)$/gm, '⟦$1:$2⟧')
    .replace(/^(EX|AR|MEAN): /gm, '')
    .replace(/\{q:(\d+):(\d+)[^}]*\}/g, '⟦$1:$2⟧')
    .replace(/<[^>]+>|[|\\]/g, '')
const squash = (text: string) => text.replace(/[\s*]/g, '')

for (const book of readdirSync(join(root, 'content/books')).filter((name) => /^b\d+$/.test(name))) {
  test(`nothing in ${book} is lost, added or moved`, () => {
    const folder = `content/books/${book}`
    const files = readdirSync(join(root, folder))
      .filter((name) => name.endsWith('.md'))
      .sort()
      .map((name) => ({ name, text: read(`${folder}/${name}`) }))
    const { chapters } = convertBook(JSON.parse(read(`${folder}/meta.json`)) as BookMeta, files, quran)
    const converted = squash(chapters.map(flatChapter).join(''))
    const source = squash(withoutSyntax(files.map((file) => file.text).join('\n')))
    // Not assert.equal on the texts: a failure would print the whole book.
    const at = [...source].findIndex((character, i) => character !== converted[i])
    assert.equal(at, -1, `first difference near "${source.slice(Math.max(0, at - 20), at + 40)}"`)
    assert.equal(converted.length, source.length)
  })
}
