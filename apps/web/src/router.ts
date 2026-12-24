import { createRouter, type RouteLocationNormalized, type Router, type RouterHistory } from 'vue-router'
import { KAHF_PATH, PRACTICE_PATH, PRIVACY_PATH, REFERENCE_PATH, SEARCH_PATH } from '@/content/pages'
import type { Book, Chapter } from '@/content/schema'
import type { AyahPageData, KahfPart } from '@/lib/kahf'
import type { LoadedDeck } from '@/lib/decks'
import { bookTitle, chapterTitle, deckTitle, drillTitle, messages, topicTitle } from '@/lib/language'
import type { LoadedDrill } from '@/lib/practice'
import { progress } from '@/lib/progress'
import { findTarget } from '@/lib/reading-place'
import type { LoadedTopic } from '@/lib/reference'
import HomePage from '@/pages/HomePage.vue'

// `meta` is the router's place for extra data about a page. This adds our fields to its type.
declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    book?: Book
    chapter?: Chapter
    kahfParts?: KahfPart[]
    ayah?: AyahPageData
    topic?: LoadedTopic
    drill?: LoadedDrill
    deck?: LoadedDeck
  }
}

// `import()` inside a function puts the page in its own file, fetched on the first visit.
const BookPage = () => import('@/pages/BookPage.vue')
const ChapterPage = () => import('@/pages/ChapterPage.vue')
const KahfPage = () => import('@/pages/KahfPage.vue')
const AyahPage = () => import('@/pages/AyahPage.vue')
const TopicPage = () => import('@/pages/TopicPage.vue')
const DrillPage = () => import('@/pages/DrillPage.vue')
const DeckPage = () => import('@/pages/DeckPage.vue')

/**
 * Both parameters are here so that the tests can run without a browser. `follow` adds its own
 * steps to every change of page. They must come before the loading below, because the router
 * runs them in the order in which they are added.
 */
export function createAppRouter(history: RouterHistory, follow?: (router: Router) => void) {
  const router = createRouter({
    history,
    routes: [
      {
        path: '/',
        name: 'home',
        component: HomePage,
        props: (to) => ({ lastBook: to.meta.book }),
      },
      {
        path: '/books/:book([1-9]\\d*)',
        name: 'book',
        component: BookPage,
        props: (to) => ({ book: to.meta.book }),
      },
      {
        path: '/books/:book([1-9]\\d*)/:chapter',
        name: 'chapter',
        component: ChapterPage,
        props: (to) => ({ book: to.meta.book, chapter: to.meta.chapter }),
      },
      {
        path: KAHF_PATH,
        name: 'kahf',
        component: KahfPage,
        props: (to) => ({ parts: to.meta.kahfParts }),
        meta: { title: messages.pages.kahf.title },
      },
      {
        path: `${KAHF_PATH}/:ayah([1-9]\\d*)`,
        name: 'ayah',
        component: AyahPage,
        props: (to) => ({ data: to.meta.ayah }),
      },
      {
        path: REFERENCE_PATH,
        name: 'reference',
        component: () => import('@/pages/ReferenceIndexPage.vue'),
        meta: { title: messages.pages.reference.title },
      },
      {
        path: `${REFERENCE_PATH}/:topic`,
        name: 'topic',
        component: TopicPage,
        props: (to) => ({ ...to.meta.topic }),
      },
      {
        path: PRACTICE_PATH,
        name: 'practice',
        component: () => import('@/pages/PracticePage.vue'),
        meta: { title: messages.pages.practice.title },
      },
      {
        path: `${PRACTICE_PATH}/:drill`,
        name: 'drill',
        component: DrillPage,
        props: (to) => ({ ...to.meta.drill }),
      },
      {
        path: `${PRACTICE_PATH}/cards/:deck`,
        name: 'deck',
        component: DeckPage,
        props: (to) => ({ ...to.meta.deck }),
      },
      {
        path: SEARCH_PATH,
        name: 'search',
        component: () => import('@/pages/SearchPage.vue'),
        meta: { title: messages.pages.search.title },
      },
      {
        path: PRIVACY_PATH,
        name: 'privacy',
        component: () => import('@/pages/PrivacyPage.vue'),
        meta: { title: messages.pages.privacy.title },
      },
      {
        path: '/:path(.*)*',
        name: 'not-found',
        component: () => import('@/pages/NotFoundPage.vue'),
        meta: { title: messages.pages.notFound },
      },
    ],
    scrollBehavior(to, from, saved) {
      if (saved) return { ...saved, behavior: 'instant' } // back and forward
      // While someone types a search, only the query in the address changes.
      if (to.name === 'search' && from.name === 'search') return false
      const target = findTarget(to)
      // Without `behavior`, the CSS decides, which also respects "reduce motion".
      if (target && to.path === from.path) return { el: target, top: 16 }
      if (target) return { el: target, top: 16, behavior: 'instant' }
      return { top: 0, behavior: 'instant' }
    },
  })

  follow?.(router)

  // Load the text before the page opens, so a page is complete as soon as it shows and a
  // link to a section finds it. The page's code loads at the same time, not afterwards.
  router.beforeEach(async (to) => {
    if (to.name === 'home') {
      to.meta.book = await loadLastBook()
      return
    }
    if (to.name === 'kahf') {
      const { kahfParts } = await import('@/lib/kahf')
      to.meta.kahfParts = kahfParts()
      return
    }
    if (to.name === 'ayah') {
      const number = Number(to.params.ayah)
      const { loadAyah } = await import('@/lib/kahf')
      const [ayah] = await Promise.all([loadAyah(number), AyahPage()])
      if (!ayah) return notFound(to)
      to.meta.ayah = ayah
      to.meta.title = messages.ayahTitle(number)
      return
    }
    if (to.name !== 'book' && to.name !== 'chapter') return

    const { findBook, loadChapter } = await import('@/lib/books')
    const book = findBook(Number(to.params.book))
    if (!book) return notFound(to)
    to.meta.book = book
    to.meta.title = bookTitle(book)
    if (to.name === 'book') return

    const [chapter] = await Promise.all([
      loadChapter(book.number, String(to.params.chapter)),
      ChapterPage(),
    ])
    if (!chapter) return notFound(to)
    to.meta.chapter = chapter
    to.meta.title = chapterTitle(book, chapter)
  })

  // The same for a reference page, whose tables come from the books.
  router.beforeEach(async (to) => {
    if (to.name !== 'topic') return

    const { loadTopic } = await import('@/lib/reference')
    const [loaded] = await Promise.all([loadTopic(String(to.params.topic)), TopicPage()])
    if (!loaded) return notFound(to)
    to.meta.topic = loaded
    to.meta.title = topicTitle(loaded.topic)
  })

  // And for a drill, whose questions come from the tables in the books.
  router.beforeEach(async (to) => {
    if (to.name !== 'drill') return

    const { loadDrill } = await import('@/lib/practice')
    const [loaded] = await Promise.all([loadDrill(String(to.params.drill)), DrillPage()])
    if (!loaded) return notFound(to)
    to.meta.drill = loaded
    to.meta.title = drillTitle(loaded.drill)
  })

  router.beforeEach(async (to) => {
    if (to.name !== 'deck') return

    const { loadDeck } = await import('@/lib/decks')
    const [loaded] = await Promise.all([loadDeck(String(to.params.deck)), DeckPage()])
    if (!loaded) return notFound(to)
    to.meta.deck = loaded
    to.meta.title = deckTitle(loaded.deck)
  })

  return router
}

/**
 * The landing page links to the chapter that was open last, and needs its title for that. Without
 * a connection the list of titles may not load. The page then opens without that link.
 */
async function loadLastBook(): Promise<Book | undefined> {
  const place = progress.places[0]
  if (!place) return
  try {
    const { findBook } = await import('@/lib/books')
    return findBook(place.book)
  } catch {
    return
  }
}

/** Shows the "not found" page and keeps the address that was asked for. */
function notFound(to: RouteLocationNormalized) {
  const path = to.path.split('/').filter(Boolean).map(decode)
  return { name: 'not-found', params: { path }, query: to.query, hash: to.hash, replace: true }
}

/** The router encodes the parts of an address again, so they must be plain text here. */
function decode(part: string): string {
  try {
    return decodeURIComponent(part)
  } catch {
    return part // not valid, such as a "%" by itself
  }
}
