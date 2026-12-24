// Run: npm test. Checks on the real books where each āyah of al-Kahf is explained.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import type { Block, Chapter } from '../../apps/web/src/content/schema.ts'
import { mapKahf } from './kahf.ts'

const root = join(import.meta.dirname, '../..')
const readJson = <T>(path: string) => JSON.parse(readFileSync(join(root, path), 'utf8')) as T

const generated = 'apps/web/src/content/generated/en'
const verses = readJson<{ verses: { text: string }[] }>('content/quran/18-al-kahf.json').verses.map((v) => v.text)
const quran = new Map([[18, verses]])
const wordsOf = (ayah: number) => verses[ayah - 1]!.split(' ')

const chapters = [1, 2, 3, 4, 5, 6]
  .flatMap((book) => readdirSync(join(root, generated, String(book))).map((file) => `${generated}/${book}/${file}`))
  .map((path) => readJson<Chapter>(path))
  .filter(({ title }) => String(title[0]).startsWith('Sūrat al-Kahf, Āyāt'))
const map = mapKahf(chapters, quran)

const chapterOf = ({ book }: { book: number }) => chapters.find((chapter) => chapter.book === book)!
const blocksOf = (place: (typeof map)[number]) => {
  const chapter = chapterOf(place)
  return place.section ? chapter.sections.find(({ id }) => id === place.section)!.blocks : chapter.opening
}

test('every āyah is explained once, by the book that the plan gives it to', () => {
  assert.deepEqual(map.map(({ ayah }) => ayah), verses.map((_, i) => i + 1))
  const lastOfBook = [10, 20, 31, 59, 82, 110]
  for (const { ayah, book } of map) assert.equal(book, lastOfBook.findIndex((last) => ayah <= last) + 1, `18:${ayah}`)
})

test('an explanation starts right after its āyāt and ends before the next one', () => {
  for (const place of map) {
    const blocks = blocksOf(place)
    const [start, end] = place.blocks
    const own = blocks.slice(start - place.ayat.length, start)
    assert.deepEqual(own.map((block) => block.type === 'ayah' && block.ref.ayah), place.ayat, `18:${place.ayah}`)
    const explanation = blocks.slice(start, end)
    assert.ok(explanation.length > 0, `18:${place.ayah} has no explanation`)
    assert.ok(explanation.every(({ type }) => type !== 'ayah'), `18:${place.ayah} runs into the next āyah`)
    assert.ok(end === blocks.length || blocks[end]!.type === 'ayah', `18:${place.ayah} ends too early`)
  }
})

test('Book 1 describes every word, and every row of a word table belongs to a word', () => {
  for (const { ayah, book, ayat, rows } of map) {
    if (book === 1) assert.deepEqual([...new Set(rows!.flat())], wordsOf(ayah).map((_, i) => i), `18:${ayah}`)
    if (!rows) continue
    assert.ok(rows.flat().every((word) => word >= 0 && word < wordsOf(ayah).length), `18:${ayah}`)
    const partners = map.filter((other) => ayat.includes(other.ayah))
    rows.forEach((_, row) => {
      assert.ok(partners.some((other) => other.rows![row]!.length), `row ${row + 1} of 18:${ayat} has no word`)
    })
  }
  const withTable = map.filter(({ rows }) => rows).map(({ book }) => book)
  assert.deepEqual([...new Set(withTable)], [1, 2, 6])
})

test('a row describes a second word only where the book means both', () => {
  // Checked by eye: in these places the row is true for each of the words.
  const repeated = map.flatMap(({ ayah, book, rows = [], ...place }) =>
    rows.flatMap((words, row) => {
      const table = blocksOf({ ayah, book, ...place }).slice(...place.blocks).filter((block) => block.type === 'table')
      const label = table.find(({ header }) => header[0]?.[0] === 'Word')!.rows[row]![0]!
      const parts = label.map((node) => (typeof node === 'object' && 'text' in node ? node.text : '/')).join('')
      return book !== 1 && words.length > parts.split(/[ …/]+/).length ? [[ayah, ...words]] : []
    }),
  )
  assert.deepEqual(repeated, [[19, 8, 19], [96, 0, 15], [98, 7, 12]])
  // The same letters with another ending are another word: only the first of the two is majrūr.
  const place = map[109 - 1]!
  assert.ok(place.rows!.some((words) => words.includes(5)) && !place.rows!.flat().includes(12))
})

/** A copy of the chapters in which the first word table of a book is changed. */
function withChange(book: number, change: (table: Extract<Block, { type: 'table' }>) => void): Chapter[] {
  const copy = structuredClone(chapters)
  const chapter = copy.find((c) => c.book === book)!
  const all = [chapter.opening, ...chapter.sections.map(({ blocks }) => blocks)].flat()
  change(all.find((block) => block.type === 'table' && block.header[0]?.[0] === 'Word') as never)
  return copy
}

test('a table that does not fit its āyah stops the build', () => {
  const refused = (book: number, change: Parameters<typeof withChange>[1], message: RegExp) =>
    assert.throws(() => mapKahf(withChange(book, change), quran), message)
  refused(1, ({ rows }) => rows.splice(3, 1), /does not add up|goes on after/)
  refused(1, ({ rows }) => rows.push(rows[0]!), /goes on after the last word/)
  refused(2, ({ rows }) => rows.reverse(), /not in the order/)
  refused(2, ({ rows }) => (rows[0]![0] = [{ type: 'arabic', text: 'مَدْرَسَةٌ' }]), /is not in the āyah/)
  assert.throws(() => mapKahf(chapters.slice(1), quran), /exactly once/)
})
