/**
 * The addresses of the pages, and text without its formatting. The app and `vite.config.ts` both
 * use this file, so it imports nothing that only works in the browser or only in Node.
 */
import type { Deck } from './decks.ts'
import type { Drill } from './practice.ts'
import type { Topic } from './reference.ts'
import type { Block, Inline, QuranRef, TableText } from './schema.ts'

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

/** The English title of a box, by which the app recognises it. */
export function boxTitle({ title, source }: Extract<Block, { type: 'box' }>): string {
  return source ?? plainText(title)
}

/** The English text of a table: its own, or the one that a translated table brings along. */
export function tableText({ header, rows, source }: Extract<Block, { type: 'table' }>): TableText {
  // Not `plainText`: a cell can quote the Quran, and no column or answer is recognised by that.
  const text = (cells: Inline[][]) => cells.map((cell) => plainText(cell.filter((node) => typeof node === 'string' || node.type !== 'quran')))
  return source ?? { header: text(header), rows: rows.map(text) }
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

export const REFERENCE_PATH = '/reference'

export function topicPath(topic: Topic): string {
  return `${REFERENCE_PATH}/${topic.id}`
}

export const PRACTICE_PATH = '/practice'

export function drillPath(drill: Pick<Drill, 'id'>): string {
  return `${PRACTICE_PATH}/${drill.id}`
}

export function deckPath(deck: Pick<Deck, 'id'>): string {
  return `${PRACTICE_PATH}/cards/${deck.id}`
}

export const SEARCH_PATH = '/search'
export const PRIVACY_PATH = '/privacy'
