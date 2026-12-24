import type { Router } from 'vue-router'
import { addStudyTime, study } from './daily-goal.ts'

/** The pages on which time counts, by their names in `router.ts`. */
const STUDY_PAGES = new Set(['chapter', 'ayah', 'topic', 'drill', 'deck'])
const TICK_SECONDS = 10
/** Someone who reads doesn't touch the page all the time. After this, they are probably away. */
const AWAY_AFTER = 3 * 60 * 1000

/** Another window beside this one may have added the same seconds. One second is for late timers. */
function isCountedAlready(now: number): boolean {
  return Math.abs(now - study.last) < (TICK_SECONDS - 1) * 1000
}

/** Adds up the time that someone studies: with the page in view, and not long after a sign of life. */
export function followStudyTime(router: Router) {
  let lastSign = Date.now()
  const sign = () => (lastSign = Date.now())
  // `passive` promises the browser that the scrolling doesn't have to wait for this.
  for (const event of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'visibilitychange']) {
    document.addEventListener(event, sign, { passive: true, capture: true })
  }

  setInterval(() => {
    const now = Date.now()
    const isStudying =
      STUDY_PAGES.has(String(router.currentRoute.value.name)) &&
      document.visibilityState === 'visible' &&
      now - lastSign < AWAY_AFTER
    // Always the same number, not the time since the last tick: the computer may have been asleep.
    if (isStudying && !isCountedAlready(now)) addStudyTime(TICK_SECONDS, now)
  }, TICK_SECONDS * 1000)
}
