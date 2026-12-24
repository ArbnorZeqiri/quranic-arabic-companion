/**
 * The flashcards. A card is a row of a table in the books: one column is the front, and the
 * others are the back. This file only says which tables, like `reference.ts`.
 */
import type { ChapterPlace } from './reference.ts'

export interface DeckTable extends ChapterPlace {
  section: string
  /** The heading right before the table, where a section has more than one table. */
  heading?: string
  /** The name of the column that is the front. */
  front: string
  ask: string
  /** What all the particles of the table do, as Book 1 says it in table F of its appendix. */
  effect?: string
}

export interface Deck {
  /** The last part of the page's address. */
  id: string
  title: string
  description: string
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
    title: 'Grammar terms',
    description: 'The Arabic names that all six books use.',
    tables: [
      { book: 1, chapter: 'introduction', section: 'key-terms-you-will-meet', front: 'Arabic term', ask: 'What does this term mean?' },
    ],
    taughtIn: [{ book: 1, chapter: 'introduction' }],
  },
  {
    id: 'pronouns',
    title: 'Pronouns and pointing words',
    description: 'From English to Arabic: he, she, this, those.',
    tables: [
      { book: 1, chapter: 'appendix', section: 'd-pronouns', front: '', ask: 'What are the pronouns for this person?' },
      { book: 1, chapter: 'appendix', section: 'e-pointing-words', front: '', ask: 'What are the words for “this” and “that” here?' },
    ],
    taughtIn: [
      { book: 1, chapter: '7' },
      { book: 1, chapter: '8' },
    ],
  },
  {
    id: 'particles',
    title: 'Particles',
    description: 'What each one means, and how it changes the next word, if it does.',
    tables: [
      particles({
        section: 'particles-that-cause-jarr',
        ask: 'What does this particle mean, and what does it do to the ism after it?',
        effect: 'Jarr on the next ism',
      }),
      particles({
        section: 'particles-that-cause-nasb-on-isms-and-its-sisters',
        ask: 'What does this particle mean, and what does it do to the ism after it?',
        effect: 'Naṣb on the next ism',
      }),
      particles({
        section: 'particles-that-affect-verbs',
        ask: 'What does this particle mean before a present verb, and what does it do to the verb?',
      }),
      particles({
        section: 'particles-that-change-meaning-only',
        heading: 'joining-particles',
        ask: 'What does this particle mean when it joins two words or sentences?',
        effect: 'Copy the status (joining)',
      }),
      particles({
        section: 'particles-that-change-meaning-only',
        heading: 'other-common-particles',
        ask: 'What is this particle used for?',
      }),
    ],
    taughtIn: [{ book: 1, chapter: '9' }],
  },
  {
    id: 'verb-families',
    title: 'The ten verb families',
    description: 'Know a family by its past form, with its meaning.',
    tables: [
      {
        book: 2,
        chapter: '5',
        section: 'the-ten-families-at-a-glance',
        front: 'Past',
        ask: 'Which verb family is this, and what does it add to the meaning?',
      },
    ],
    taughtIn: ['3', '4', '5'].map((chapter) => ({ book: 2, chapter })),
  },
  {
    id: 'noun-patterns',
    title: 'Noun patterns',
    description: 'What a pattern tells you about a word.',
    tables: [
      { book: 2, chapter: 'appendix', section: 'd-noun-patterns-and-their-meanings', front: 'Pattern', ask: 'What does this pattern mean?' },
    ],
    taughtIn: [{ book: 2, chapter: '6' }],
  },
  {
    id: 'sentence-parts',
    title: 'Parts of a sentence',
    description: 'The Arabic name of each part, and its status.',
    tables: [
      {
        book: 3,
        chapter: 'appendix',
        section: 'a-the-parts-of-a-sentence-and-their-status',
        front: 'Arabic',
        ask: 'Which part of a sentence is this, and what is its status?',
      },
    ],
    taughtIn: ['1', '2', '3', '5'].map((chapter) => ({ book: 3, chapter })),
  },
  {
    id: 'negation',
    title: 'Negation',
    description: 'The words for “not”: what follows them, and what they change.',
    tables: [
      { book: 3, chapter: 'appendix', section: 'c-negation-at-a-glance', front: 'Particle', ask: 'What follows this word for “not”, and what does it do?' },
    ],
    taughtIn: [{ book: 3, chapter: '6' }],
  },
]
