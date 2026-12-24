import { fieldsOf, stored } from './storage.ts'

/** A round that the reader has started. */
export interface Round<T = unknown> {
  questions: T[]
  position: number
  /** How each answer went. */
  outcomes: boolean[]
  /** The answer to the question at `position`: the option of each choice, and the tile in each place. */
  chosen: (number | undefined)[]
  tiles: (number | undefined)[]
}

/**
 * The round of each drill, so that it goes on after a look at another page. It is only kept while
 * the app is open: the results themselves are stored.
 */
export const openRounds = new Map<string, Round>()

/** The list of drills calls this, so that a drill opened from there starts a new round. */
export function closeFinishedRounds() {
  for (const [drill, { position, questions }] of openRounds) {
    if (position >= questions.length) openRounds.delete(drill)
  }
}

/** How the last answer to each question went. A question is written as "kind/1-3". */
export interface PracticeResults {
  right: string[]
  wrong: string[]
}

export function parseResults(saved: unknown): PracticeResults {
  const { right, wrong } = fieldsOf(saved)
  const keys = (list: unknown) => (Array.isArray(list) ? list.filter((key) => typeof key === 'string') : [])
  return { right: keys(right), wrong: keys(wrong) }
}

const { state, change, reload } = stored('practice', parseResults)

export const results = state
export const reloadResults = reload

export function resetResults() {
  openRounds.clear()
  change({ right: [], wrong: [] })
}

/** Whether the last answer was right, or `undefined` if the question is new. */
export function lastResult(drill: string, question: string): boolean | undefined {
  const key = `${drill}/${question}`
  if (results.right.includes(key)) return true
  if (results.wrong.includes(key)) return false
}

export function saveResult(drill: string, question: string, isRight: boolean) {
  const key = `${drill}/${question}`
  const without = (list: string[]) => list.filter((other) => other !== key)
  change({
    right: isRight ? [...without(results.right), key] : without(results.right),
    wrong: isRight ? without(results.wrong) : [...without(results.wrong), key],
  })
}

export function countRight(drill: string): number {
  return results.right.filter((key) => key.startsWith(`${drill}/`)).length
}
