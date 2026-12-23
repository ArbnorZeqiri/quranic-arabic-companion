import { watch } from 'vue'
import { keepPlaceDuring } from '@/lib/reading-place'
import { settings } from '@/lib/settings'

/** Shows the page in the chosen colours and text sizes, now and after every change. */
export function followSettings() {
  watch(settings, show, { immediate: true })
}

function show() {
  // <html data-theme="dark" data-arabic="large" …>: main.css has a rule for each choice.
  keepPlaceDuring(() => Object.assign(document.documentElement.dataset, settings))

  // The colour of the browser's own bar. index.html has one tag for light and one for dark, and
  // `media` says when each counts.
  for (const tag of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    if (settings.theme === 'device') tag.media = `(prefers-color-scheme: ${tag.dataset.theme})`
    else tag.media = tag.dataset.theme === settings.theme ? 'all' : 'not all'
  }
}
