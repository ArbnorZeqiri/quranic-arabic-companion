/**
 * Word-by-word analysis of Sūrat al-Kahf, āyah 1, taken from Book 1,
 * chapter "Sūrat al-Kahf, Āyāt 1–10" (content/books/b1/13-kahf.md). The roots and
 * the verb family come from Book 2.
 *
 * `token` is the index of the word in the muṣḥaf text split on spaces.
 * The Arabic of each word is NOT stored here: it is read from the verified
 * Quran file. `parts[].label` is the standard-spelling form used in the books.
 * scripts/verify-quran.mjs checks that every token index exists.
 */

export type WordKind = 'ism' | 'fi‘l' | 'ḥarf'

export interface WordPart {
  label: string
  kind: WordKind
  pronoun?: boolean
  gloss: string
  status?: string
  number?: string
  gender?: string
  type?: string
  root?: string
  role: string
}

export interface AnalysedWord {
  token: number
  parts: WordPart[]
}

export const kahf1Meaning =
  'All praise belongs to Allah, who sent down the Book upon His servant and did not place in it any crookedness.'

export const kahf1: AnalysedWord[] = [
  {
    token: 0,
    parts: [
      {
        label: 'الْحَمْدُ', kind: 'ism', gloss: 'the praise',
        status: 'raf‘', number: 'singular', gender: 'masculine', type: 'flexible',
        role: 'The subject (mubtada’) of the sentence. Definite because of الْ.',
      },
    ],
  },
  {
    token: 1,
    parts: [
      { label: 'لِـ', kind: 'ḥarf', gloss: 'for, belongs to', role: 'A particle of jarr: the noun after it is majrūr.' },
      {
        label: 'اللّٰهِ', kind: 'ism', gloss: 'Allah',
        status: 'jarr', number: 'singular', gender: 'masculine (in grammar only)', type: 'flexible',
        role: 'Majrūr after لِـ. With it, لِلّٰهِ is the information (khabar) about الْحَمْدُ.',
      },
    ],
  },
  {
    token: 2,
    parts: [
      {
        label: 'الَّذِي', kind: 'ism', gloss: 'who',
        status: 'jarr (in place)', number: 'singular', gender: 'masculine', type: 'non-flexible',
        role: 'A relative word describing اللّٰهِ. Its ending never changes, so its status is only “in place”.',
      },
    ],
  },
  {
    token: 3,
    parts: [
      {
        label: 'أَنْزَلَ', kind: 'fi‘l', gloss: 'He sent down', root: 'ن ز ل',
        role: 'A past verb of Family IV (أَفْعَلَ: to cause). Its doer is the hidden pronoun هُوَ.',
      },
    ],
  },
  {
    token: 4,
    parts: [{ label: 'عَلَى', kind: 'ḥarf', gloss: 'upon', role: 'A particle of jarr.' }],
  },
  {
    token: 5,
    parts: [
      {
        label: 'عَبْدِ', kind: 'ism', gloss: 'servant', root: 'ع ب د',
        status: 'jarr', number: 'singular', gender: 'masculine', type: 'flexible',
        role: 'Majrūr after عَلَى. It has no tanwīn and no الْ (it is “light”), because it is owned by the next word.',
      },
      {
        label: 'ـهِ', kind: 'ism', pronoun: true, gloss: 'His',
        status: 'jarr (in place)', number: 'singular', gender: 'masculine', type: 'non-flexible',
        role: 'The owner (muḍāf ilayhi): “the servant of Him”. Its ḍammah becomes kasrah after the kasrah before it.',
      },
    ],
  },
  {
    token: 6,
    parts: [
      {
        label: 'الْكِتَابَ', kind: 'ism', gloss: 'the Book', root: 'ك ت ب',
        status: 'naṣb', number: 'singular', gender: 'masculine', type: 'flexible',
        role: 'The object of أَنْزَلَ. It comes after عَلَى عَبْدِهِ, which is brought forward to honour the Prophet ﷺ.',
      },
    ],
  },
  {
    token: 7,
    parts: [
      { label: 'وَ', kind: 'ḥarf', gloss: 'and', role: 'Joins the next sentence to the one before.' },
      { label: 'لَمْ', kind: 'ḥarf', gloss: 'did not', role: 'Negates the past and puts the present verb after it in jazm.' },
    ],
  },
  {
    token: 8,
    parts: [
      {
        label: 'يَجْعَلْ', kind: 'fi‘l', gloss: 'make, place', root: 'ج ع ل',
        status: 'jazm',
        role: 'A present verb in jazm (sukūn on the last letter) because of لَمْ. Its doer is the hidden هُوَ.',
      },
    ],
  },
  {
    token: 9,
    parts: [
      { label: 'لَـ', kind: 'ḥarf', gloss: 'for, in', role: 'A particle of jarr; it takes fatḥah before a pronoun.' },
      {
        label: 'ـهُ', kind: 'ism', pronoun: true, gloss: 'it',
        status: 'jarr (in place)', number: 'singular', gender: 'masculine', type: 'non-flexible',
        role: 'Refers to the Book.',
      },
    ],
  },
  {
    token: 10,
    parts: [
      {
        label: 'عِوَجًا', kind: 'ism', gloss: 'crookedness',
        status: 'naṣb', number: 'singular', gender: 'masculine', type: 'flexible',
        role: 'The object of يَجْعَلْ. Indefinite after a negation: not any crookedness at all.',
      },
    ],
  },
]
