/**
 * The shape of the search index, which `scripts/books/search.ts` makes from the books.
 *
 * Like the chapters, it never holds Quran text, only the place of each quote. The app reads
 * the words from `content/quran/` and works out there which letters to search for.
 */
import type { QuranRef } from './schema.ts'

/** Text without its formatting, in the order of the page. Arabic is part of the strings. */
export type SearchText = (string | QuranRef)[]

/** The text under one heading of a book, or about one āyah: what a search result links to. */
export interface Passage {
  book: number
  /** Missing when the passage describes the book itself. */
  chapter?: string
  /** The section it belongs to. Missing before the first one. */
  section?: string
  /** Where on the page it starts: the id of a heading or of an āyah. */
  anchor?: string
  /** The āyah of al-Kahf that it is about. */
  ayah?: number
  /** The heading that it starts with, or the name of the āyah. */
  title: SearchText
  /** Paragraphs, list items, table rows and so on. Table headers are left out. */
  texts: SearchText[]
}

/** A place where a book writes out the letters of a root. */
export interface RootPlace {
  /** Index in `SearchIndex.passages`, and in the `texts` of that passage. */
  passage: number
  text: number
  /** The words that the book says have this root. Empty if it only mentions the root. */
  words: string[]
}

export interface StatedRoot {
  /** The letters with a space between them, as in the books. */
  letters: string
  places: RootPlace[]
}

export interface SearchIndex {
  passages: Passage[]
  roots: StatedRoot[]
}
