/**
 * The addresses and titles of the pages. The router uses them in the browser, and
 * `vite.config.ts` uses them in Node to write one HTML file per page. So this file imports
 * nothing that only works in one of the two.
 */
import { decks, type Deck } from './decks.ts'
import { drills, type Drill } from './practice.ts'
import type { Topic } from './reference.ts'
import type { Book, ChapterSummary, Inline, QuranRef } from './schema.ts'

export const SITE_NAME = 'Qur’anic Arabic Companion'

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

export const KAHF_PATH = '/kahf'
export const KAHF_AYAH_COUNT = 110

/** The page of an āyah of Sūrat al-Kahf. */
export function ayahPath(ayah: number): string {
  return `${KAHF_PATH}/${ayah}`
}

/** The place in a chapter where an āyah is shown in full. */
export function ayahAnchor({ surah, ayah }: QuranRef): string {
  return `ayah-${surah}-${ayah}`
}

export function ayahTitle(ayah: number): string {
  return `Sūrat al-Kahf, āyah ${ayah}`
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

export const PRACTICE_PATH = '/practice'
export const PRACTICE_TITLE = 'Practise'

export function drillPath(drill: Pick<Drill, 'id'>): string {
  return `${PRACTICE_PATH}/${drill.id}`
}

export function drillTitle(drill: Drill): string {
  return `${drill.title} · ${PRACTICE_TITLE}`
}

export function deckPath(deck: Pick<Deck, 'id'>): string {
  return `${PRACTICE_PATH}/cards/${deck.id}`
}

export function deckTitle(deck: Deck): string {
  return `${deck.title}: flashcards · ${PRACTICE_TITLE}`
}

export interface PageInfo {
  path: string
  title: string
  description: string
}

export const searchPage: PageInfo = {
  path: '/search',
  title: 'Search',
  description:
    'Search the six books and Sūrat al-Kahf: in Arabic with or without vowel marks, by root, and in English.',
}

export const privacyPage: PageInfo = {
  path: '/privacy',
  title: 'Privacy',
  description: 'What this app saves on your device, and what others can see when you use it.',
}

/** Every page except the home page. */
export function allPages(books: Book[], topics: Topic[]): PageInfo[] {
  return [...readerPages(books), ...kahfPages(), ...referencePages(topics), ...practicePages(), searchPage, privacyPage]
}

function kahfPages(): PageInfo[] {
  const ayat = Array.from({ length: KAHF_AYAH_COUNT }, (_, i) => i + 1)
  return [
    {
      path: KAHF_PATH,
      title: 'Sūrat al-Kahf, āyah by āyah',
      description: 'What six free books on the grammar of the Qur’an say about each of the 110 āyāt of Sūrat al-Kahf.',
    },
    ...ayat.map((ayah) => ({
      path: ayahPath(ayah),
      title: ayahTitle(ayah),
      description: `The words and grammar of Sūrat al-Kahf 18:${ayah}, as far as six free books explain them.`,
    })),
  ]
}

function readerPages(books: Book[]): PageInfo[] {
  return books.flatMap((book) => [
    {
      path: bookPath(book.number),
      title: bookTitle(book),
      description: `${book.title}: ${book.subtitle}.`,
    },
    ...book.chapters.map((chapter) => ({
      path: chapterPath(book.number, chapter.id),
      title: chapterTitle(book, chapter),
      description: `${chapterLabel(chapter.id) ?? plainText(chapter.title)} of ${book.title}, a free book on the grammar of the Qur’an.`,
    })),
  ])
}

/** The list of reference tables, and one page for each topic. */
function referencePages(topics: Topic[]): PageInfo[] {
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

function practicePages(): PageInfo[] {
  return [
    {
      path: PRACTICE_PATH,
      title: PRACTICE_TITLE,
      description: 'Short drills on the words of Sūrat al-Kahf and flashcards, made from six free books on the grammar of the Qur’an.',
    },
    ...drills.map((drill) => ({
      path: drillPath(drill),
      title: drillTitle(drill),
      description: `${drill.description} A drill on the words of Sūrat al-Kahf.`,
    })),
    ...decks.map((deck) => ({
      path: deckPath(deck),
      title: deckTitle(deck),
      description: `${deck.description} Flashcards from six free books on the grammar of the Qur’an.`,
    })),
  ]
}
