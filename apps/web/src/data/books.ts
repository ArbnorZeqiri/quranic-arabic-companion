import type { Messages } from '../messages/en.ts'

export interface Book {
  /** The messages have the title and the summary for it. */
  number: keyof Messages['shelf']['books']
  arabic: string
  pages: number
  colour: string
  file: string
}

export const books: Book[] = [
  {
    number: 1,
    arabic: 'الْأُسُسُ',
    pages: 91,
    colour: '#0f4c5c',
    file: 'Book-1-Foundations.pdf',
  },
  {
    number: 2,
    arabic: 'عِلْمُ الصَّرْفِ',
    pages: 61,
    colour: '#1f5e3b',
    file: 'Book-2-Morphology.pdf',
  },
  {
    number: 3,
    arabic: 'الْجُمْلَةُ',
    pages: 46,
    colour: '#2d3a7a',
    file: 'Book-3-Sentences.pdf',
  },
  {
    number: 4,
    arabic: 'التَّوَسُّعُ',
    pages: 52,
    colour: '#7a2d3a',
    file: 'Book-4-Extension.pdf',
  },
  {
    number: 5,
    arabic: 'النَّحْوُ الْمُتَقَدِّمُ',
    pages: 39,
    colour: '#6b4a1f',
    file: 'Book-5-Advanced-Grammar.pdf',
  },
  {
    number: 6,
    arabic: 'الصَّرْفُ الْمُتَقَدِّمُ',
    pages: 51,
    colour: '#4a2d6b',
    file: 'Book-6-Irregular-Morphology.pdf',
  },
]
