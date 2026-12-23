export interface Book {
  number: number
  title: string
  arabic: string
  summary: string
  kahf: string
  pages: number
  colour: string
  file: string
}

export const books: Book[] = [
  {
    number: 1,
    title: 'Foundations',
    arabic: 'الْأُسُسُ',
    summary: 'The three kinds of words, the four properties of every noun, pronouns and pointing words, the particles, a first look at the verb, word combinations and the first sentences.',
    kahf: 'Āyāt 1–10, every word described',
    pages: 81,
    colour: '#0f4c5c',
    file: 'Book-1-Foundations.pdf',
  },
  {
    number: 2,
    title: 'Morphology',
    arabic: 'عِلْمُ الصَّرْفِ',
    summary: 'Root letters and the scale فَعَلَ, full conjugation, the ten verb families and the nouns derived from them, the passive, and a method for taking any word apart.',
    kahf: 'Āyāt 11–20, root by root',
    pages: 55,
    colour: '#1f5e3b',
    file: 'Book-2-Morphology.pdf',
  },
  {
    number: 3,
    title: 'Sentences',
    arabic: 'الْجُمْلَةُ',
    summary: 'The nominal and the verbal sentence, the seven details in naṣb, sentences inside sentences, إِنَّ and its sisters, negation, questions and emphasis.',
    kahf: 'Āyāt 21–31, sentence by sentence',
    pages: 42,
    colour: '#2d3a7a',
    file: 'Book-3-Sentences.pdf',
  },
  {
    number: 4,
    title: 'Extension',
    arabic: 'التَّوَسُّعُ',
    summary: 'Hidden endings, numbers, comparison and praise, pronoun puzzles, the shades of tense, the many meanings of the particles, followers and the vocative.',
    kahf: 'Āyāt 32–59, the parables and the Last Day',
    pages: 48,
    colour: '#7a2d3a',
    file: 'Book-4-Extension.pdf',
  },
  {
    number: 5,
    title: 'Advanced grammar',
    arabic: 'النَّحْوُ الْمُتَقَدِّمُ',
    summary: 'كَانَ and its sisters, the verbs of thinking, relative pronouns, maṣdar clauses, conditional sentences and restriction.',
    kahf: 'Āyāt 60–82, Mūsā and al-Khiḍr',
    pages: 37,
    colour: '#6b4a1f',
    file: 'Book-5-Advanced-Grammar.pdf',
  },
  {
    number: 6,
    title: 'Irregular morphology',
    arabic: 'الصَّرْفُ الْمُتَقَدِّمُ',
    summary: 'Roots with weak, hamzated and doubled letters, the five sound-change rules, verbs with two irregularities, and how to recover a missing letter.',
    kahf: 'Āyāt 83–110 and an afterword',
    pages: 52,
    colour: '#4a2d6b',
    file: 'Book-6-Irregular-Morphology.pdf',
  },
]
