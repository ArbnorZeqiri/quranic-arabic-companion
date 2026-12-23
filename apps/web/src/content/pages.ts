/**
 * The addresses and titles of the pages. The router uses them in the browser, and
 * `vite.config.ts` uses them in Node to write one HTML file per page. So this file imports
 * nothing that only works in one of the two.
 */
import type { Topic } from './reference.ts'
import type { Book, ChapterSummary, Inline } from './schema.ts'

export const SITE_NAME = 'Qur’anic Arabic Companion'

/** The books that the reader shows. The others can only be downloaded as a PDF. */
export const READABLE_BOOKS: readonly number[] = [1]

export function isReadable(book: Book): boolean {
  return READABLE_BOOKS.includes(book.number)
}

/** Text without its formatting, for places that can't hold HTML, such as the browser tab. */
export function plainText(content: Inline[]): string {
  return content
    .map((node) => {
      if (typeof node === 'string') return node
      if (node.type === 'arabic') return node.text
      if (node.type === 'quran') throw new Error('A page title cannot quote the Quran')
      return plainText(node.content)
    })
    .join('')
}

/** "Chapter 3" or "Introduction". The appendix and afterword already say it in their title. */
export function chapterLabel(id: string): string | undefined {
  if (/^\d+$/.test(id)) return `Chapter ${id}`
  return id === 'introduction' ? 'Introduction' : undefined
}

export function bookPath(book: number): string {
  return `/books/${book}`
}

export function chapterPath(book: number, chapter: string): string {
  return `${bookPath(book)}/${chapter}`
}

export function bookTitle(book: Book): string {
  return `Book ${book.number}: ${book.shortTitle}`
}

export function chapterTitle(book: Book, chapter: Pick<ChapterSummary, 'title'>): string {
  return `${plainText(chapter.title)} · ${bookTitle(book)}`
}

export const REFERENCE_PATH = '/reference'
export const REFERENCE_TITLE = 'Reference tables'

export function topicPath(topic: Topic): string {
  return `${REFERENCE_PATH}/${topic.id}`
}

export function topicTitle(topic: Topic): string {
  return `${topic.title} · ${REFERENCE_TITLE}`
}

export interface PageInfo {
  path: string
  title: string
  description: string
}

/** Every page of the reader. The home page is not in this list. */
export function readerPages(books: Book[]): PageInfo[] {
  return books.flatMap((book) => {
    const page = {
      path: bookPath(book.number),
      title: bookTitle(book),
      description: `${book.title}: ${book.subtitle}.`,
    }
    if (!isReadable(book)) return [page]
    return [
      page,
      ...book.chapters.map((chapter) => ({
        path: chapterPath(book.number, chapter.id),
        title: chapterTitle(book, chapter),
        description: `${chapterLabel(chapter.id) ?? plainText(chapter.title)} of ${book.title}, a free book on the grammar of the Qur’an.`,
      })),
    ]
  })
}

/** The list of reference tables, and one page for each topic. */
export function referencePages(topics: Topic[]): PageInfo[] {
  const source = 'from six free books on the grammar of the Qur’an'
  return [
    {
      path: REFERENCE_PATH,
      title: REFERENCE_TITLE,
      description: `Tables of pronouns, verb families, endings and more, ${source}.`,
    },
    ...topics.map((topic) => ({
      path: topicPath(topic),
      title: topicTitle(topic),
      description: `${topic.title}: reference tables ${source}.`,
    })),
  ]
}
