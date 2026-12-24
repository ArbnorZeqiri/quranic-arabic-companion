// The drills: their questions, how a round is chosen, and what is saved.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import { plainText } from '../src/content/pages.ts'
import { drills } from '../src/content/practice.ts'
import type { Block, Chapter, Inline } from '../src/content/schema.ts'
import { secondRoots } from '../src/data/second-roots.ts'
import { rootReadings, weigh } from '../src/lib/roots.ts'

const web = fileURLToPath(new URL('..', import.meta.url))
// Only what the tests use. Importing the types of `lib/practice.ts` would bring in modules that
// only Vite can find.
interface Question {
  id: string
  word: Inline[]
  verse?: { ayah: number; words: number[] }
  choices: { name: string; options: Inline[]; answer: number }[]
  places?: Places
  note?: Inline[]
}
interface Places {
  labels: string[]
  tiles: Inline[][]
  reuse: boolean
  solutions: string[][]
}
let vite: ViteDevServer
let practice: {
  loadDrill: (id: string) => Promise<{ questions: Question[]; taughtIn: unknown[] } | undefined>
  checkPlaces: (places: Places, chosen: (number | undefined)[]) => { solution: string[]; right: boolean[] }
  pickRound: <T>(questions: T[], lastResult: (id: string) => boolean | undefined) => T[]
}
let saved: typeof import('../src/lib/practice-results.ts')

before(async () => {
  vite = await createServer({
    root: web,
    configFile: `${web}vite.config.ts`,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  practice = (await vite.ssrLoadModule('/src/lib/practice.ts')) as typeof practice
  saved = (await vite.ssrLoadModule('/src/lib/practice-results.ts')) as typeof saved
})
after(() => vite.close())

/** The tables of a chapter that have some columns, as plain text, read without the code of the app. */
function tables(book: number, chapter: string, first: string, ...others: string[]): { header: string[]; rows: string[][] }[] {
  const file = `${web}src/content/generated/en/${book}/${chapter}.json`
  const { opening, sections } = JSON.parse(readFileSync(file, 'utf8')) as Chapter
  return [opening, ...sections.map(({ blocks }) => blocks)]
    .flat()
    .filter((block): block is Extract<Block, { type: 'table' }> => block.type === 'table')
    .map(({ header, rows }) => ({ header: header.map(plainText), rows }))
    .filter(({ header }) => header[0] === first && others.every((name) => header.includes(name)))
    .map(({ header, rows }) => ({ header, rows: rows.map((row) => row.map(plainText)) }))
}

/** The rows of the word tables of a chapter. */
function wordTables(book: number, chapter: string): string[][] {
  return tables(book, chapter, 'Word').flatMap(({ rows }) => rows)
}

test('the questions about words of Book 1 have the answers of its tables', async () => {
  const rows = wordTables(1, '13')
  assert.equal(rows.length, 144)

  const kind = (await practice.loadDrill('kind'))!.questions
  assert.deepEqual(kind.map(({ word }) => plainText(word)), rows.map(([word]) => word))
  assert.deepEqual(
    kind.map(({ choices }) => choices.map(({ options, answer }) => options[answer])),
    rows.map(([, value]) => [value!.replace(' (pronoun)', '')]),
  )

  const isms = rows.filter(([, value]) => value!.startsWith('ism'))
  const describe = (await practice.loadDrill('describe'))!.questions
  assert.equal(describe.length, isms.length)
  const skipped: string[] = []
  describe.forEach(({ choices }, i) => {
    const [word, , ...values] = isms[i]!
    ;['Status', 'Number', 'Gender', 'Type'].forEach((name, column) => {
      const choice = choices.find((choice) => choice.name === name)
      const value = values[column]!
      if (!choice) return skipped.push(`${word}, ${name}: ${value}`)
      const answer = plainText([choice.options[choice.answer]!])
      assert.ok(value.startsWith(answer) || answer.startsWith(value.replace('.', '')), `${word}: ${value}`)
    })
  })
  // Without a question: empty columns, and the gender of the name of Allah and of broken plurals.
  const filled = skipped.filter((row) => !row.endsWith('—'))
  assert.deepEqual(filled.map((row) => row.split(', ')[1]), Array(7).fill('').map((_, i) => (i ? 'Gender: masc.' : 'Gender: masc.*')))
  assert.equal(filled.filter((row) => row.replace(/[^\u0621-\u064A]/g, '') === 'الله').length, 2)
  const plurals = isms.filter((row) => row[3] === 'plural (broken)').map(([word]) => `${word}, Gender: masc.`)
  assert.deepEqual(filled.filter((row) => plurals.includes(row)), plurals)
})

test('every question has its own id, something to answer, and a word that is marked in its āyah', async () => {
  for (const { id } of drills) {
    const { questions, taughtIn } = (await practice.loadDrill(id))!
    assert.equal(new Set(questions.map((question) => question.id)).size, questions.length)
    for (const { verse, choices, places } of questions) {
      assert.ok(!verse || verse.words.length)
      assert.ok(choices.length || places)
      assert.ok(choices.every(({ options, answer }) => options[answer] && new Set(options.map((o) => plainText([o]))).size === options.length))
    }
    assert.ok(taughtIn.length)
  }
  assert.equal(await practice.loadDrill('unknown'), undefined)
})

test('the root drill asks for the roots of the tables, and offers the letters for them', async () => {
  const { questions } = (await practice.loadDrill('root'))!
  // Words from Book 1 get their root from Book 2, which is checked in `reader.test.ts`.
  const known = new Set([...wordTables(2, '9'), ...wordTables(6, '10')].map(([word, root]) => `${word}: ${root}`))
  const later = questions.filter(({ verse }) => verse!.ayah > 10)
  for (const { word, places } of later) {
    // The second root of اِتَّخَذَ stands in the text of a chapter, not in the tables.
    const solutions = places!.solutions.filter((letters) => letters.join(' ') !== secondRoots[0]!.second)
    const root = solutions.map((letters) => letters.join(' ')).join(' / ')
    assert.ok(known.has(`${plainText(word)}: ${root}`), `${plainText(word)}: ${root}`)
  }
  for (const { word, places } of questions) {
    const tiles = places!.tiles.map(plainText)
    assert.ok(places!.solutions.flat().every((letter) => tiles.includes(letter)), plainText(word))
    assert.equal(new Set(tiles).size, tiles.length)
    assert.ok(tiles.length <= 12, `${plainText(word)} has ${tiles.length} tiles`)
  }
  assert.equal(questions.length, 239)
})

test('the root drill accepts a second root that a book mentions, and names the chapter', async () => {
  for (const { root, second, book, chapter } of secondRoots) {
    const text = readFileSync(`${web}src/content/generated/en/${book}/${chapter}.json`, 'utf8')
    assert.ok(text.includes(JSON.stringify(second)), `Book ${book}, Chapter ${chapter} doesn't name ${second}`)
    const { questions } = (await practice.loadDrill('root'))!
    const both = questions.filter(({ places }) => places!.solutions.some((letters) => letters.join(' ') === second))
    assert.deepEqual(both.map(({ verse }) => verse!.ayah), [4, 15, 86, 102, 106])
    for (const { places, note } of both) {
      assert.deepEqual(places!.solutions.map((letters) => letters.join(' ')), [root, second])
      assert.ok(plainText(note!).includes(second))
    }
  }
})

test('a word is on the pattern that the books give it, and on none of the others', async () => {
  // The worked examples of the chapter that teaches it.
  const [taught] = tables(2, '1', 'Word', 'Root', 'Weight (pattern)')
  assert.equal(taught!.rows.length, 10)
  for (const [word, root, pattern] of taught!.rows) {
    assert.ok(weigh(word!, pattern!, rootReadings(root!)[0]!) > 0, `${word} on ${pattern}`)
  }
  const root = ['ك', 'ت', 'ب']
  assert.equal(weigh('كَاتِبٌ', 'فَاعِلٌ', root) > 0, true)
  assert.equal(weigh('كَاتِبٌ', 'فَعِيلٌ', root), 0)
  assert.equal(weigh('كَاتِبٌ', 'فَاعِلٌ', ['ع', 'ل', 'م']), 0)

  const given = new Map([...wordTables(2, '9'), ...wordTables(6, '10')].map(([word, , pattern]) => [word, pattern]))
  const { questions } = (await practice.loadDrill('pattern'))!
  for (const { word, choices } of questions) {
    const { options, answer } = choices[0]!
    assert.equal(plainText([options[answer]!]), given.get(plainText(word)))
    assert.equal(options.length, 4)
  }
  assert.equal(questions.length, 91)
})

test('the verb drill has every row of the verb tables, with the forms in the right places', async () => {
  const { questions } = (await practice.loadDrill('verb-row'))!
  const chapters: [number, string][] = [[2, '4'], [2, '5'], [2, '7'], [6, '4']]
  const rows = chapters
    .flatMap(([book, chapter]) => tables(book, chapter, 'Past', 'Doer'))
    .flatMap(({ header, rows }) => rows.map((row) => ({ header, row })))
  assert.equal(rows.length, 45)
  assert.deepEqual(questions.map(({ word }) => plainText(word)), rows.map(({ row }) => row[0]!.split(' ')[0]))
  questions.forEach(({ places }, i) => {
    const { header, row } = rows[i]!
    const { labels, solutions, tiles } = places!
    assert.deepEqual(labels.map((label) => row[header.indexOf(label)]), solutions[0])
    assert.deepEqual(tiles.map(plainText).sort(), [...solutions[0]!].sort())
    assert.equal(labels.length, row.length - 1 - row.filter((form) => form === '—').length)
  })
})

test('places are compared by their text, and with the nearest of two roots', () => {
  const tiles = ['س', 'ن', 'و', 'ه'].map((letter) => [letter])
  const solutions = [['س', 'ن', 'و'], ['س', 'ن', 'ه']]
  const places = { labels: ['1', '2', '3'], tiles, reuse: true, solutions }
  assert.deepEqual(practice.checkPlaces(places, [0, 1, 2]), { solution: solutions[0], right: [true, true, true] })
  assert.deepEqual(practice.checkPlaces(places, [0, 1, 3]), { solution: solutions[1], right: [true, true, true] })
  assert.deepEqual(practice.checkPlaces(places, [0, 0, 3]), { solution: solutions[1], right: [true, false, true] })
  assert.deepEqual(practice.checkPlaces(places, [undefined, 1, 2]).right, [false, true, true])
  // Two forms that are written the same can change places.
  const same = { labels: ['a', 'b'], tiles: [['x'], ['x']], reuse: false, solutions: [['x', 'x']] }
  assert.deepEqual(practice.checkPlaces(same, [1, 0]).right, [true, true])
})

test('a round has ten different questions: up to five from the last time, then new ones in order', () => {
  const questions = Array.from({ length: 40 }, (_, i) => ({ id: String(i) }))
  const round = (results: (i: number) => boolean | undefined) =>
    practice.pickRound(questions, (id) => results(Number(id))).map(({ id }) => Number(id)).sort((a, b) => a - b)

  assert.deepEqual(round(() => undefined), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  // 0–7 were wrong: five of them come back, and five new ones follow.
  const mixed = round((i) => (i < 8 ? false : undefined))
  assert.equal(new Set(mixed).size, 10)
  assert.equal(mixed.filter((i) => i < 8).length, 5)
  assert.deepEqual(mixed.slice(5), [8, 9, 10, 11, 12])
  // Nothing new is left: all wrong ones come first, and the rest is repetition.
  const old = round((i) => i >= 7)
  assert.deepEqual(old.slice(0, 7), [0, 1, 2, 3, 4, 5, 6])
  assert.equal(new Set(old).size, 10)
  assert.equal(practice.pickRound(questions.slice(0, 3), () => undefined).length, 3)
})

test('only the last answer to a question counts', () => {
  assert.equal(saved.lastResult('kind', '1-3'), undefined)
  saved.saveResult('kind', '1-3', false)
  assert.equal(saved.lastResult('kind', '1-3'), false)
  saved.saveResult('kind', '1-3', true)
  saved.saveResult('describe', '1-3', true)
  assert.deepEqual({ ...saved.results }, { right: ['kind/1-3', 'describe/1-3'], wrong: [] })
  assert.equal(saved.countRight('kind'), 1)
  saved.resetResults()
  assert.equal(saved.countRight('kind'), 0)
})

test('saved results of any shape are read without an error', () => {
  for (const value of [null, 3, 'x', [], { right: 'kind/1-3', wrong: {} }]) {
    assert.deepEqual(saved.parseResults(value), { right: [], wrong: [] })
  }
  assert.deepEqual(saved.parseResults({ right: ['kind/1-3', 5], wrong: null }), { right: ['kind/1-3'], wrong: [] })
})
