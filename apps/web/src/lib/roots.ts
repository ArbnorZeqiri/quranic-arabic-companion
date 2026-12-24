/** Roots and patterns: which letters to offer, and whether a word can be on a pattern. */

const FATHA = '\u064E'
const DAMMA = '\u064F'
const KASRA = '\u0650'
const SHADDA = '\u0651'
const SUKUN = '\u0652'

const ALPHABET = 'أابتثجحخدذرزسشصضطظعغفقكلمنهوي'

/** One sign for each sound: every hamza becomes أ, آ becomes أَا, and a small alif a written one. */
function plainSounds(text: string): string {
  return text
    .normalize('NFC')
    .replace(/آ/g, `أ${FATHA}ا`)
    .replace(/[إؤئء]/g, 'أ')
    .replace(new RegExp(`${FATHA}?\u0670`, 'g'), `${FATHA}ا`)
    .replace(/ى/g, 'ي')
    .replace(/[ٱ]/g, 'ا')
    // Unicode sorts a shaddah after the vowel, but people type it before.
    .replace(new RegExp(`([\u064B-\u0650])${SHADDA}`, 'g'), `${SHADDA}$1`)
}

/** The letters of each reading of a root: "س ن و / س ن ه" gives two. Other texts give none. */
export function rootReadings(root: string): string[][] {
  const readings = root.split(' / ').map((reading) => reading.split(' '))
  const isRoot = (letters: string[]) =>
    (letters.length === 3 || letters.length === 4) && letters.every((letter) => letter.length === 1 && ALPHABET.includes(letter))
  return readings.every(isRoot) ? readings : []
}

/**
 * The letters to choose a root from, in the order of the alphabet: the right ones, the other
 * letters of the word, and و، ي and أ, because a root often hides one of those three.
 */
export function letterTiles(word: string, readings: string[][]): string[] {
  const offered = new Set([...readings.flat(), ...plainSounds(word), 'و', 'ي', 'أ'])
  return [...ALPHABET].filter((letter) => offered.has(letter))
}

/** Puts a root into a pattern: ك ت ب in فَاعِلٌ gives كَاتِبٌ. Returns it without the ending. */
function fill(pattern: string, root: string[]): string {
  const [first = '', middle = '', last = ''] = root
  const places: Record<string, string> = { ف: first, ع: middle, ل: last }
  return (
    plainSounds(pattern)
      .replace(/[فعل]/g, (letter) => places[letter]!)
      .replace(/[\u064B-\u0650\u0652]+$/, '')
      // Two hamzahs in a row, a long ū or ī, and two equal letters are written like this:
      .replace(new RegExp(`أ${FATHA}أ${SUKUN}`, 'g'), `أ${FATHA}ا`)
      .replace(new RegExp(`(${DAMMA}و|${KASRA}ي)${SUKUN}`, 'g'), '$1')
      .replace(new RegExp(`(\\p{Lo})${SUKUN}?\\1`, 'gu'), `$1${SHADDA}`)
  )
}

/**
 * How much of a word a pattern explains, as a number of signs, or 0 if the word isn't on it.
 * Endings don't count, so الْكَافِرِينَ is on فَاعِلٌ. A word whose weak letters changed, such as
 * نَارٌ on فَعَلٌ, gives 0 too: its pattern can't be seen in the word itself.
 */
export function weigh(word: string, pattern: string, root: string[]): number {
  const stem = fill(pattern, root)
  const whole = plainSounds(word)
  // With the article, a sun letter has a shaddah that isn't part of the word: الشَّمْسُ
  const bare = whole.replace(new RegExp(`^ال(?:${SUKUN}|(\\p{Lo})${SHADDA})`, 'u'), '$1')
  return [whole, bare].some((text) => text.startsWith(stem)) ? stem.length : 0
}

/** How many signs differ between two patterns (the Levenshtein distance). */
export function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)))
    }
    row = next
  }
  return row[b.length]!
}
