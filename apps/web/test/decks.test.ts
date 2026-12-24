// The flashcards: what is on them, when they come back, and what is saved.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import { decks } from '../src/content/decks.ts'
import { plainText } from '../src/content/pages.ts'
import type { Chapter, Inline } from '../src/content/schema.ts'
import { dayNumber, startOfDay } from '../src/lib/days.ts'
import { cardsForNow, countDue, countStarted, daysToNext, forgetOldCards, parseSchedule, previewAnswer, resetSchedule, saveAnswer, schedule, waitText } from '../src/lib/card-schedule.ts'
import { Rating } from '../src/lib/fsrs.ts'

// CI runs in UTC, where the clocks never change.
process.env.TZ = 'Europe/Berlin'

const web = fileURLToPath(new URL('..', import.meta.url))
let vite: ViteDevServer
interface Card {
  id: string
  ask: string
  front: Inline[]
  back: { name: Inline[]; value: Inline[] }[]
}
let loadDeck: (id: string) => Promise<{ cards: Card[]; taughtIn: unknown[] } | undefined>

before(async () => {
  vite = await createServer({
    root: web,
    configFile: `${web}vite.config.ts`,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  ;({ loadDeck } = (await vite.ssrLoadModule('/src/lib/decks.ts')) as { loadDeck: typeof loadDeck })
})
after(() => vite.close())

test('each deck has the rows of its tables, with something on both sides', async () => {
  const counts: Record<string, number> = {}
  for (const { id } of decks) {
    const { cards, taughtIn } = (await loadDeck(id))!
    counts[id] = cards.length
    assert.ok(taughtIn.length)
    assert.equal(new Set(cards.map((card) => card.id)).size, cards.length)
    for (const card of cards) {
      assert.ok(plainText(card.front), card.id)
      assert.ok(card.back.length, card.id)
    }
  }
  assert.deepEqual(counts, {
    terms: 17,
    pronouns: 17,
    particles: 45,
    'verb-families': 10,
    'noun-patterns': 15,
    'sentence-parts': 17,
    negation: 7,
  })
  assert.equal(await loadDeck('unknown'), undefined)
})

test('a word that two tables explain is two cards with different questions', async () => {
  for (const { id } of decks) {
    const { cards } = (await loadDeck(id))!
    const questions = cards.map(({ ask, front }) => `${ask} ${plainText(front)}`)
    assert.equal(new Set(questions).size, cards.length, id)
  }
  const { cards } = (await loadDeck('particles'))!
  const twice = cards.filter(({ front }) => plainText(front) === 'حَتَّى')
  assert.deepEqual(twice.map(({ back }) => plainText(back[0]!.value)), ['until', 'even'])
})

test('the effect of a particle is what the appendix of Book 1 says', async () => {
  const appendix = JSON.parse(readFileSync(`${web}src/content/generated/en/1/appendix.json`, 'utf8')) as Chapter
  const table = appendix.sections.find(({ id }) => id === 'f-particles-by-effect')!.blocks.find((block) => block.type === 'table')!
  const particles = new Map(table.rows.map((row) => [plainText(row[0]!), plainText(row[1]!)]))
  const { cards } = (await loadDeck('particles'))!
  let checked = 0
  for (const { front, back } of cards) {
    const effect = back.find(({ name }) => plainText(name) === 'Effect')
    if (!effect) continue
    const list = particles.get(plainText(effect.value))
    assert.ok(list, plainText(effect.value))
    // The appendix leaves out the joining حَتَّى, and shortens "مُنْذُ / مُذْ" and "of oath".
    const word = plainText(front).split(' ')[0]!
    if (list.includes(word)) checked++
    else assert.equal(word, 'حَتَّى')
  }
  assert.equal(checked, 26)
})

test('a card that the book no longer has is forgotten, and only in its own deck', () => {
  resetSchedule()
  for (const id of ['test/0', 'test/old', 'tests/old']) saveAnswer(id, Rating.Again, evening)
  forgetOldCards('test', ids)
  assert.deepEqual(Object.keys(schedule.cards), ['test/0', 'tests/old'])
  assert.equal(countDue('test', evening), 1)
})

// 10 March 2027, 21:00, where the tests run.
const evening = new Date(2027, 2, 10, 21).getTime()
const MINUTE = 60_000
const ids = Array.from({ length: 25 }, (_, i) => `test/${i}`)

test('a deck starts with ten new cards a day', () => {
  resetSchedule()
  assert.deepEqual(cardsForNow(ids, evening), ids.slice(0, 10))
  assert.equal(daysToNext(ids, evening), undefined)

  // Four are known at once, so six new ones are left for today, and ten more on request.
  for (const id of ids.slice(0, 4)) saveAnswer(id, Rating.Easy, evening)
  assert.deepEqual(cardsForNow(ids, evening), ids.slice(4, 10))
  assert.deepEqual(cardsForNow(ids, evening, true), ids.slice(4, 14))
  assert.equal(countStarted('test'), 4)
  assert.equal(countStarted('tes'), 0)
  assert.equal(daysToNext(ids, evening), 8)
})

test('a card is due from the morning of its day, not from the hour of the last answer', () => {
  resetSchedule()
  saveAnswer('test/0', Rating.Good, evening)
  assert.deepEqual(saveAnswer('test/0', Rating.Good, evening + 10 * MINUTE), { days: 2 })
  const { due } = schedule.cards['test/0']!
  assert.equal(due, new Date(2027, 2, 12, 4).getTime())
  assert.equal(countDue('test', new Date(2027, 2, 12, 3, 59).getTime()), 0)
  assert.equal(countDue('test', new Date(2027, 2, 12, 6).getTime()), 1)
  assert.equal(cardsForNow(ids, new Date(2027, 2, 12, 6).getTime())[0], 'test/0')
})

test('an evening that ends after midnight is one day', () => {
  resetSchedule()
  saveAnswer('test/0', Rating.Good, new Date(2027, 2, 10, 23, 55).getTime())
  assert.deepEqual(saveAnswer('test/0', Rating.Good, new Date(2027, 2, 11, 0, 5).getTime()), { days: 2 })
})

test('a card that is being learned comes back in the same round', () => {
  resetSchedule()
  assert.deepEqual(saveAnswer('test/0', Rating.Again, evening), { minutes: 1 })
  assert.equal(countDue('test', evening), 1)
  assert.equal(cardsForNow(ids, evening)[0], 'test/0')
  assert.equal(daysToNext(ids, evening), 0)
})

test('the button shows what the answer then does', () => {
  resetSchedule()
  for (const rating of Object.values(Rating)) {
    const shown = previewAnswer('test/1', rating, evening)
    assert.equal(schedule.cards['test/1'], undefined)
    assert.deepEqual(saveAnswer('test/1', rating, evening), shown)
    resetSchedule()
  }
  assert.deepEqual(
    [{ minutes: 5.5 }, { days: 1 }, { days: 30 }, { days: 46 }, { days: 163 }, { days: 498 }].map(waitText),
    ['6 min', '1 day', '30 days', '2 months', '5 months', '1 year'],
  )
})

test('days change at four in the morning, also when the clocks change', () => {
  for (const month of [0, 2, 9]) {
    for (let day = 1; day <= 31; day++) {
      const start = new Date(2027, month, day, 4)
      const number = dayNumber(start.getTime())
      assert.equal(startOfDay(number), start.getTime())
      assert.equal(dayNumber(new Date(2027, month, day + 1, 3, 59).getTime()), number)
      assert.equal(dayNumber(new Date(2027, month, day + 1, 4).getTime()), number + 1)
    }
  }
})

test('a saved schedule of any shape is read without an error', () => {
  const card = { stability: 2.3, difficulty: 5, due: 3, last: 2, first: 1 }
  for (const value of [null, 3, [], { cards: 5 }, { cards: { a: null, b: { ...card, due: 'soon' }, c: { ...card, stability: 0 } } }]) {
    assert.deepEqual(parseSchedule(value), { cards: {} })
  }
  assert.deepEqual(parseSchedule({ cards: { a: { ...card, step: 7, relearning: true, x: 1 } } }), { cards: { a: card } })
  assert.deepEqual(parseSchedule({ cards: { a: { ...card, step: 1, relearning: true } } }), { cards: { a: card } })
  const learning = { ...card, step: 0, relearning: true }
  assert.deepEqual(parseSchedule({ cards: { a: learning } }), { cards: { a: learning } })
})
