// The scheduler of the flashcards, compared with the test values of the reference implementation.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerCard, chanceToRemember, nextMemory, Rating, type CardState, type Memory, type Wait } from '../src/lib/fsrs.ts'

const { Again, Hard, Good, Easy } = Rating
const daysOf = (wait: Wait) => ('days' in wait ? wait.days : 0)

test('the days between reviews are those of the reference', () => {
  const ratings = [Good, Good, Good, Good, Good, Good, Again, Again, Good, Good, Good, Good, Good]
  let card: CardState | undefined
  let days = 0
  const waits = ratings.map((rating) => {
    const answer = answerCard(card, rating, days)
    card = answer.card
    return (days = daysOf(answer.wait))
  })
  assert.deepEqual(waits, [0, 2, 11, 46, 163, 498, 0, 0, 2, 4, 7, 12, 21])
})

test('stability and difficulty are those of the reference', () => {
  const steps: [Rating, number][] = [[Again, 0], [Good, 0], [Good, 1], [Good, 3], [Good, 8], [Good, 21]]
  let memory: Memory | undefined
  for (const [rating, days] of steps) memory = nextMemory(memory, rating, days)
  assert.ok(Math.abs(memory!.stability - 53.62691) < 1e-4, String(memory!.stability))
  assert.ok(Math.abs(memory!.difficulty - 6.3574867) < 1e-4, String(memory!.difficulty))
})

test('the difficulty stays between 1 and 10', () => {
  let easy: Memory | undefined
  let hard: Memory | undefined
  for (let i = 0; i < 10; i++) easy = nextMemory(easy, Easy, 0)
  for (let i = 0; i < 50; i++) hard = nextMemory(hard, Again, 1)
  assert.equal(easy!.difficulty, 1)
  assert.ok(hard!.difficulty <= 10 && hard!.stability >= 0.001)
})

test('a new card comes back within minutes until it is known', () => {
  assert.deepEqual(answerCard(undefined, Again, 0).wait, { minutes: 1 })
  assert.deepEqual(answerCard(undefined, Hard, 0).wait, { minutes: 5.5 })
  const first = answerCard(undefined, Good, 0)
  assert.deepEqual(first.wait, { minutes: 10 })
  assert.deepEqual(answerCard(first.card, Good, 0).wait, { days: 2 })
  assert.equal(answerCard(first.card, Good, 0).card.step, undefined)
  assert.deepEqual(answerCard(undefined, Easy, 0).wait, { days: 8 })
})

test('a forgotten card is learned again, and then starts with short waits', () => {
  const known: CardState = { stability: 100, difficulty: 5 }
  const forgotten = answerCard(known, Again, 100)
  assert.deepEqual(forgotten.wait, { minutes: 10 })
  assert.equal(forgotten.card.relearning, true)
  assert.deepEqual(answerCard(forgotten.card, Hard, 0).wait, { minutes: 15 })
  const back = answerCard(forgotten.card, Good, 0)
  assert.equal(back.card.step, undefined)
  assert.equal(back.card.relearning, undefined)
  assert.ok(daysOf(back.wait) < 20)
})

test('better answers never bring a card back sooner', () => {
  for (const days of [0, 1, 5, 30, 200]) {
    const waits = [Hard, Good, Easy].map((rating) => daysOf(answerCard({ stability: 20, difficulty: 6 }, rating, days).wait))
    assert.deepEqual(waits, [...waits].sort((a, b) => a - b))
  }
  assert.ok(Math.abs(chanceToRemember(20, 20) - 0.9) < 1e-9)
})
