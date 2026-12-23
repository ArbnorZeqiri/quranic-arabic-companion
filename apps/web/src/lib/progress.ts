import type { Book, ChapterSummary } from '../content/schema.ts'
import { fieldsOf, stored } from './storage.ts'

export interface Place {
  book: number
  chapter: string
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
  const { book, chapter, block } = fieldsOf(saved)
  return Number.isInteger(book) && typeof chapter === 'string' && Number.isInteger(block)
}

const { state, change, reload } = stored('progress', parseProgress)

export const progress = state
export const reloadProgress = reload

export function findPlace(book: number): Place | undefined {
  return progress.places.find((place) => place.book === book)
}

export function rememberPlace({ book, chapter, block }: Place) {
  const known = findPlace(book)
  // Someone who opens the same chapter again, but doesn't read on, keeps the place further down.
  if (block === 0 && known?.chapter === chapter) block = known.block

  const last = progress.places[0]
  if (last?.book === book && last.chapter === chapter && last.block === block) return
  const others = progress.places.filter((place) => place.book !== book)
  change({ places: [{ book, chapter, block }, ...others] })
}

/** The chapter of this book that was open last. A chapter that no longer exists doesn't count. */
export function lastChapter(book: Book): ChapterSummary | undefined {
  const place = findPlace(book.number)
  return book.chapters.find((chapter) => chapter.id === place?.chapter)
}

export function isRead(book: number, chapter: string): boolean {
  return progress.read.includes(`${book}/${chapter}`)
}

export function markAsRead(book: number, chapter: string, read: boolean) {
  const key = `${book}/${chapter}`
  const others = progress.read.filter((other) => other !== key)
  change({ read: read ? [...others, key] : others })
}
