/**
 * The titles of the pages, in one language. The app uses them through `src/lib/language.ts`, and
 * `vite.config.ts` uses them in Node to write one HTML file per page. So this file imports nothing
 * that only works in one of the two.
 */
import type { Messages } from '../messages/en.ts'
import { decks, type Deck } from './decks.ts'
import {
  ayahPath,
  bookPath,
  chapterPath,
  deckPath,
  drillPath,
  KAHF_AYAH_COUNT,
  KAHF_PATH,
  plainText,
  PRACTICE_PATH,
  REFERENCE_PATH,
  PRIVACY_PATH,
  SEARCH_PATH,
  topicPath,
} from './pages.ts'
import { drills, type Drill } from './practice.ts'
import type { Topic } from './reference.ts'
import type { Book, ChapterSummary } from './schema.ts'

export interface PageInfo {
  path: string
  title: string
  description: string
}

export function titlesIn(messages: Messages) {
  const { pages } = messages

  /** "Chapter 3" or "Introduction". The appendix and afterword already say it in their title. */
  function chapterLabel(id: string): string | undefined {
    if (/^\d+$/.test(id)) return messages.chapter(id)
    return id === 'introduction' ? messages.introduction : undefined
  }

  const bookTitle = (book: Book) => messages.bookTitle(book.number, book.shortTitle)
  const chapterTitle = (book: Book, chapter: Pick<ChapterSummary, 'title'>) => `${plainText(chapter.title)} · ${bookTitle(book)}`
  const topicTitle = (topic: Topic) => `${messages.topics[topic.id]} · ${pages.reference.title}`
  const drillTitle = (drill: Drill) => `${messages.drills[drill.id].title} · ${pages.practice.title}`
  const deckTitle = (deck: Deck) => `${pages.deckTitle(messages.decks[deck.id].title)} · ${pages.practice.title}`

  /** Every page except the home page. */
  function allPages(books: Book[], topics: Topic[]): PageInfo[] {
    return [
      ...readerPages(books),
      ...kahfPages(),
      ...referencePages(topics),
      ...practicePages(),
      { path: SEARCH_PATH, ...pages.search },
      { path: PRIVACY_PATH, ...pages.privacy },
    ]
  }

  function readerPages(books: Book[]): PageInfo[] {
    return books.flatMap((book) => [
      { path: bookPath(book.number), title: bookTitle(book), description: `${book.title}: ${book.subtitle}.` },
      ...book.chapters.map((chapter) => ({
        path: chapterPath(book.number, chapter.id),
        title: chapterTitle(book, chapter),
        description: pages.chapter(chapterLabel(chapter.id) ?? plainText(chapter.title), book.title),
      })),
    ])
  }

  function kahfPages(): PageInfo[] {
    const ayat = Array.from({ length: KAHF_AYAH_COUNT }, (_, i) => i + 1)
    return [
      { path: KAHF_PATH, ...pages.kahf },
      ...ayat.map((ayah) => ({ path: ayahPath(ayah), title: messages.ayahTitle(ayah), description: pages.ayah(ayah) })),
    ]
  }

  /** The list of reference tables, and one page for each topic. */
  function referencePages(topics: Topic[]): PageInfo[] {
    return [
      { path: REFERENCE_PATH, ...pages.reference },
      ...topics.map((topic) => ({
        path: topicPath(topic),
        title: topicTitle(topic),
        description: pages.topic(messages.topics[topic.id]),
      })),
    ]
  }

  function practicePages(): PageInfo[] {
    return [
      { path: PRACTICE_PATH, ...pages.practice },
      ...drills.map((drill) => ({
        path: drillPath(drill),
        title: drillTitle(drill),
        description: pages.drill(messages.drills[drill.id].description),
      })),
      ...decks.map((deck) => ({
        path: deckPath(deck),
        title: deckTitle(deck),
        description: pages.deck(messages.decks[deck.id].description),
      })),
    ]
  }

  return { allPages, bookTitle, chapterLabel, chapterTitle, deckTitle, drillTitle, topicTitle }
}
