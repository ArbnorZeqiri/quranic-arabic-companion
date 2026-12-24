// The daily goal: study time, the days in a row, and what is saved.
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { addStudyTime, goalText, lastWeek, minutesToday, parseStudy, resetStudy, setGoal, streak, study } from '../src/lib/daily-goal.ts'
import { dayNumber } from '../src/lib/days.ts'

// CI runs in UTC, where the clocks never change.
process.env.TZ = 'Europe/Berlin'

/** A moment in March 2027, where the tests run. */
const at = (day: number, hour = 12) => new Date(2027, 2, day, hour).getTime()
const studyFor = (minutes: number, now: number) => addStudyTime(minutes * 60, now)

beforeEach(() => {
  resetStudy()
  setGoal(20, at(1))
})

test('the minutes of a day add up, and a new day starts at zero', () => {
  for (let i = 0; i < 6; i++) addStudyTime(10, at(10))
  assert.equal(minutesToday(at(10)), 1)
  // An evening may go on after midnight. The next day starts at four.
  addStudyTime(60, at(11, 1))
  assert.equal(minutesToday(at(11, 3)), 2)
  assert.equal(minutesToday(at(11, 4)), 0)
  addStudyTime(60, at(11, 4))
  assert.equal(minutesToday(at(11)), 1)
})

test('a day counts when the goal is reached, and today only breaks the row when it is over', () => {
  for (const day of [10, 11, 12]) studyFor(20, at(day))
  assert.equal(streak(at(12)), 3)
  assert.equal(streak(at(13)), 3)
  studyFor(19, at(13))
  assert.equal(streak(at(13)), 3)
  assert.equal(streak(at(14)), 0)
  assert.deepEqual(lastWeek(at(13)).map(({ isReached }) => isReached), [false, false, false, true, true, true, false])
  assert.equal(lastWeek(at(13)).at(-1)!.day, dayNumber(at(13)))
})

test('the row goes on when the clocks change', () => {
  // In Berlin on 28 March 2027.
  assert.notEqual(new Date(at(27)).getTimezoneOffset(), new Date(at(29)).getTimezoneOffset())
  for (let day = 12; day <= 31; day++) studyFor(20, at(day, 4 + (day % 20)))
  assert.equal(streak(at(31)), 20)
})

test('a new goal decides about today, and leaves the days before as they are', () => {
  studyFor(20, at(9))
  studyFor(12, at(10))
  assert.equal(goalText(at(10)), '12 of 20 minutes today, 1 day in a row')
  setGoal(10, at(10))
  assert.equal(goalText(at(10)), 'Goal reached: 12 minutes today, 2 days in a row')
  for (const goal of [30, 20] as const) {
    setGoal(goal, at(10))
    assert.equal(goalText(at(10)), `12 of ${goal} minutes today, 1 day in a row`)
  }
  setGoal(10, at(10))
  setGoal(0, at(10))
  setGoal(10, at(11))
  assert.equal(streak(at(11)), 2)
})

test('without a goal no day counts and nothing is said', () => {
  setGoal(0, at(10))
  studyFor(60, at(10))
  assert.equal(study.reached.length, 0)
  assert.equal(goalText(at(10)), '')
  // The time still counts, for someone who chooses a goal later.
  setGoal(30, at(10))
  assert.equal(streak(at(10)), 1)
})

test('the text says how today is going', () => {
  assert.equal(goalText(at(10)), '0 of 20 minutes today')
  studyFor(12, at(10))
  assert.equal(goalText(at(10)), '12 of 20 minutes today')
  studyFor(8, at(10))
  assert.equal(goalText(at(10)), 'Goal reached: 20 minutes today, 1 day in a row')
  assert.equal(goalText(at(11)), '0 of 20 minutes today, 1 day in a row')
})

test('a reset keeps the goal', () => {
  setGoal(10, at(10))
  studyFor(10, at(10))
  resetStudy()
  assert.deepEqual({ ...study }, { goal: 10, day: 0, seconds: 0, last: 0, reached: [] })
})

test('saved study time of any shape is read without an error', () => {
  const empty = { goal: 20, day: 0, seconds: 0, last: 0, reached: [] }
  for (const value of [null, 'x', [], { goal: 7, day: -1, seconds: 'a', last: -5, reached: 3 }, { day: 1.5, reached: [null, 'x', -2] }]) {
    assert.deepEqual(parseStudy(value), empty)
  }
  const good = { goal: 0, day: 20000, seconds: 70, last: 5, reached: [19998, 19999] }
  assert.deepEqual(parseStudy({ ...good, reached: [19999, 19998, 19999] }), good)
})
