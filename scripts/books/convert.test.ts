// Run: npm test   (Node's own test runner, so there is no extra dependency)
// No āyah is written here: quotes are taken from content/quran/ and stripped of their vowels.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import type { Block, Chapter, Inline, QuranRef } from '../../apps/web/src/content/schema.ts'
import { convertBook, countChapters, slug, type BookMeta, type SourceFile } from './convert.ts'
import { parseInline, splitOutsideBraces } from './inline.ts'
import { findQuote, type QuranText } from './quran.ts'

const root = join(import.meta.dirname, '../..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

const quran: QuranText = new Map()
for (const file of readdirSync(join(root, 'content/quran')).filter((name) => name.endsWith('.json'))) {
  const surah = JSON.parse(read(`content/quran/${file}`)) as { id: number; verses: { text: string }[] }
  quran.set(surah.id, surah.verses.map((verse) => verse.text))
}
const wordsOf = ({ surah, ayah, words }: QuranRef) => {
  const all = (quran.get(surah)?.[ayah - 1] ?? '').split(' ')
  return words ? all.slice(words[0], words[1] + 1) : all
}
/** Without vowels and small signs, the way the books write a quote. */
const asInBooks = (text: string) => text.replace(/\u0671/g, 'ا').replace(/[^\u0621-\u064A ]/g, '')

const meta: BookMeta = { num: 1, title: '', short: '', subtitle: '', ar_title: '', accent: '', file: '', blurb: '' }
/** Converts Book 1 from this text. For links there is also a Book 2, with 9 chapters. */
function convert(text: string) {
  const files: SourceFile[] = [{ name: 'test.md', text }]
  return convertBook(meta, files, quran, new Map([[1, countChapters(files)], [2, 9]])).chapters
}
/** The blocks of a chapter that has this text and no sections. */
const blocks = (text: string) => convert(`# Title\n\n${text}`)[0]?.opening
const inline = (text: string) => parseInline(text, quran)

test('a quote is found by its letters, wherever it stands in the āyah', () => {
  for (const words of [[0, 1], [3, 5], [8, 10]] as const) {
    const ref: QuranRef = { surah: 18, ayah: 1, words: [...words] }
    assert.deepEqual(findQuote(quran, 18, 1, asInBooks(wordsOf(ref).join(' '))), ref)
  }
})

test('a quote that is missing, cut short or ambiguous is refused', () => {
  const start = asInBooks(wordsOf({ surah: 18, ayah: 1, words: [0, 3] }).join(' '))
  assert.throws(() => findQuote(quran, 18, 2, start), /is not in 18:2/)
  assert.throws(() => findQuote(quran, 18, 1, start.slice(0, -1)), /is not in 18:1/)
  assert.throws(() => findQuote(new Map([[1, ['كَلِمَةٌ ثُمَّ كَلِمَةٌ']]]), 1, 1, 'كلمة'), /occurs 2 times/)
  assert.throws(() => findQuote(quran, 18, 111), /no āyah 18:111/)
  assert.throws(() => findQuote(quran, 115, 1), /sūrah 115 is not in/)
})

test('a quote does not match a different word that looks alike', () => {
  const lookalikes = [
    ['إلى', 'لَا'],
    ['قال', 'قُلْ'],
    ['الرجل', 'لِلرَّجُلِ'],
    ['أي', 'فِي'],
    ['جد', 'وَجَدَ'],
    ['لم', 'وَلَمْ'],
    ['من هم', 'مِنْهُمْ'],
    ['يأتي', 'يُؤْتِي'],
    ['لأن', 'لَئِنْ'],
    ['دعو', 'دَعَوۡاْ'],
    ['ملك', 'مَٰلِكٌ'],
    ['ورأى', 'وَرَاءَ'],
  ] as const
  for (const [quote, word] of lookalikes) {
    assert.throws(() => findQuote(new Map([[1, [word]]]), 1, 1, quote), /is not in 1:1/, `${quote} is not ${word}`)
  }
})

test('Arabic inside English becomes its own piece', () => {
  assert.deepEqual(inline('The word كِتَابٌ جَدِيدٌ here'), [
    'The word ',
    { type: 'arabic', text: 'كِتَابٌ جَدِيدٌ' },
    ' here',
  ])
})

test('an Arabic phrase with "…" in it stays in one piece, but "→" and "/" divide it', () => {
  assert.deepEqual(inline('the pair إِنْ… إِلَّا here'), ['the pair ', { type: 'arabic', text: 'إِنْ… إِلَّا' }, ' here'])
  assert.deepEqual(inline('كَتَبَ → كِتَابٌ'), [{ type: 'arabic', text: 'كَتَبَ' }, ' → ', { type: 'arabic', text: 'كِتَابٌ' }])
})

test('a comma at the edge of an Arabic phrase belongs to the English line', () => {
  assert.deepEqual(inline('كِتَابٌ (a book)، قَلَمٌ، بَيْتٌ، and'), [
    { type: 'arabic', text: 'كِتَابٌ' },
    ' (a book)',
    { type: 'arabic', text: '،' },
    ' ',
    { type: 'arabic', text: 'قَلَمٌ، بَيْتٌ' },
    { type: 'arabic', text: '،' },
    ' and',
  ])
})

const link = (book: number, chapter: number, text: string): Inline => ({
  type: 'chapter-link',
  book,
  chapter: String(chapter),
  content: [text],
})

test('chapter numbers in the text become links', () => {
  const linked = (text: string) => parseInline(text, quran, { book: 1, counts: new Map([[1, 12], [2, 9]]) })
  assert.deepEqual(linked('see Chapter 4.'), ['see ', link(1, 4, 'Chapter 4'), '.'])
  assert.deepEqual(linked('(Chapters 11–12)'), ['(', link(1, 11, 'Chapters 11'), '–', link(1, 12, '12'), ')'])
  assert.deepEqual(linked('Chapters 1, 2 and 4'), [
    link(1, 1, 'Chapters 1'), ', ', link(1, 2, '2'), ' and ', link(1, 4, '4'),
  ])
  assert.deepEqual(linked('see Book 2, Chapter 4'), ['see ', link(2, 4, 'Book 2, Chapter 4')])
  assert.deepEqual(linked('**Chapter 3** كِتَابٌ'), [
    { type: 'strong', content: [link(1, 3, 'Chapter 3')] }, ' ', { type: 'arabic', text: 'كِتَابٌ' },
  ])
  assert.deepEqual(linked('Chapter 3, 7 words'), [link(1, 3, 'Chapter 3'), ', 7 words'])
  for (const text of ['Book 1 explains it', 'the next chapter', 'Chapter summary']) assert.deepEqual(linked(text), [text])
  assert.throws(() => linked('Book 2 explains it in Chapter 4'), /which book is the chapter in/)
  assert.throws(() => linked('see Chapter 4 of Book 2'), /which book is the chapter in/)
  assert.equal(linked('Book 1 explains it. See Chapter 4.').length, 3)
})

test('a mention of another book becomes a link to that book', () => {
  const linked = (text: string) => parseInline(text, quran, { book: 1, counts: new Map([[1, 12], [2, 9], [3, 8]]) })
  const toBook = (book: number, text: string): Inline => ({ type: 'chapter-link', book, content: [text] })
  assert.deepEqual(linked('Book 2 explains it'), [toBook(2, 'Book 2'), ' explains it'])
  assert.deepEqual(linked('see Books 2 and 3.'), ['see ', toBook(2, 'Books 2'), ' and ', toBook(3, '3'), '.'])
  assert.deepEqual(linked('Books 1–3'), ['Books 1–', toBook(3, '3')])
  assert.throws(() => linked('Book 7'), /there is no Book 7/)
})

test('titles hold no links, because they are links themselves', () => {
  const [chapter] = convert('# Before Chapter 1\n\n## After Chapter 1\n\n### On Chapter 1')
  assert.deepEqual(chapter?.title, ['Before Chapter 1'])
  assert.deepEqual(chapter?.sections[0]?.title, ['After Chapter 1'])
  assert.deepEqual(chapter?.sections[0]?.blocks, [
    { type: 'heading', level: 3, id: 'on-chapter-1', content: ['On Chapter 1'] },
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
  assert.throws(() => inline('*word**'), /opens nothing/)
  assert.throws(() => inline('* word*'), /opens nothing/)
  assert.throws(() => inline('a&nbsp;b'), /unknown syntax/)
  assert.throws(() => inline('a \\| b'), /unknown syntax/)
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
    ['| A | B |\n|---|---|\n| 1 |', /test\.md:5: .*1 cells/],
    ['| A |\n| 1 |', /second line of a table/],
    [':::rule Title\nText', /never closed/],
    [':::other Title\n:::', /unknown box/],
    ['1. a\n3. b', /count up/],
    ['AYAH: 18:1', /MEAN/],
    ['AYAH: 18:111\nMEAN: x', /no āyah 18:111/],
    ['EX: a', /2 or 3 parts/],
    ['EX: كِتَابٌ | | a book', /2 or 3 parts/],
    ['EX: a book | كِتَابٌ', /starts with the Arabic/],
    ['EX كِتَابٌ | a book', /unknown syntax/],
    ['AR: a book || كِتَابٌ', /starts with the Arabic/],
    // The line of the mistake is named, not the first line of its table or box.
    ['| A |\n|---|\n| 1 |\n| *2 |', /test\.md:6: .*never closed/],
    [':::rule Title\nText\n\n- a\n- *b\n:::', /test\.md:7: .*never closed/],
    ['XX: a', /unknown syntax/],
    ['AR: كِتَابٌ ||', /at most 2 parts/],
    ['AYAH: 18:1\nMEAN:  ', /MEAN/],
    [':::rule Title\n:::', /the box is empty/],
    ['| A |\n|---|', /the table has no rows/],
    ['a _word_', /unknown syntax/],
    ['a ~~word~~', /unknown syntax/],
    ['> quote', /unknown syntax/],
    ['[text](address)', /unknown syntax/],
    // This book has one chapter, and Book 2 has nine.
    ['see Chapter 2', /test\.md:3: there is no Chapter 2 in Book 1/],
    ['| A |\n|---|\n| 1 |\n| Chapters 1–3 |', /test\.md:6: there is no Chapter 3 in Book 1/],
    ['Chapter 0', /there is no Chapter 0/],
    ['Book 2, Chapter 10', /there is no Chapter 10 in Book 2/],
    ['Book 7, Chapter 1', /there is no Chapter 1 in Book 7/],
    ['- a\n- Book 2 says so in Chapter 1', /test\.md:4: which book is the chapter in/],
    // A line that was wrapped by accident must not become its own block.
    ...['one', '- a', '| A |\n|---|\n| 1 |', 'EX: كِتَابٌ | a book', 'AR: كِتَابٌ || a book', 'AYAH: 18:1\nMEAN: x', '<p class="lead">x</p>'].map(
      (block): [string, RegExp] => [`${block}\ntwo`, /an empty line is missing before: two/],
    ),
  ]
  for (const [text, message] of mistakes) assert.throws(() => blocks(text), message, text)
})

test('the entry of a book in the list is filled from its meta.json', () => {
  const values = { ...meta, title: 'Title', short: 'Short', subtitle: 'Sub', ar_title: 'كِتَابٌ', accent: '#123456', file: 'a.pdf', blurb: 'One · <span class="ar">كِتَابٌ</span>' }
  const { chapters, topics, ...book } = convertBook(values, [{ name: 'test.md', text: '# One\n\n## Part' }], quran, new Map()).book
  assert.deepEqual(book, { number: 1, title: 'Title', shortTitle: 'Short', subtitle: 'Sub', arabicTitle: 'كِتَابٌ', accent: '#123456', pdf: 'a.pdf' })
  assert.deepEqual(topics, [['One'], [{ type: 'arabic', text: 'كِتَابٌ' }]])
  assert.deepEqual(chapters, [{ id: '1', title: ['One'], sections: [{ id: 'part', title: ['Part'] }] }])
})

test('chapters are numbered as in the printed book, and sections get readable anchors', () => {
  const chapters = convert('# *Introduction to Book 1\n\n# One\n\n## Status: *rafʿ*\n\n## Status: rafʿ\n\n# Two')
  assert.deepEqual(chapters.map(({ id }) => id), ['introduction', '1', '2'])
  assert.deepEqual(chapters[1]?.sections.map(({ id }) => id), ['status-raf', 'status-raf-2'])
  assert.equal(slug('Sūrat al-Kahf, Āyāt 1–10: Word by Word'), 'surat-al-kahf-ayat-1-10-word-by-word')
})

test('an Arabic phrase with bold words stays one phrase, and the English around it stays out', () => {
  const arabic = (text: string): Inline => ({ type: 'arabic', text })
  const bold = (text: string): Inline => ({ type: 'strong', content: [arabic(text)] })
  assert.deepEqual(inline('see **هُوَ** كِتَابٌ، **هِيَ** here'), [
    'see ', { type: 'phrase', content: [bold('هُوَ'), ' ', arabic('كِتَابٌ'), arabic('،'), ' ', bold('هِيَ')] }, ' here',
  ])
  assert.deepEqual(inline('**بَيْتٌ** (house)، **كِتَابٌ** (book)'), [
    bold('بَيْتٌ'), ' (house)', arabic('،'), ' ', bold('كِتَابٌ'), ' (book)',
  ])
  assert.deepEqual(inline('is (هُوَ) كِتَابٌ'), ['is ', arabic('(هُوَ) كِتَابٌ')])
})

test('the words of a list next to a sign or a remark are pieces of their own', () => {
  const arabic = (text: string): Inline => ({ type: 'arabic', text })
  const bold = (text: string): Inline => ({ type: 'strong', content: [arabic(text)] })
  assert.deepEqual(inline('كَبِيرٌ → كَبِيرَةٌ، مُسْلِمٌ → مُسْلِمَةٌ'), [
    arabic('كَبِيرٌ'), ' → ', arabic('كَبِيرَةٌ'), arabic('،'), ' ', arabic('مُسْلِمٌ'), ' → ', arabic('مُسْلِمَةٌ'),
  ])
  assert.deepEqual(inline('هُوَ كِتَابٌ، هِيَ (it)'), [arabic('هُوَ كِتَابٌ'), arabic('،'), ' ', arabic('هِيَ'), ' (it)'])
  assert.deepEqual(inline('كِتَابٌ، قَلَمٌ *a pen*'), [
    arabic('كِتَابٌ'), arabic('،'), ' ', arabic('قَلَمٌ'), ' ', { type: 'em', content: ['a pen'] },
  ])
  assert.deepEqual(inline('**هُوَ** كِتَابٌ، **هِيَ** (it)'), [
    { type: 'phrase', content: [bold('هُوَ'), ' ', arabic('كِتَابٌ')] }, arabic('،'), ' ', bold('هِيَ'), ' (it)',
  ])
  assert.deepEqual(inline('from كِتَابٌ، قَلَمٌ (and more'), ['from ', arabic('كِتَابٌ'), arabic('،'), ' ', arabic('قَلَمٌ'), ' (and more'])
})

// The real books. Each chapter is written back as Markdown and compared with its source,
// so a box, a cell, a heading level or a word that goes missing or changes place is seen.

const writeInline = (nodes: Inline[]): string =>
  nodes
    .map((node) => {
      if (typeof node === 'string') return node
      switch (node.type) {
        case 'arabic': return node.text
        case 'quran': return `{q:${node.ref.surah}:${node.ref.ayah}${node.ref.words ? `:${node.ref.words.join('-')}` : ''}}`
        case 'strong': return `**${writeInline(node.content)}**`
        case 'em': return `*${writeInline(node.content)}*`
        case 'phrase': return writeInline(node.content)
        case 'chapter-link': return writeInline(node.content)
      }
    })
    .join('')
const writeRow = (cells: Inline[][]) => `| ${cells.map(writeInline).join(' | ')} |`

function writeBlock(block: Block): string {
  switch (block.type) {
    case 'paragraph': return block.lead ? `<p class="lead">${writeInline(block.content)}</p>` : writeInline(block.content)
    case 'heading': return `${'#'.repeat(block.level)} ${writeInline(block.content)}`
    case 'list': return block.items.map((item, i) => `${block.start ? `${block.start + i}.` : '-'} ${writeInline(item)}`).join('\n')
    case 'table': return [writeRow(block.header), '|---|', ...block.rows.map(writeRow)].join('\n')
    case 'examples':
      return block.rows
        .map((row) => [row.arabic, ...(row.transliteration ? [row.transliteration] : []), row.english])
        .map((cells) => `EX: ${cells.map(writeInline).join(' | ')}`)
        .join('\n')
    case 'arabic-line': return `AR: ${[block.arabic, ...(block.english ? [block.english] : [])].map(writeInline).join(' || ')}`
    case 'ayah': return `AYAH: ${block.ref.surah}:${block.ref.ayah}\nMEAN: ${writeInline(block.meaning)}`
    case 'box': return [`:::${block.kind} ${writeInline(block.title)}`, ...block.blocks.map(writeBlock), ':::'].join('\n\n')
  }
}
const writeChapter = ({ id, title, opening, sections }: Chapter) =>
  [
    `# ${/^\d+$/.test(id) ? '' : '*'}${writeInline(title)}`,
    ...opening.map(writeBlock),
    ...sections.flatMap((section) => [`## ${writeInline(section.title)}`, ...section.blocks.map(writeBlock)]),
  ].join('\n\n')

const QUOTE = /\{q:(\d+):(\d+)(?:\|([^{}]+))?\}/g
/** The source with the differences that mean nothing removed: empty lines, padding, two ways to write bold. */
const tidySource = (markdown: string) =>
  markdown
    .replace(QUOTE, (_, surah, ayah, words) => writeInline([{ type: 'quran', ref: findQuote(quran, +surah, +ayah, words) }]))
    .replace(/<\/?strong>/g, '**')
    .replace(/<\/?em>/g, '*')
    .replace(/\\\*/g, '*')
    .replace(/^\|[-:| ]+\|$/gm, '|---|')
    .replace(/^(\||EX: |AR: ).*$/gm, (row) => row.replace(/ *(\|+) */g, ' $1 ').trim())
    .replace(/^\| --- \|$/gm, '|---|')
    .replace(/^(#+ .*|:::.*)$/gm, '\n$1\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

/** Every object with this `type`, in order. */
function findAll(value: unknown, type: string): unknown[] {
  if (typeof value !== 'object' || value === null) return []
  const own = 'type' in value && value.type === type ? [value] : []
  return [...own, ...Object.values(value).flatMap((child) => findAll(child, type))]
}
/** Only the letters that no spelling changes: no alif, hamza, wāw or yāʾ. */
const consonants = (text: string) => text.replace(/[^\u0628-\u063A\u0641-\u0647]/g, '')

// These ids are page addresses. Changing one breaks the links that people have saved.
const numbered = (last: number) => Array.from({ length: last }, (_, i) => String(i + 1))
const CHAPTER_IDS: Record<string, string[]> = {
  b1: ['introduction', ...numbered(13), 'appendix'],
  b2: ['introduction', ...numbered(9), 'appendix'],
  b3: ['introduction', ...numbered(8), 'appendix'],
  b4: ['introduction', ...numbered(9), 'appendix'],
  b5: ['introduction', ...numbered(8), 'appendix'],
  b6: ['introduction', ...numbered(10), 'appendix', 'afterword'],
}

const chapterCounts = new Map(Object.values(CHAPTER_IDS).map((ids, i) => [i + 1, ids.filter((id) => /^\d/.test(id)).length]))

for (const book of Object.keys(CHAPTER_IDS)) {
  const folder = `content/books/${book}`
  const files = readdirSync(join(root, folder))
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => ({ name, text: read(`${folder}/${name}`) }))
  const source = files.map((file) => file.text.replace(/\r/g, '')).join('\n')
  const convertThis = () =>
    convertBook(JSON.parse(read(`${folder}/meta.json`)) as BookMeta, files, quran, chapterCounts).chapters

  test(`${book}: the converted book, written back as Markdown, is its source`, () => {
    const written = convertThis().map(writeChapter).join('\n\n').split('\n')
    const expected = tidySource(source).split('\n')
    // Not assert.equal on the texts: a failure would print the whole book.
    const at = expected.findIndex((line, i) => line !== written[i])
    assert.equal(at < 0 ? '' : written[at], at < 0 ? '' : expected[at])
    assert.equal(written.length, expected.length)
  })

  test(`${book}: every quote points to its own words, and no Arabic is left in Latin text`, () => {
    const chapters = convertThis()
    const refs = findAll(chapters, 'quran').map((node) => (node as { ref: QuranRef }).ref)
    const quotes = [...source.matchAll(QUOTE)]
    assert.equal(refs.length, quotes.length)
    quotes.forEach(([quote, , , words], i) => {
      const ref = refs[i]
      if (words && ref) assert.equal(consonants(words), consonants(wordsOf(ref).join('')), quote)
    })
    assert.doesNotMatch(JSON.stringify(chapters).replace(/"type":"arabic","text":"[^"]*"/g, ''), /[\u0621-\u064A]/)
  })

  const findLinks = () => findAll(convertThis(), 'chapter-link') as Extract<Inline, { type: 'chapter-link' }>[]

  test(`${book}: every mention of another book is a link to that book`, () => {
    const mentions = [...source.replace(/^#.*$/gm, '').matchAll(/\bBooks? (\d)(?:(?:–| and | to )(\d))?(?!, Chapter)/g)]
    const numbers = mentions.flatMap(([, first, last]) => [first, last]).filter((n) => n && n !== book.slice(1))
    assert.deepEqual(
      findLinks().filter((node) => !node.chapter).map((node) => String(node.book)),
      numbers,
    )
  })

  test(`${book}: every chapter number in the text is a link to that chapter`, () => {
    assert.equal(countChapters(files), chapterCounts.get(Number(book.slice(1))))
    const links = findLinks().filter((node) => node.chapter)
    // In the books today, every number is a chapter of the same book. This finds each of them.
    const numbers = [...source.replace(/^#.*$/gm, '').matchAll(/\bchapters? (\d+)(?:–(\d+))?/gi)]
      .flatMap(([, first, last]) => (last ? [first, last] : [first]))
    assert.deepEqual(
      links.map((node) => `${node.book}/${node.chapter} ${writeInline(node.content).replace(/^Chapters? /, '')}`),
      numbers.map((number) => `${book.slice(1)}/${number} ${number}`),
    )
  })

  test(`${book}: the addresses of its chapters stay the same`, () => {
    assert.deepEqual(convertThis().map((chapter) => chapter.id), CHAPTER_IDS[book])
  })
}
