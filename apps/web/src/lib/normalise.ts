import { lettersOf, standardSpellings, UNUSUAL } from '../content/spelling.ts'

/** Letters that count as the same. The last three are from Persian and Urdu keyboards. */
const SAME_LETTER: Record<string, string> = { ٱ: 'ا', ى: 'ي', ة: 'ه', ی: 'ي', ک: 'ك', ہ: 'ه' }

/**
 * Reduces a word to the letters that the search compares: "Muḍāf" becomes "mudaf", and
 * "أَهْلٌ" becomes "اهل". NFD divides a letter from its marks (ḍ is then d and a dot, and أ is
 * ا and a hamza). `\p{M}` is any mark, and `\p{Lm}` covers tatweel, ʾ, ʿ and the small Quranic letters.
 */
export function normalise(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\p{M}\p{Lm}\s'’‘ء]/gu, '')
    .replace(/[ٱىةیکہ]/g, (letter) => SAME_LETTER[letter] ?? letter)
    .toLowerCase()
}

/**
 * The same for a word of the muṣḥaf, in every spelling that someone may type. The muṣḥaf writes
 * many a long ā as a small alif above the line. Standard spelling writes most of them as a
 * letter, but not all, and people differ about some words, so each one may be there or not.
 */
export function mushafForms(word: string): string[] {
  const [start = '', ...rest] = word.split('\u0670')
  let versions = [start]
  for (const part of rest) versions = versions.flatMap((v) => [`${v}\u0670${part}`, v + part])

  const forms = new Set<string>()
  for (const version of versions) {
    let spellings = ['']
    for (const sound of standardSpellings(version)) {
      spellings = spellings.flatMap((spelling) => sound.map((letters) => spelling + letters))
    }
    for (const spelling of spellings) forms.add(normalise(spelling))
  }
  for (const [standard, letters] of UNUSUAL) {
    if (lettersOf(word) === letters) forms.add(normalise(standard))
  }
  return [...forms]
}

/**
 * The letters of a root without anything between them, or `undefined` if this can't be one.
 * It accepts ك ت ب, ك-ت-ب and كتب, but not several words. Every hamza counts as the same.
 */
export function rootLetters(text: string): string | undefined {
  const parts = text
    .normalize('NFC')
    .replace(/[\p{M}\u0640]/gu, '')
    .replace(/[أإآٱؤئء]/g, 'ا')
    .replace(/[ىی]/g, 'ي')
    .replace(/ک/g, 'ك')
    .split(/[\s\-–،,.]+/)
    .filter(Boolean)
  if (parts.length > 1 && parts.some((part) => part.length > 1)) return
  const letters = parts.join('')
  return /^[ابتثجحخدذرزسشصضطظعغفقكلمنهوي]{3,4}$/.test(letters) ? letters : undefined
}
