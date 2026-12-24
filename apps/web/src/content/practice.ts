/**
 * The drills. The questions and their answers come from the tables of the books: see
 * `src/lib/practice.ts`. This file imports nothing that only works in the browser, because
 * `vite.config.ts` reads it too, like `pages.ts`.
 */
import type { ChapterPlace } from './reference.ts'

export interface Drill {
  /** The last part of the page's address. */
  id: 'kind' | 'describe'
  title: string
  description: string
  /** What comes before the word in the question: "Describe كِتَابٌ". */
  ask: string
  /** The chapters that teach it. */
  taughtIn: ChapterPlace[]
}

export const drills: Drill[] = [
  {
    id: 'kind',
    title: 'Ism, fiʿl or ḥarf?',
    description: 'Tell the three kinds of words apart.',
    ask: 'What kind of word is',
    taughtIn: [{ book: 1, chapter: '1' }],
  },
  {
    id: 'describe',
    title: 'Describe an ism',
    description: 'Name its status, number, gender and type.',
    ask: 'Describe',
    taughtIn: ['2', '3', '4', '5', '7'].map((chapter) => ({ book: 1, chapter })),
  },
]
