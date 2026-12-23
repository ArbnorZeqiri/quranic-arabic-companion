import { nextTick, reactive } from 'vue'
import { START_LOCATION, type Router } from 'vue-router'
import { SITE_NAME } from '@/content/pages'
import { findTarget } from '@/lib/reading-place'

/** What the page frame shows while a page loads, or when that fails. */
export const navigation = reactive({
  isSlow: false,
  /** Address of the page that could not be loaded. */
  failed: undefined as string | undefined,
})

/** Does what a browser does by itself when a link opens a new page. */
export function followNavigation(router: Router) {
  let timer: number | undefined
  const stopWaiting = () => {
    window.clearTimeout(timer)
    navigation.isSlow = false
  }

  router.beforeEach(() => {
    stopWaiting()
    timer = window.setTimeout(() => (navigation.isSlow = true), 300)
  })

  router.afterEach(async (to, from, failure) => {
    stopWaiting()
    if (failure) return
    navigation.failed = undefined
    document.title = to.meta.title ? `${to.meta.title} · ${SITE_NAME}` : SITE_NAME
    if (from === START_LOCATION) return

    // Move the keyboard focus to the new page or section. Without this it stays on the link
    // that was clicked, and a screen reader doesn't notice that the page has changed.
    await nextTick()
    const target = findTarget(to) ?? document.querySelector<HTMLElement>('main h1')
    if (!target) return
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1
    target.focus({ preventScroll: true })
  })

  router.onError((error, to, from) => {
    stopWaiting()
    console.error(error)
    const address = router.resolve(to.fullPath).href
    // Each new version of the site replaces the files of the old one. A page that was open
    // before then asks for files that are gone, and loading the address afresh fixes that.
    if (from !== START_LOCATION && navigator.onLine) window.location.assign(address)
    else navigation.failed = address
  })
}
