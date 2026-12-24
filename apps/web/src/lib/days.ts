/**
 * Days as someone who studies counts them. They start at four in the morning where the reader is,
 * so that a late evening is not cut in two at midnight.
 */

const DAY = 24 * 60 * 60 * 1000
const STARTS_AT = 4

/** The number of the day on which a moment falls. The next day has the next number. */
export function dayNumber(time: number): number {
  const date = new Date(time)
  const number = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY
  return date.getHours() < STARTS_AT ? number - 1 : number
}

/** The moment at which a day starts. Some days have 23 or 25 hours, so this can't just multiply. */
export function startOfDay(day: number): number {
  const date = new Date(day * DAY)
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), STARTS_AT).getTime()
}
