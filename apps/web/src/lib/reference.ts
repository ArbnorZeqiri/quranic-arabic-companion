import type { Book, ChapterSummary, Section } from '@/content/schema'
import { topics, type ChapterPlace, type Topic } from '@/content/reference'
import { findBook, loadChapter } from '@/lib/books'

export interface BookChapter {
  book: Book
  chapter: ChapterSummary
}

export interface ReferenceTable extends BookChapter {
  section: Section
  taughtIn: BookChapter[]
}

export interface LoadedTopic {
  topic: Topic
  tables: ReferenceTable[]
}

/** Loads the tables of a topic from the books. Unknown topics give `undefined`. */
export async function loadTopic(id: string): Promise<LoadedTopic | undefined> {
  const topic = topics.find((topic) => topic.id === id)
  if (!topic) return

  const tables = topic.tables.map(async (place) => {
    const chapter = await loadChapter(place.book, place.chapter)
    const section = chapter?.sections.find((section) => section.id === place.section)
    if (!section) throw missing(place)
    return { ...findChapter(place), section, taughtIn: place.taughtIn.map(findChapter) }
  })
  return { topic, tables: await Promise.all(tables) }
}

/** The chapters of each book together, for texts like "Book 1: …, …". */
export function byBook(places: BookChapter[]): { book: Book; chapters: ChapterSummary[] }[] {
  const books = [...new Set(places.map(({ book }) => book))]
  return books.map((book) => ({ book, chapters: places.filter((place) => place.book === book).map(({ chapter }) => chapter) }))
}

export function findChapter(place: ChapterPlace): BookChapter {
  const book = findBook(place.book)
  const chapter = book?.chapters.find((chapter) => chapter.id === place.chapter)
  if (!book || !chapter) throw missing(place)
  return { book, chapter }
}

function missing(place: ChapterPlace): Error {
  return new Error(`The books have no ${JSON.stringify(place)}. See src/content/reference.ts.`)
}
