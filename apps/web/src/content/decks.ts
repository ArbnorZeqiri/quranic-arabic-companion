/**
 * The flashcards. A card is a row of a table in the books: one column is the front, and the
 * others are the back. This file only says which tables, like `reference.ts`.
 */
import type { Messages } from '../messages/en.ts'
import type { ChapterPlace } from './reference.ts'

export interface DeckTable extends ChapterPlace {
  section: string
  /** The heading right before the table, where a section has more than one table. */
  heading?: string
  /** The name of the column that is the front, in the English book. */
  front: string
  /** The question on the card. The messages have its text, and also that of the effect. */
  ask: keyof Messages['asks']
  /** What all the particles of the table do. */
  effect?: keyof Messages['effects']
}

export interface Deck {
  /** The last part of the page's address. The messages have the title for it. */
  id: keyof Messages['decks']
  tables: DeckTable[]
  /** The chapters that explain what is on the cards. */
  taughtIn: ChapterPlace[]
}

/** The same word can stand in two of these tables, so each one asks its own question. */
function particles(table: Pick<DeckTable, 'section' | 'heading' | 'ask' | 'effect'>): DeckTable {
  return { book: 1, chapter: '9', front: 'Particle', ...table }
}

export const decks: Deck[] = [
  {
    id: 'terms',
    tables: [
      { book: 1, chapter: 'introduction', section: 'key-terms-you-will-meet', front: 'Arabic term', ask: 'term' },
    ],
    taughtIn: [{ book: 1, chapter: 'introduction' }],
  },
  {
    id: 'pronouns',
    tables: [
      { book: 1, chapter: 'appendix', section: 'd-pronouns', front: '', ask: 'pronouns' },
      { book: 1, chapter: 'appendix', section: 'e-pointing-words', front: '', ask: 'pointing' },
    ],
    taughtIn: [
      { book: 1, chapter: '7' },
      { book: 1, chapter: '8' },
    ],
  },
  {
    id: 'particles',
    tables: [
      particles({
        section: 'particles-that-cause-jarr',
        ask: 'beforeIsm',
        effect: 'jarr',
      }),
      particles({
        section: 'particles-that-cause-nasb-on-isms-and-its-sisters',
        ask: 'beforeIsm',
        effect: 'nasb',
      }),
      particles({
        section: 'particles-that-affect-verbs',
        ask: 'beforeVerb',
      }),
      particles({
        section: 'particles-that-change-meaning-only',
        heading: 'joining-particles',
        ask: 'joining',
        effect: 'copy',
      }),
      particles({
        section: 'particles-that-change-meaning-only',
        heading: 'other-common-particles',
        ask: 'use',
      }),
    ],
    taughtIn: [{ book: 1, chapter: '9' }],
  },
  {
    id: 'verb-families',
    tables: [
      {
        book: 2,
        chapter: '5',
        section: 'the-ten-families-at-a-glance',
        front: 'Past',
        ask: 'family',
      },
    ],
    taughtIn: ['3', '4', '5'].map((chapter) => ({ book: 2, chapter })),
  },
  {
    id: 'noun-patterns',
    tables: [
      { book: 2, chapter: 'appendix', section: 'd-noun-patterns-and-their-meanings', front: 'Pattern', ask: 'pattern' },
    ],
    taughtIn: [{ book: 2, chapter: '6' }],
  },
  {
    id: 'sentence-parts',
    tables: [
      {
        book: 3,
        chapter: 'appendix',
        section: 'a-the-parts-of-a-sentence-and-their-status',
        front: 'Arabic',
        ask: 'part',
      },
    ],
    taughtIn: ['1', '2', '3', '5'].map((chapter) => ({ book: 3, chapter })),
  },
  {
    id: 'negation',
    tables: [
      { book: 3, chapter: 'appendix', section: 'c-negation-at-a-glance', front: 'Particle', ask: 'negation' },
    ],
    taughtIn: [{ book: 3, chapter: '6' }],
  },
]
