import { shallowReactive } from 'vue'
import alKahf from '@content/quran/18-al-kahf.json'
import type { QuranRef } from '@/content/schema'

/**
 * The Quran text is loaded from /content/quran, a verbatim copy of the
 * King Fahd Complex Uthmani text (via QuranEnc / the quran-json package).
 * It is verified by scripts/verify-quran.mjs in CI. Never edit it by hand,
 * and never generate Quranic text with an AI model.
 */

export interface Verse {
  id: number
  text: string
}

interface SurahFile {
  id: number
  name: string
  transliteration: string
  total_verses: number
  verses: Verse[]
}

/**
 * Al-Kahf is part of the main bundle, because most pages need it. Every other sūrah is a
 * file of its own that the browser fetches only when a page quotes it: `import.meta.glob`
 * gives one function per file, and calling it starts the download.
 */
const files = import.meta.glob<SurahFile>(['@content/quran/*.json', '!@content/quran/18-*.json'], {
  import: 'default',
})
const loaders = new Map(
  Object.entries(files).map(([path, load]) => [Number(/(\d+)-[^/]*$/.exec(path)?.[1]), load]),
)
// Reactive, so a component that asks `isLoaded` renders again when the sūrah arrives.
const loaded = shallowReactive(new Map<number, SurahFile>([[18, alKahf as SurahFile]]))

export function isLoaded(surah: number): boolean {
  return loaded.has(surah)
}

/** Must finish before the functions below can read these sūrahs. */
export async function loadSurahs(numbers: Iterable<number>): Promise<void> {
  const missing = [...new Set(numbers)].filter((n) => !loaded.has(n))
  await Promise.all(
    missing.map(async (n) => {
      const load = loaders.get(n)
      if (!load) throw new Error(`Sūrah ${n} is not in content/quran/`)
      loaded.set(n, await load())
    }),
  )
}

function getSurah(number: number): SurahFile {
  const surah = loaded.get(number)
  if (!surah) throw new Error(`Sūrah ${number} is not loaded yet`)
  return surah
}

export function getSurahName(number: number): string {
  return getSurah(number).transliteration
}

export function getVerse(surah: number, ayah: number): Verse {
  const verse = getSurah(surah).verses.find((v) => v.id === ayah)
  if (!verse) throw new Error(`Sūrah ${surah} has no āyah ${ayah}`)
  return verse
}

/** Words of an āyah as they appear in the muṣḥaf, split on spaces. */
export function getWords(surah: number, ayah: number): string[] {
  return getVerse(surah, ayah).text.split(' ')
}

/** The words that a reference points to: a whole āyah, or a part of one. */
export function getQuote({ surah, ayah, words }: QuranRef): string[] {
  const all = getWords(surah, ayah)
  if (!words) return all
  const [first, last] = words
  if (first < 0 || last < first || last >= all.length) {
    throw new Error(`${surah}:${ayah} has no words ${first} to ${last}`)
  }
  return all.slice(first, last + 1)
}

/**
 * The source uses older codepoints for the three "open" tanween marks.
 * Amiri Quran draws the Unicode 6.1 codepoints instead, so we map them for
 * display only. The stored text is never changed.
 */
const OPEN_TANWEEN: Record<string, string> = {
  '\u0657': '\u08F0', // open fathatan
  '\u065E': '\u08F1', // open dammatan
  '\u0656': '\u08F2', // open kasratan
}

export function forDisplay(text: string): string {
  return text.replace(/[\u0656\u0657\u065E]/g, (c) => OPEN_TANWEEN[c] ?? c)
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'
export function toArabicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d)
}
