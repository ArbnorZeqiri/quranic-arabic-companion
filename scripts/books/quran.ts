// Finds a quote from the books in the verified Quran text and returns its word indices.
// The books write a quote without vowels, only to locate it. Those letters are never shown.
import type { QuranRef } from '../../apps/web/src/content/schema.ts'

/** The āyāt of each stored sūrah, by sūrah number. Āyah 1 is at index 0. */
export type QuranText = Map<number, string[]>

const MARKS = /[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u00A0]/g
// Hamza in all its forms, alif, alif waṣlah and alif maqṣūrah.
const HAMZA_AND_ALIF = /[\u0621-\u0627\u0649\u0671]/g

/**
 * Reduces Arabic to the letters that the Uthmani and the standard spelling share.
 * The two differ in alifs and in what carries a hamza (الكتاب is written with a small
 * alif in the muṣḥaf), so both are left out. Three more habits of the muṣḥaf come first.
 */
export function letters(text: string): string {
  return text
    .replace(/\u0648\u0670/g, '') // wāw with a small alif stands for a long ā, as in الحياة
    .replace(/\u0648\u064F\u06E5/g, '\u0648\u0648') // a small wāw stands for a second wāw
    .replace(/\u06E7/g, '\u064A') // a small yāʾ stands for a full one, as in إبراهيم
    .replace(MARKS, '')
    .replace(HAMZA_AND_ALIF, '')
    .replace(/\s+/g, '')
}

/** Every run of whole words whose letters are exactly `wanted`. */
function wholeWords(words: string[], wanted: string): [number, number][] {
  const found: [number, number][] = []
  for (let first = 0; first < words.length; first++) {
    let joined = ''
    for (let last = first; last < words.length && joined.length < wanted.length; last++) {
      joined += words[last]
      if (joined === wanted) found.push([first, last])
    }
  }
  return found
}

/**
 * Returns undefined when the sūrah is not stored. Throws when the quote can't be placed
 * with certainty: not found, or found more than once.
 */
export function findQuote(quran: QuranText, surah: number, ayah: number, quote?: string): QuranRef | undefined {
  const verses = quran.get(surah)
  if (!verses) return undefined
  const verse = verses[ayah - 1]
  if (!verse) throw new Error(`there is no āyah ${surah}:${ayah}`)
  if (quote === undefined) return { surah, ayah }

  const wanted = letters(quote)
  if (!wanted) throw new Error(`the quote from ${surah}:${ayah} has no letters`)
  const words = verse.split(' ').map(letters)
  let found = wholeWords(words, wanted)
  // A quote may leave out the "and" or "so" attached to its first word. The reference
  // still covers whole words, so the app shows that letter too.
  if (!found.length) found = ['\u0648', '\u0641'].flatMap((and) => wholeWords(words, and + wanted))
  const [match] = found
  if (!match) throw new Error(`"${quote}" is not a run of whole words in ${surah}:${ayah}`)
  if (found.length > 1) throw new Error(`"${quote}" occurs ${found.length} times in ${surah}:${ayah}`)
  return { surah, ayah, words: match }
}
