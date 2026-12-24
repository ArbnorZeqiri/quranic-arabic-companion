import { decks, type Deck } from '@/content/decks'
import { plainText } from '@/content/pages'
import type { Inline } from '@/content/schema'
import { loadChapter } from '@/lib/books'
import { findChapter, type BookChapter } from '@/lib/reference'

/** One side of a row: the name of each column, and what the row says there. */
export type Facts = { name: Inline[]; value: Inline[] }[]

export interface Flashcard {
  /** The deck and the front, so a card stays the same when the book gets more rows. */
  id: string
  ask: string
  front: Inline[]
  /** Usually one. Two where two tables explain the same word, such as لَا. */
  backs: Facts[]
}

export interface LoadedDeck {
  deck: Deck
  taughtIn: BookChapter[]
  cards: Flashcard[]
}

/** Loads the cards of a deck from the books. Unknown decks give `undefined`. */
export async function loadDeck(id: string): Promise<LoadedDeck | undefined> {
  const deck = decks.find((deck) => deck.id === id)
  if (!deck) return

  const cards = new Map<string, Flashcard>()
  for (const { book, chapter: chapterId, section: sectionId, front, ask } of deck.tables) {
    const chapter = await loadChapter(book, chapterId)
    const section = chapter?.sections.find((section) => section.id === sectionId)
    for (const block of section?.blocks ?? []) {
      if (block.type !== 'table') continue
      const column = block.header.findIndex((name) => plainText(name) === front)
      if (column < 0) continue
      for (const row of block.rows) {
        const id = `${deck.id}/${plainText(row[column]!)}`
        const back = block.header
          .map((name, i) => ({ name, value: row[i]! }))
          .filter(({ value }, i) => i !== column && value.length > 0)
        const card = cards.get(id)
        if (card) card.backs.push(back)
        else cards.set(id, { id, ask, front: row[column]!, backs: [back] })
      }
    }
  }
  return { deck, taughtIn: deck.taughtIn.map(findChapter), cards: [...cards.values()] }
}
