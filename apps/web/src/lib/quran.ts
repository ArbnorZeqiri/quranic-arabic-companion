import alKahf from '@content/quran/18-al-kahf.json'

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

const surah = alKahf as SurahFile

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

export function getVerse(ayah: number): Verse {
  const verse = surah.verses.find((v) => v.id === ayah)
  if (!verse) throw new Error(`Al-Kahf has no āyah ${ayah}`)
  return verse
}

/** Words of an āyah as they appear in the muṣḥaf, split on spaces. */
export function getWords(ayah: number): string[] {
  return getVerse(ayah).text.split(' ')
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'
export function toArabicDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d)
}
