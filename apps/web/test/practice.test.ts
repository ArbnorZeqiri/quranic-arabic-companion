// The drills: their questions, how a round is chosen, and what is saved.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import { plainText } from '../src/content/pages.ts'
import { drills } from '../src/content/practice.ts'
import type { Block, Chapter, Inline } from '../src/content/schema.ts'

const web = fileURLToPath(new URL('..', import.meta.url))
// Only what the tests use. Importing the types of `lib/practice.ts` would bring in modules that
// only Vite can find.
interface Question {
  id: string
  word: Inline[]
  words: number[]
  choices: { name: string; options: string[]; answer: number }[]
}
let vite: ViteDevServer
let practice: {
  loadDrill: (id: string) => Promise<{ questions: Question[]; taughtIn: unknown[] } | undefined>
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

/** The word tables of a chapter as plain text, read without the code of the app. */
function wordTables(book: number, chapter: string): string[][] {
  const file = `${web}src/content/generated/${book}/${chapter}.json`
  const { opening, sections } = JSON.parse(readFileSync(file, 'utf8')) as Chapter
  return [opening, ...sections.map(({ blocks }) => blocks)]
    .flat()
    .filter((block): block is Extract<Block, { type: 'table' }> => block.type === 'table')
    .filter(({ header }) => plainText(header[0]!) === 'Word')
    .flatMap(({ rows }) => rows.map((row) => row.map(plainText)))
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
      const answer = choice.options[choice.answer]!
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

test('every question has its own id and a place in its āyah', async () => {
  for (const { id } of drills) {
    const { questions, taughtIn } = (await practice.loadDrill(id))!
    assert.equal(new Set(questions.map((question) => question.id)).size, questions.length)
    assert.ok(questions.every(({ words, choices }) => words.length && choices.length))
    assert.ok(taughtIn.length)
  }
  assert.equal(await practice.loadDrill('unknown'), undefined)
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
