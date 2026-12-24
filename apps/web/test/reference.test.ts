// Checks the list of reference pages against the books, and the filter of the glossary.
// `reader.test.ts` renders the pages themselves.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { plainText } from '../src/content/pages.ts'
import { glossary, topicGroups, topics } from '../src/content/reference.ts'
import type { Block, Book, Chapter } from '../src/content/schema.ts'
import { filterRows, inLatinLetters, plainLetters } from '../src/lib/filter.ts'

const generated = new URL('../src/content/generated/en/', import.meta.url)
const readJson = <T>(path: string) => JSON.parse(readFileSync(new URL(path, generated), 'utf8')) as T
const books = readJson<Book[]>('books.json')

test('every section of an appendix belongs to exactly one topic', () => {
  const inBooks = books.flatMap((book) => {
    const appendix = book.chapters.find((chapter) => chapter.id === 'appendix')
    assert.ok(appendix && appendix.sections.length > 0, `Book ${book.number} has no appendix`)
    return appendix.sections.map((section) => `${book.number} ${section.id}`)
  })
  const inTopics = topics
    .flatMap((topic) => topic.tables)
    .filter((table) => table.chapter === 'appendix')
    .map((table) => `${table.book} ${table.section}`)
  assert.deepEqual(inTopics.sort(), inBooks.sort())
})

test('every place that a topic names exists in the books', () => {
  const findChapter = (book: number, id: string) =>
    books.find((b) => b.number === book)?.chapters.find((chapter) => chapter.id === id)

  for (const { id, tables } of topics) {
    assert.ok(tables.length > 0, id)
    for (const table of tables) {
      const sections = findChapter(table.book, table.chapter)?.sections ?? []
      assert.ok(sections.some((section) => section.id === table.section), `${id}: ${table.section}`)

      if (id !== glossary.id) assert.ok(table.taughtIn.length > 0, `${id}: no chapter explains it`)
      for (const place of table.taughtIn) {
        assert.match(place.chapter, /^\d+$/, id)
        assert.ok(findChapter(place.book, place.chapter), `${id}: ${place.book}/${place.chapter}`)
      }
    }
  }
})

test('topics have their own address, and the headings on a page their own id', () => {
  const ids = topics.map((topic) => topic.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const { id, tables } of topics) {
    assert.match(id, /^[a-z]+(-[a-z]+)*$/)
    assert.equal(new Set(tables.map((table) => table.section)).size, tables.length, id)
  }
  assert.ok(topicGroups.every((group) => group.topics.length > 0))
})

function tablesOf(chapter: string, section: string) {
  const { sections } = readJson<Chapter>(`1/${chapter}.json`)
  return sections
    .find(({ id }) => id === section)!
    .blocks.filter((block): block is Extract<Block, { type: 'table' }> => block.type === 'table')
}

const terms = glossary.tables.flatMap((table) => tablesOf(table.chapter, table.section))
const find = (query: string) =>
  filterRows(terms, query).flatMap((block) =>
    block.type === 'table' ? block.rows.map((row) => plainText(row[0]!)) : [],
  )

test('the filter ignores capitals, vowel marks and the signs on letters', () => {
  const owned = find('mudaf')
  assert.equal(owned.length, 1)
  for (const query of ['Muḍāf', ' MUDAF ', 'mudaf ilayhi', 'owner word', 'مضاف', owned[0]!.split(' ')[0]!]) {
    assert.deepEqual(find(query), owned, query)
  }
  assert.deepEqual(find('iʿrāb'), find("i'rab"))
  assert.equal(find("i'rab").length, 2) // once in each table
  assert.deepEqual(find('mudaf verb'), []) // a row must have every word
  assert.deepEqual(find('xyz'), [])
})

test('an empty query shows every term', () => {
  for (const query of ['', '  ', 'ʿ']) assert.equal(filterRows(terms, query), terms)
})

// The introduction of Book 1 spells its terms in Latin letters. So it tells whether the
// function that spells the other terms works.
test('Arabic terms are found by the Latin spelling that the book uses', () => {
  const [table] = tablesOf('introduction', 'key-terms-you-will-meet')
  assert.ok(table!.rows.length > 10)
  for (const [arabic, latin] of table!.rows) {
    const spelled = plainLetters(inLatinLetters(plainText(arabic!)))
    const expected = plainLetters(plainText(latin!))
    assert.ok(spelled.startsWith(expected), `${plainText(latin!)}: ${spelled}`)
  }
})

test('every Arabic letter is spelled as in the book’s own key', () => {
  const [table] = tablesOf('introduction', 'transliteration-key')
  // The table has two halves side by side: letter, Latin, sound, letter, Latin, sound.
  const pairs = table!.rows.flatMap((row) => [row.slice(0, 2), row.slice(3, 5)])
  assert.equal(pairs.length, 28)
  for (const [letter, latin] of pairs) {
    const expected = plainLetters(plainText(latin!)).split(' ')[0] // "w / ū"
    assert.equal(plainLetters(inLatinLetters(plainText(letter!))), expected, plainText(letter!))
  }
})

test('the rows of a translated table keep their English text next to them', () => {
  const table: Block = {
    type: 'table',
    header: [['Termi'], ['Kuptimi']],
    rows: [[['ism'], ['emër']], [['ḥarf'], ['pjesëz']]],
    source: { header: ['Term', 'Meaning'], rows: [['ism', 'noun'], ['ḥarf', 'particle']] },
  }
  assert.deepEqual(filterRows([table], 'pjesez'), [
    { ...table, rows: [[['ḥarf'], ['pjesëz']]], source: { header: ['Term', 'Meaning'], rows: [['ḥarf', 'particle']] } },
  ])
})
