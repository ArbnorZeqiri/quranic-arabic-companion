import type { Book, ChapterSummary, Section } from '../content/schema.ts'
import { fieldsOf, stored } from './storage.ts'

export interface Place {
  book: number
  chapter: string
  /** The section that the place is in. There is none before the first section. */
  section?: string
  /** Index of the block of text at the top of the screen. 0 is the start of the chapter. */
  block: number
}

export interface Progress {
  /** The last place in each book. The book that was open last comes first. */
  places: Place[]
  /** Chapters marked as read, written as "1/3" for Book 1, Chapter 3. */
  read: string[]
}

export function parseProgress(saved: unknown): Progress {
  const { places, read } = fieldsOf(saved)
  return {
    places: Array.isArray(places) ? places.filter(isPlace) : [],
    read: Array.isArray(read) ? read.filter((key) => typeof key === 'string') : [],
  }
}

function isPlace(saved: unknown): saved is Place {
  const { book, chapter, section, block } = fieldsOf(saved)
  return (
    Number.isInteger(book) &&
    typeof chapter === 'string' &&
    (section === undefined || typeof section === 'string') &&
    Number.isInteger(block)
  )
}

const { state, change, reload } = stored('progress', parseProgress)

export const progress = state
export const reloadProgress = reload

export function resetProgress() {
  change({ places: [], read: [] })
}

export function findPlace(book: number): Place | undefined {
  return progress.places.find((place) => place.book === book)
}

export function rememberPlace(place: Place) {
  const known = findPlace(place.book)
  // Someone who opens the same chapter again, but doesn't read on, keeps the place further down.
  if (place.block === 0 && known?.chapter === place.chapter) place = known

  const last = progress.places[0]
  if (last?.book === place.book && last.chapter === place.chapter && last.block === place.block) return
  const others = progress.places.filter((other) => other.book !== place.book)
  change({ places: [{ ...place }, ...others] })
}

export interface LastPlace {
  chapter: ChapterSummary
  section?: Pick<Section, 'id' | 'title'>
}

/** Where the reader stopped in this book, with titles. A chapter that no longer exists doesn't count. */
export function lastPlace(book: Book): LastPlace | undefined {
  const place = findPlace(book.number)
  const chapter = book.chapters.find(({ id }) => id === place?.chapter)
  return chapter && { chapter, section: chapter.sections.find(({ id }) => id === place?.section) }
}

export function isRead(book: number, chapter: string): boolean {
  return progress.read.includes(`${book}/${chapter}`)
}

export function markAsRead(book: number, chapter: string, read: boolean) {
  const key = `${book}/${chapter}`
  const others = progress.read.filter((other) => other !== key)
  change({ read: read ? [...others, key] : others })
}
