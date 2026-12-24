/**
 * Prints the books as PDFs: `npm run print`, or `npm run print 1 4` for some of them.
 *
 * The page apps/web/print/ shows a whole book with the components of the reader, so the PDFs say
 * the same as the app. An installed Chrome or Edge turns it into a PDF.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chapterAnchor, sectionAnchor } from '../apps/web/print/anchors.ts'
import { plainText } from '../apps/web/src/content/pages.ts'
import type { Book } from '../apps/web/src/content/schema.ts'
import { titlesIn } from '../apps/web/src/content/titles.ts'
import { en } from '../apps/web/src/messages/en.ts'
import { withPage, type Page } from './books/browser.ts'
import { addBookmarks, pagesOf } from './books/pdf.ts'
import { contentSum, pdfFile, pdfSum, readBooks, RECORD, type PdfRecord } from './books/pdf-record.ts'

// The PDFs are in English.
const { chapterLabel } = titlesIn(en)

const SITE = 'https://arbnorzeqiri.github.io/quranic-arabic-companion/'
const edition = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(new Date())

const chosen = process.argv.slice(2).map(Number)
const books = readBooks().filter(({ number }) => !chosen.length || chosen.includes(number))

const root = fileURLToPath(new URL('../apps/web', import.meta.url))
const server = await createServer({ root, base: '/', logLevel: 'warn', server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const address = server.httpServer!.address() as { port: number }

try {
  await withPage(async (page) => {
    for (const book of books) {
      const pdf = await print(page, book)
      writeFileSync(pdfFile(book), pdf)
      record(book)
      console.log(`✓ ${book.pdf}: ${Object.values(pagesOf(pdf)).length} places, ${Math.round(pdf.length / 1024)} KB`)
    }
  })
} finally {
  await server.close()
}

async function print(page: Page, book: Book): Promise<Buffer> {
  const query = new URLSearchParams({ book: String(book.number), edition, site: SITE })
  await page.open(`http://127.0.0.1:${address.port}/print/index.html?${query}`)
  await waitFor(page, book)

  // Browsers can't write page numbers into the contents. So print once to find them, and again
  // with the numbers. A third time is only needed if the numbers themselves moved something.
  let pages: Record<string, number> = {}
  for (let attempt = 0; attempt < 3; attempt++) {
    const pdf = await page.pdf()
    const found = pagesOf(pdf)
    if (JSON.stringify(found) === JSON.stringify(pages)) return addBookmarks(pdf, bookmarks(book))
    pages = found
    await page.run(`window.showPages(${JSON.stringify(pages)})`)
  }
  throw new Error(`The page numbers of Book ${book.number} keep changing.`)
}

async function waitFor(page: Page, book: Book) {
  const isReady = `document.documentElement.dataset.ready === 'yes' && document.title.startsWith('Book ${book.number}:')`
  for (let i = 0; i < 150; i++) {
    // The page may be loading, and then there is nothing to ask yet.
    if (await page.run<boolean>(isReady).catch(() => false)) return
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error(`Book ${book.number} didn't load. Open /print/index.html?book=${book.number} in the dev server to see why.`)
}

function bookmarks(book: Book) {
  return [
    { title: 'Contents', place: 'contents' },
    ...book.chapters.map((chapter) => ({
      title: [/^\d/.test(chapter.id) && chapterLabel(chapter.id), plainText(chapter.title)].filter(Boolean).join(': '),
      place: chapterAnchor(chapter.id),
      children: chapter.sections.map((section) => ({
        title: plainText(section.title),
        place: sectionAnchor(chapter.id, section.id),
      })),
    })),
  ]
}

function record(book: Book) {
  const records = (existsSync(RECORD) ? JSON.parse(readFileSync(RECORD, 'utf8')) : {}) as Record<string, PdfRecord>
  records[book.pdf] = { edition, content: contentSum(book), pdf: pdfSum(book) }
  const sorted = Object.fromEntries(Object.entries(records).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(RECORD, `${JSON.stringify(sorted, null, 2)}\n`)
}
