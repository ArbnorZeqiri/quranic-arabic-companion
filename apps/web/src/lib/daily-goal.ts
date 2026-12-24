import { dayNumber } from './days.ts'
import { fieldsOf, stored } from './storage.ts'

/** The goals to choose from, in minutes. 0 means no goal. */
export const GOALS = [0, 10, 20, 30] as const
export type Goal = (typeof GOALS)[number]

/** Days are numbers, as `dayNumber()` gives them. */
export interface Study {
  goal: Goal
  /** The last day with study time, and how many seconds it has. */
  day: number
  seconds: number
  /** When time was added last, in milliseconds. Two windows side by side must not both add theirs. */
  last: number
  /** The days on which the goal was reached. A later change of the goal doesn't change them. */
  reached: number[]
}

export function parseStudy(saved: unknown): Study {
  const { goal, day, seconds, last, reached } = fieldsOf(saved)
  const isCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0
  return {
    goal: GOALS.find((known) => known === goal) ?? 20,
    day: isCount(day) ? day : 0,
    seconds: isCount(seconds) ? seconds : 0,
    last: isCount(last) ? last : 0,
    reached: Array.isArray(reached) ? [...new Set(reached.filter(isCount))].sort((a, b) => a - b) : [],
  }
}

const { state, change, reload } = stored('study', parseStudy)

export const study = state
export const reloadStudy = reload

/** Keeps the goal itself, because it is a setting. */
export function resetStudy() {
  change({ day: 0, seconds: 0, last: 0, reached: [] })
}

export function addStudyTime(seconds: number, now: number) {
  const today = dayNumber(now)
  change({ day: today, seconds: secondsOn(today) + seconds, last: now })
  markReached(today)
}

export function setGoal(goal: Goal, now: number) {
  const today = dayNumber(now)
  // Today isn't over, so the new goal decides about it. The days before stay as they are.
  if (goal) change({ goal, reached: study.reached.filter((day) => day !== today) })
  else change({ goal })
  markReached(today)
}

function markReached(today: number) {
  const isReached = study.goal > 0 && secondsOn(today) >= study.goal * 60
  if (isReached && !study.reached.includes(today)) change({ reached: [...study.reached, today] })
}

function secondsOn(day: number): number {
  return study.day === day ? study.seconds : 0
}

export function minutesToday(now: number): number {
  return Math.floor(secondsOn(dayNumber(now)) / 60)
}

/** How many days in a row the goal was reached. Today doesn't break the row before it is over. */
export function streak(now: number): number {
  const today = dayNumber(now)
  const reached = new Set(study.reached)
  let day = reached.has(today) ? today : today - 1
  let days = 0
  while (reached.has(day--)) days++
  return days
}

/** Today and the six days before it, oldest first. */
export function lastWeek(now: number): { day: number; isReached: boolean }[] {
  const today = dayNumber(now)
  return Array.from({ length: 7 }, (_, i) => today - 6 + i).map((day) => ({ day, isReached: study.reached.includes(day) }))
}

const count = (number: number, unit: string) => `${number} ${unit}${number === 1 ? '' : 's'}`

/** "12 of 20 minutes today, 3 days in a row", or nothing without a goal. */
export function goalText(now: number): string {
  if (!study.goal) return ''
  const minutes = minutesToday(now)
  const days = streak(now)
  const today = study.reached.includes(dayNumber(now))
    ? `Goal reached: ${count(minutes, 'minute')} today`
    : `${minutes} of ${study.goal} minutes today`
  return days ? `${today}, ${count(days, 'day')} in a row` : today
}
