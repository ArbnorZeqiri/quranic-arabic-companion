/** Days as the reader counts them: they change at midnight where the reader is. */

const DAY = 24 * 60 * 60 * 1000

/** The number of the day on which a moment falls. The next day has the next number. */
export function dayNumber(time: number): number {
  const date = new Date(time)
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY
}

/** The moment at which a day starts. Some days have 23 or 25 hours, so this can't just multiply. */
export function startOfDay(day: number): number {
  const date = new Date(day * DAY)
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()).getTime()
}
