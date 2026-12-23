import { createRouter, type RouteLocationNormalized, type RouterHistory } from 'vue-router'
import { bookTitle, chapterTitle, isReadable } from '@/content/pages'
import type { Book, Chapter } from '@/content/schema'
import { progress } from '@/lib/progress'
import { findTarget } from '@/lib/reading-place'
import HomePage from '@/pages/HomePage.vue'

// `meta` is the router's place for extra data about a page. This adds our fields to its type.
declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    book?: Book
    chapter?: Chapter
  }
}

// `import()` inside a function puts the page in its own file, fetched on the first visit.
const BookPage = () => import('@/pages/BookPage.vue')
const ChapterPage = () => import('@/pages/ChapterPage.vue')

/** The history is a parameter so that the tests can run without a browser. */
export function createAppRouter(history: RouterHistory) {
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
        path: '/:path(.*)*',
        name: 'not-found',
        component: () => import('@/pages/NotFoundPage.vue'),
        meta: { title: 'Page not found' },
      },
    ],
    scrollBehavior(to, from, saved) {
      const target = findTarget(to)
      // Without `behavior`, the CSS decides, which also respects "reduce motion".
      if (target && to.path === from.path) return { el: target, top: 16 }
      if (saved) return { ...saved, behavior: 'instant' }
      if (target) return { el: target, top: 16, behavior: 'instant' }
      return { top: 0, behavior: 'instant' }
    },
  })

  // Load the text before the page opens, so a page is complete as soon as it shows and a
  // link to a section finds it. The page's code loads at the same time, not afterwards.
  router.beforeEach(async (to) => {
    if (to.name === 'home') {
      to.meta.book = await loadLastBook()
      return
    }
    if (to.name !== 'book' && to.name !== 'chapter') return

    const { findBook, loadChapter } = await import('@/lib/books')
    const book = findBook(Number(to.params.book))
    if (!book) return notFound(to)
    to.meta.book = book
    to.meta.title = bookTitle(book)
    if (to.name === 'book') return

    if (!isReadable(book)) return { name: 'book', params: { book: book.number }, replace: true }
    const [chapter] = await Promise.all([
      loadChapter(book.number, String(to.params.chapter)),
      ChapterPage(),
    ])
    if (!chapter) return notFound(to)
    to.meta.chapter = chapter
    to.meta.title = chapterTitle(book, chapter)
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
  const path = to.path.split('/').filter(Boolean)
  return { name: 'not-found', params: { path }, query: to.query, hash: to.hash, replace: true }
}
