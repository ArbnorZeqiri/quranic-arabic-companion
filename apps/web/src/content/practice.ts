/**
 * The drills. The questions and their answers come from the tables of the books: see
 * `src/lib/practice.ts`. This file imports nothing that only works in the browser, because
 * `vite.config.ts` reads it too, like `pages.ts`.
 */
import type { Messages } from '../messages/en.ts'
import type { ChapterPlace } from './reference.ts'

export interface Drill {
  /** The last part of the page's address. The messages have the title and the question for it. */
  id: keyof Messages['drills']
  /** The chapters that teach it. */
  taughtIn: ChapterPlace[]
}

export const drills: Drill[] = [
  {
    id: 'kind',
    taughtIn: [{ book: 1, chapter: '1' }],
  },
  {
    id: 'describe',
    taughtIn: ['2', '3', '4', '5', '7'].map((chapter) => ({ book: 1, chapter })),
  },
  {
    id: 'root',
    taughtIn: [
      { book: 2, chapter: '1' },
      { book: 6, chapter: '1' },
      { book: 6, chapter: '9' },
    ],
  },
  {
    id: 'pattern',
    taughtIn: [
      { book: 2, chapter: '1' },
      { book: 2, chapter: '6' },
    ],
  },
  {
    id: 'verb-row',
    // The questions of this drill are the tables of these chapters.
    taughtIn: [
      { book: 2, chapter: '4' },
      { book: 2, chapter: '5' },
      { book: 2, chapter: '7' },
      { book: 6, chapter: '4' },
    ],
  },
]
