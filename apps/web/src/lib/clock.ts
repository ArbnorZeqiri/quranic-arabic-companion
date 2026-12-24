import { ref } from 'vue'

/**
 * The time, for pages that say something about today. `Date.now()` is not reactive: a page that
 * stays open overnight, as an installed app often does, would still show yesterday.
 */
export const now = ref(Date.now())

export function followClock() {
  const update = () => (now.value = Date.now())
  setInterval(update, 60 * 1000)
  // The browser slows timers down or stops them while the page is out of view.
  document.addEventListener('visibilitychange', update)
}
