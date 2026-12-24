/**
 * The page that `npm run print` turns into the PDFs: /print/index.html?book=1&edition=…
 * It exists only in the dev server. The build starts from the other index.html, so the
 * published site doesn't have it.
 */
import { createApp, reactive } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import '@/styles/main.css'
import { bookPath, chapterPath } from '@/content/pages'
import type { Chapter } from '@/content/schema'
import { findBook, loadChapter } from '@/lib/books'
import { bookTitle } from '@/lib/language'
import PrintBook from './PrintBook.vue'
import { chapterAnchor } from './anchors'

declare global {
  interface Window {
    /** Fills in the page numbers of the contents. The script finds them in a first PDF. */
    showPages: (pages: Record<string, number>) => Promise<void>
  }
}

const query = new URLSearchParams(location.search)
const site = query.get('site')!
const book = findBook(Number(query.get('book')))!
const chapters = (await Promise.all(book.chapters.map(({ id }) => loadChapter(book.number, id)))) as Chapter[]
const pages = reactive<Record<string, number>>({})

// The components of the reader hold router links. Here they only have to become addresses.
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:path(.*)*', component: { render: () => null } }],
})
createApp(PrintBook, { book, chapters, pages, site, edition: query.get('edition') })
  .use(router)
  .mount('#app')

// A link to a chapter of this book goes to its page in the PDF, any other one to the site.
const inThisBook = new Map([
  [bookPath(book.number), '#contents'],
  ...book.chapters.map(({ id }) => [chapterPath(book.number, id), `#${chapterAnchor(id)}`] as const),
])
for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')) {
  const path = link.getAttribute('href')!
  link.setAttribute('href', inThisBook.get(path) ?? site + path.slice(1))
}

document.title = `${bookTitle(book)} · Qur’anic Arabic Companion`
window.showPages = async (found) => {
  Object.assign(pages, found)
  await new Promise(requestAnimationFrame)
}
await Promise.all([...document.fonts].map((font) => font.load()))
document.documentElement.dataset.ready = 'yes'
