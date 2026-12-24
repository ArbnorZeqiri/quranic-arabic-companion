/**
 * The drills. The questions and their answers come from the tables of the books: see
 * `src/lib/practice.ts`. This file imports nothing that only works in the browser, because
 * `vite.config.ts` reads it too, like `pages.ts`.
 */
import type { ChapterPlace } from './reference.ts'

export interface Drill {
  /** The last part of the page's address. */
  id: 'kind' | 'describe' | 'root' | 'pattern' | 'verb-row'
  title: string
  description: string
  /** What stands before and after the word in the question. */
  ask: [before: string, after: string]
  /** The chapters that teach it. */
  taughtIn: ChapterPlace[]
}

export const drills: Drill[] = [
  {
    id: 'kind',
    title: 'Ism, fiʿl or ḥarf?',
    description: 'Tell the three kinds of words apart.',
    ask: ['What kind of word is ', '?'],
    taughtIn: [{ book: 1, chapter: '1' }],
  },
  {
    id: 'describe',
    title: 'Describe an ism',
    description: 'Name its status, number, gender and type.',
    ask: ['Describe ', ''],
    taughtIn: ['2', '3', '4', '5', '7'].map((chapter) => ({ book: 1, chapter })),
  },
  {
    id: 'root',
    title: 'Find the root',
    description: 'Pick out the letters that carry the meaning.',
    ask: ['What is the root of ', '?'],
    taughtIn: [
      { book: 2, chapter: '1' },
      { book: 6, chapter: '1' },
      { book: 6, chapter: '9' },
    ],
  },
  {
    id: 'pattern',
    title: 'Weigh a noun',
    description: 'Find the pattern that a noun is built on.',
    ask: ['On which pattern is ', '?'],
    taughtIn: [
      { book: 2, chapter: '1' },
      { book: 2, chapter: '6' },
    ],
  },
  {
    id: 'verb-row',
    title: 'Fill a verb’s row',
    description: 'Put the forms of a verb in their places: present, verbal noun, doer and the rest.',
    ask: ['Put the forms of ', ' in their places'],
    // The questions of this drill are the tables of these chapters.
    taughtIn: [
      { book: 2, chapter: '4' },
      { book: 2, chapter: '5' },
      { book: 2, chapter: '7' },
      { book: 6, chapter: '4' },
    ],
  },
]
