/**
 * Verbs for which a book mentions a second root in its text. The tables only have the first one.
 * The drill "Find the root" accepts both and says where the book explains it.
 * `apps/web/test/practice.test.ts` checks that the chapter names the second root.
 */
export interface SecondRoot {
  root: string
  family: string
  second: string
  book: number
  chapter: string
}

export const secondRoots: SecondRoot[] = [
  // اِتَّخَذَ, from أَخَذَ or from تَخِذَ
  { root: 'أ خ ذ', family: 'VIII', second: 'ت خ ذ', book: 6, chapter: '2' },
]
