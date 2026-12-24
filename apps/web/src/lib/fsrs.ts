/**
 * When to show a flashcard again. This is FSRS-6, an open method that estimates from your
 * answers how well you still know a card: https://github.com/open-spaced-repetition
 *
 * It keeps two numbers for each card. The stability is the number of days until the chance to
 * remember it falls to 90 %. The difficulty goes from 1 to 10. The formulas and the weights `W`
 * are those of the reference implementation (py-fsrs), and `test/fsrs.test.ts` compares the
 * results with its test values.
 */

export const Rating = { Again: 1, Hard: 2, Good: 3, Easy: 4 } as const
export type Rating = (typeof Rating)[keyof typeof Rating]

export interface Memory {
  stability: number
  difficulty: number
}

/** `step` is there while a card is being learned, or learned again: it comes back within minutes. */
export interface CardState extends Memory {
  step?: number
  relearning?: boolean
}

/** How long to wait until the next time. */
export type Wait = { minutes: number } | { days: number }

// The default weights, w0 to w20, learned from the answers of many learners.
const W = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483,
  0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
] as const

const DECAY = -W[20]
const FACTOR = 0.9 ** (1 / DECAY) - 1
const LEARNING_MINUTES = [1, 10]
const RELEARNING_MINUTES = [10]
const MAX_DAYS = 36500

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** The chance to remember a card after some days, from 0 to 1. */
export function chanceToRemember(stability: number, days: number): number {
  return (1 + (FACTOR * days) / stability) ** DECAY
}

/** The difficulty after the first answer. The limits of 1 and 10 come later. */
const firstDifficulty = (rating: Rating) => W[4] - Math.exp(W[5] * (rating - 1)) + 1

function nextDifficulty(difficulty: number, rating: Rating): number {
  const change = -W[6] * (rating - 3)
  const moved = difficulty + ((10 - difficulty) * change) / 9
  return clamp(W[7] * firstDifficulty(Rating.Easy) + (1 - W[7]) * moved, 1, 10)
}

function nextStability({ stability, difficulty }: Memory, rating: Rating, days: number): number {
  if (days < 1) {
    const change = Math.exp(W[17] * (rating - 3 + W[18])) * stability ** -W[19]
    return stability * (rating === Rating.Again ? change : Math.max(change, 1))
  }
  const chance = chanceToRemember(stability, days)
  if (rating === Rating.Again) {
    const forgotten =
      W[11] * difficulty ** -W[12] * ((stability + 1) ** W[13] - 1) * Math.exp((1 - chance) * W[14])
    return Math.min(forgotten, stability / Math.exp(W[17] * W[18]))
  }
  const bonus = rating === Rating.Hard ? W[15] : rating === Rating.Easy ? W[16] : 1
  const growth =
    Math.exp(W[8]) * (11 - difficulty) * stability ** -W[9] * (Math.exp((1 - chance) * W[10]) - 1) * bonus
  return stability * (1 + growth)
}

/** The memory after an answer. `days` is the number of days since the last one. */
export function nextMemory(memory: Memory | undefined, rating: Rating, days: number): Memory {
  if (!memory) return { stability: W[rating - 1]!, difficulty: clamp(firstDifficulty(rating), 1, 10) }
  return {
    stability: Math.max(nextStability(memory, rating, days), 0.001),
    difficulty: nextDifficulty(memory.difficulty, rating),
  }
}

/** The card after an answer, and when it comes back. A new card has no state. */
export function answerCard(card: CardState | undefined, rating: Rating, days: number): { card: CardState; wait: Wait } {
  const memory = nextMemory(card, rating, days)
  const isLearning = !card || card.step !== undefined
  const relearning = isLearning ? card?.relearning : true
  const minutes = relearning ? RELEARNING_MINUTES : LEARNING_MINUTES
  const learn = (step: number, wait = minutes[step]!) => ({
    card: { ...memory, step, ...(relearning && { relearning }) },
    wait: { minutes: wait },
  })

  if (rating === Rating.Again) return learn(0)
  if (isLearning) {
    const step = card?.step ?? 0
    if (rating === Rating.Hard) {
      // Between "Again" and "Good".
      const next = minutes[1]
      return learn(step, step > 0 ? minutes[step] : next === undefined ? minutes[0]! * 1.5 : (minutes[0]! + next) / 2)
    }
    if (rating === Rating.Good && step + 1 < minutes.length) return learn(step + 1)
  }
  // At a chance of 90 %, the time to wait is the stability itself.
  return { card: memory, wait: { days: clamp(Math.round(memory.stability), 1, MAX_DAYS) } }
}
