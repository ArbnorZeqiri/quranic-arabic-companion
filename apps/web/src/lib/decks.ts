import { decks, type Deck } from '@/content/decks'
import { tableText } from '@/content/pages'
import type { Inline } from '@/content/schema'
import { loadChapter } from '@/lib/books'
import { messages } from '@/lib/language'
import { findChapter, type BookChapter } from '@/lib/reference'

/** One side of a row: the name of each column, and what the row says there. */
export type Facts = { name: Inline[]; value: Inline[] }[]

export interface Flashcard {
  /** The deck, the heading if the table has one, and the front in English. More rows in the book don't change it. */
  id: string
  ask: string
  front: Inline[]
  back: Facts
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

  const cards: Flashcard[] = []
  for (const table of deck.tables) {
    const { front, ask, effect } = table
    const chapter = await loadChapter(table.book, table.chapter)
    const section = chapter?.sections.find((section) => section.id === table.section)
    let heading: string | undefined
    for (const block of section?.blocks ?? []) {
      if (block.type === 'heading') heading = block.id
      if (block.type !== 'table' || (table.heading && table.heading !== heading)) continue
      const english = tableText(block)
      const column = english.header.indexOf(front)
      if (column < 0) continue
      for (const [i, row] of block.rows.entries()) {
        const back = block.header
          .map((name, i) => ({ name, value: row[i]! }))
          .filter(({ value }, i) => i !== column && value.length > 0)
        if (effect) back.push({ name: [messages.cards.effect], value: [messages.effects[effect]] })
        const id = [deck.id, table.heading, english.rows[i]![column]].filter(Boolean).join('/')
        cards.push({ id, ask: messages.asks[ask], front: row[column]!, back })
      }
    }
  }
  return { deck, taughtIn: deck.taughtIn.map(findChapter), cards }
}
