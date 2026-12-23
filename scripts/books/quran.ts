// Finds a quote from the books in the verified Quran text and returns its word indices.
// The books write a quote without vowels, only to locate it. Those letters are never shown.
import type { QuranRef } from '../../apps/web/src/content/schema.ts'
import { lettersOf, standardSpellings, UNUSUAL } from '../../apps/web/src/content/spelling.ts'

/** The āyāt of each stored sūrah, by sūrah number. Āyah 1 is at index 0. */
export type QuranText = Map<number, string[]>

// Building a pattern is slow, and the same words are compared many times.
const patterns = new Map<string, RegExp>()

function bookSpelling(mushafWord: string): RegExp {
  const known = patterns.get(mushafWord)
  if (known) return known
  const sounds = standardSpellings(mushafWord).map((spellings) => `(?:${spellings.join('|')})`)
  const result = new RegExp(`^${sounds.join('')}$`)
  patterns.set(mushafWord, result)
  return result
}

export function isSameWord(bookWord: string, mushafWord: string): boolean {
  const unusual = UNUSUAL.get(bookWord)
  if (unusual) return lettersOf(mushafWord) === unusual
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
