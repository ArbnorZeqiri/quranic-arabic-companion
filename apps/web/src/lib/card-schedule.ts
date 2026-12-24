import { dayNumber, startOfDay } from './days.ts'
import { answerCard, type CardState, type Rating, type Wait } from './fsrs.ts'
import { messages } from './language.ts'
import { fieldsOf, stored } from './storage.ts'

/** What is saved about a card. All moments are in milliseconds, as from `Date.now()`. */
export interface SavedCard extends CardState {
  due: number
  /** The last answer, and the first one. */
  last: number
  first: number
}

export interface Schedule {
  cards: Record<string, SavedCard>
}

const NEW_PER_DAY = 10
const MINUTE = 60 * 1000
/** A card that comes back in a few minutes is shown right away when nothing else is left. */
const AHEAD = 20 * MINUTE

export function parseSchedule(saved: unknown): Schedule {
  const cards = Object.entries(fieldsOf(fieldsOf(saved).cards)).flatMap(([id, value]): [string, SavedCard][] => {
    const { stability, difficulty, due, last, first, step, relearning } = fieldsOf(value)
    const numbers = [stability, difficulty, due, last, first]
    if (!numbers.every((number) => typeof number === 'number' && number > 0)) return []
    const card = { stability, difficulty, due, last, first } as SavedCard
    // A card that is learned again has one step, and a new one has two.
    if (step === 0 || (step === 1 && relearning !== true)) card.step = step
    if (card.step !== undefined && relearning === true) card.relearning = true
    return [[id, card]]
  })
  return { cards: Object.fromEntries(cards) }
}

const { state, change, reload } = stored('cards', parseSchedule)

export const schedule = state
export const reloadSchedule = reload

export function resetSchedule() {
  change({ cards: {} })
}

function answerNow(id: string, rating: Rating, now: number): { card: SavedCard; wait: Wait } {
  const old = schedule.cards[id]
  const { card, wait } = answerCard(old, rating, old ? dayNumber(now) - dayNumber(old.last) : 0)
  // A card that is due in two days is due from the morning of that day.
  const due = 'minutes' in wait ? now + wait.minutes * MINUTE : startOfDay(dayNumber(now) + wait.days)
  return { card: { ...card, due, last: now, first: old?.first ?? now }, wait }
}

/** Saves an answer. */
export function saveAnswer(id: string, rating: Rating, now: number): Wait {
  const { card, wait } = answerNow(id, rating, now)
  change({ cards: { ...schedule.cards, [id]: card } })
  return wait
}

/** What an answer would do, to show on its button. */
export function previewAnswer(id: string, rating: Rating, now: number): Wait {
  return answerNow(id, rating, now).wait
}

const isDue = ({ due, step }: SavedCard, now: number) => due <= now + (step === undefined ? 0 : AHEAD)

/**
 * The cards to go through now: first the ones that are due, then new ones in the order of the
 * book. There are only a few new ones a day, because each one comes back several times. `more`
 * asks for as many again.
 */
export function cardsForNow(ids: string[], now: number, more = false): string[] {
  const saved = ids.filter((id) => schedule.cards[id])
  const due = saved
    .filter((id) => isDue(schedule.cards[id]!, now))
    .sort((a, b) => schedule.cards[a]!.due - schedule.cards[b]!.due)
  const startedToday = saved.filter((id) => dayNumber(schedule.cards[id]!.first) === dayNumber(now)).length
  const fresh = ids.filter((id) => !schedule.cards[id])
  return [...due, ...fresh.slice(0, more ? NEW_PER_DAY : Math.max(NEW_PER_DAY - startedToday, 0))]
}

const isInDeck = (id: string, deck: string) => id.startsWith(`${deck}/`)

/** Forgets the cards of a deck that it no longer has, because a front in the book has changed. */
export function forgetOldCards(deck: string, ids: string[]) {
  const saved = Object.entries(schedule.cards)
  const kept = saved.filter(([id]) => !isInDeck(id, deck) || ids.includes(id))
  if (kept.length < saved.length) change({ cards: Object.fromEntries(kept) })
}

function savedCards(deck: string): SavedCard[] {
  return Object.entries(schedule.cards).flatMap(([id, card]) => (isInDeck(id, deck) ? [card] : []))
}

export function countStarted(deck: string): number {
  return savedCards(deck).length
}

export function countDue(deck: string, now: number): number {
  return savedCards(deck).filter((card) => isDue(card, now)).length
}

/** In how many days the next card comes back, or `undefined` if none has been started. */
export function daysToNext(ids: string[], now: number): number | undefined {
  const due = ids.flatMap((id) => schedule.cards[id]?.due ?? [])
  return due.length ? Math.max(dayNumber(Math.min(...due)) - dayNumber(now), 0) : undefined
}

/** "10 min", "3 days", "2 months" */
export function waitText(wait: Wait): string {
  if ('minutes' in wait) return messages.cards.minutes(Math.round(wait.minutes))
  const { days } = wait
  if (days < 31) return messages.cards.days(days)
  return days < 365 ? messages.cards.months(Math.round(days / 30.4)) : messages.cards.years(Math.round(days / 365))
}
