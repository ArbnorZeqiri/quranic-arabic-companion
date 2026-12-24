import { nextTick, reactive } from 'vue'
import {
  isNavigationFailure,
  NavigationFailureType,
  START_LOCATION,
  type RouteLocationNormalized,
  type Router,
} from 'vue-router'
import { messages } from '@/lib/language'
import { findTarget } from '@/lib/reading-place'

/** What the page frame shows while a page loads, or when that fails. */
export const navigation = reactive({
  isSlow: false,
  /** Address of the page that could not be loaded. */
  failed: undefined as string | undefined,
})

/** Does what a browser does by itself when a link opens a new page. */
export function followNavigation(router: Router) {
  let latest: RouteLocationNormalized | undefined
  let timer: number | undefined
  const stopWaiting = () => {
    window.clearTimeout(timer)
    navigation.isSlow = false
  }

  router.beforeEach((to) => {
    stopWaiting()
    latest = to
    timer = window.setTimeout(() => (navigation.isSlow = true), 300)
  })

  router.afterEach(async (to, from, failure) => {
    // A link to the page that is already open. It only matters when an error covers that page.
    const isSamePage = isNavigationFailure(failure, NavigationFailureType.duplicated)
    // When someone clicks another link before a page has loaded, the older click ends here too.
    if (to !== latest && !isSamePage) return
    stopWaiting()
    if (failure && !(isSamePage && navigation.failed)) return

    navigation.failed = undefined
    document.title = to.meta.title ? `${to.meta.title} · ${messages.siteName}` : messages.siteName
    if (from === START_LOCATION) return
    // While someone types a search, only the address changes. The focus stays in the box.
    if (to.name === 'search' && from.name === 'search' && to.query.q) return
    await moveFocus(to)
  })

  router.onError(async (error, to, from) => {
    if (to !== latest) return
    stopWaiting()
    console.error(error)
    const address = router.resolve(to.fullPath).href
    // Each new version of the site replaces the files of the old one. A page that was open
    // before then asks for files that are gone, and loading the address afresh fixes that.
    if (from !== START_LOCATION && navigator.onLine) return openAfresh(address)
    navigation.failed = address
    document.title = `${messages.pages.failed} · ${messages.siteName}`
    await moveFocus()
  })
}

/**
 * Moves the keyboard focus to the new page or section. Without this it stays on the link that
 * was clicked, and a screen reader doesn't notice that the page has changed. An empty search
 * page has a box with `autofocus`, to type in at once.
 */
async function moveFocus(to?: RouteLocationNormalized) {
  await nextTick()
  const target =
    (to && findTarget(to)) ??
    document.querySelector<HTMLElement>('main [autofocus]') ??
    document.querySelector<HTMLElement>('main h1')
  if (!target) return
  if (!target.matches('input, [tabindex]')) target.tabIndex = -1
  target.focus({ preventScroll: true })
}

/** Loads an address from the server, also when it is the current one. */
export function openAfresh(address: string) {
  const target = new URL(address, window.location.href)
  // With a `#section` the browser would only scroll, because the page is the same.
  if (target.pathname === window.location.pathname) window.location.reload()
  else window.location.assign(target)
}
