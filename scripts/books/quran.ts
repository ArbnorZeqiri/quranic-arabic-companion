// Finds a quote from the books in the verified Quran text and returns its word indices.
// The books write a quote without vowels, only to locate it. Those letters are never shown.
import type { QuranRef } from '../../apps/web/src/content/schema.ts'

/** The āyāt of each stored sūrah, by sūrah number. Āyah 1 is at index 0. */
export type QuranText = Map<number, string[]>

/**
 * How the muṣḥaf writes a sound, and what the books may write for it. The first rule
 * that fits applies. Every other letter must be the same, and other signs are ignored.
 */
const SPELLINGS: [mushaf: RegExp, book: string][] = [
  [/\u0648\u0670/y, '[او]'], // wāw with a small alif: the long ā of الحياة
  [/\u0649\u0670(?=[^\u0621-\u064A]*[\u0621-\u064A])/y, '[ىا]'], // the same with yāʾ, inside a word
  [/\u0648\u064F\u06E5/y, 'وو'], // a small wāw stands for the second of two
  [/\u0627\u0652/y, 'ا?'], // a silent alif at the end
  [/\u0623\u0653/y, 'ءا'], // آ, which the books' letters are split into as well
  [/\u0670/y, 'ا?'], // a small alif: written in كتاب, left out in هذا
  [/\u06E7/y, 'ي'], // a small yāʾ, as in إبراهيم
  [/[\u0621\u0624\u0626\u0654]/y, '[ءؤئأ]'], // a hamza can sit on another letter
  [/\u0671/y, 'ا'], // alif waṣlah
  [/[\u0621-\u063A\u0641-\u064A]/y, '$&'],
]

/** Words whose letters follow no rule above. They are compared without alifs and hamzas. */
const UNUSUAL = new Set(['لاتخذت', 'ورأى'])

const withoutAlifs = (word: string) =>
  word.replace(/[\u0621-\u0627\u0649\u0671]/g, '').replace(/[^\u0621-\u063A\u0641-\u064A]/g, '')

function bookSpelling(mushafWord: string): RegExp {
  let pattern = ''
  for (let i = 0; i < mushafWord.length; ) {
    let length = 1
    for (const [mushaf, book] of SPELLINGS) {
      mushaf.lastIndex = i // with the "y" flag, a match must start exactly here
      const [match] = mushaf.exec(mushafWord) ?? []
      if (!match) continue
      pattern += book.replace('$&', match)
      length = match.length
      break
    }
    i += length
  }
  return new RegExp(`^${pattern}$`)
}

function isSameWord(bookWord: string, mushafWord: string): boolean {
  if (UNUSUAL.has(bookWord)) return withoutAlifs(bookWord) === withoutAlifs(mushafWord)
  return bookSpelling(mushafWord).test(bookWord.replace(/\u0622/g, '\u0621\u0627'))
}

/** Throws when the quote can't be placed with certainty: not found, or found more than once. */
export function findQuote(quran: QuranText, surah: number, ayah: number, quote?: string): QuranRef {
  const verses = quran.get(surah)
  if (!verses) throw new Error(`sūrah ${surah} is not in content/quran/`)
  const verse = verses[ayah - 1]
  if (!verse) throw new Error(`there is no āyah ${surah}:${ayah}`)
  if (quote === undefined) return { surah, ayah }

  const words = verse.split(' ')
  const quoted = quote.trim().split(/\s+/)
  const starts = words.flatMap((_, first) =>
    quoted.every((word, i) => isSameWord(word, words[first + i] ?? '')) ? [first] : [],
  )
  const [first] = starts
  if (first === undefined) throw new Error(`"${quote}" is not in ${surah}:${ayah}`)
  if (starts.length > 1) throw new Error(`"${quote}" occurs ${starts.length} times in ${surah}:${ayah}`)
  return { surah, ayah, words: [first, first + quoted.length - 1] }
}
