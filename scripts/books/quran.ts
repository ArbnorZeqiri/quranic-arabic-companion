// Finds a quote from the books in the verified Quran text and returns its word indices.
// The books write a quote without vowels, only to locate it. Those letters are never shown.
import type { QuranRef } from '../../apps/web/src/content/schema.ts'

/** The āyāt of each stored sūrah, by sūrah number. Āyah 1 is at index 0. */
export type QuranText = Map<number, string[]>

const LETTER = '\\u0621-\\u063A\\u0641-\\u064A\\u0671'
/** Matches these letters of the muṣḥaf, whatever vowels and small signs stand between them. */
const letters = (word: string) => [...word].join(`[^${LETTER}]*`) + `[^${LETTER}]*`

/** Words in which standard spelling leaves out a small alif: before and after it. */
const WITHOUT_ALIF: [before: string, after: string][] = [
  [`(?:^|^${letters('و')})${letters('ي')}`, ''], // the calling يا, joined to the next word
  [letters('ه'), '[ذؤ]'], // هذا، هؤلاء
  [letters('ذ'), letters('لك')], // ذلك
  [letters('ل'), letters('كن')], // لكن
  [letters('إل'), 'ه'], // إله
  [letters('أول'), 'ئ'], // أولئك
  [letters('حم'), 'ن'], // الرحمن
]
const optionalAlif = WITHOUT_ALIF.map(([before, after]) => `(?<=${before})\\u0670(?=[^${LETTER}]*${after})`).join('|')

/**
 * How the muṣḥaf writes a sound, and what the books may write for it. The first rule
 * that fits applies. Every other letter must be the same, and other signs are ignored.
 */
const SPELLINGS: [mushaf: RegExp, book: string][] = [
  [/\u0648\u0670/y, '[او]'], // wāw with a small alif: the long ā of الحياة
  [new RegExp(`\\u0649\\u0670(?=[^${LETTER}]*[${LETTER}])`, 'y'), '[ىا]'], // the same with yāʾ, inside a word
  [/\u0649\u0670/y, 'ى'], // at the end of a word, as in على
  [/\u0648\u064F\u06E5/y, 'وو'], // a small wāw stands for the second of two
  [/(?<=\u0648\u06E1)\u0627\u0652/y, 'ا'], // the silent alif after -aw, as in دعوا
  [/\u0627\u0652/y, 'ا?'], // any other silent alif at the end: ندعو has none in standard spelling
  [/\u0623\u0653/y, 'ءا'], // آ, which the books' letters are split into as well
  [new RegExp(optionalAlif, 'y'), 'ا?'],
  [/\u0670/y, 'ا'], // any other small alif, as in كتاب
  [/\u06E7/y, 'ي'], // a small yāʾ, as in إبراهيم
  [/[\u0621\u0654]/y, '[ءؤئأ]'], // a hamza without a seat has one in standard spelling
  [/\u0671/y, 'ا'], // alif waṣlah
  [new RegExp(`[${LETTER}]`, 'y'), '$&'],
]

/** Words that follow no rule above, with the letters that the muṣḥaf has for them. */
const UNUSUAL = new Map([
  ['لاتخذت', 'لتخذت'],
  ['ورأى', 'ورءا'],
  ['تفتأ', 'تفتؤا'],
])

// Building a pattern is slow, and the same words are compared many times.
const patterns = new Map<string, RegExp>()

function bookSpelling(mushafWord: string): RegExp {
  const known = patterns.get(mushafWord)
  if (known) return known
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
  const result = new RegExp(`^${pattern}$`)
  patterns.set(mushafWord, result)
  return result
}

export function isSameWord(bookWord: string, mushafWord: string): boolean {
  const unusual = UNUSUAL.get(bookWord)
  if (unusual) return mushafWord.replace(new RegExp(`[^${LETTER}]`, 'g'), '') === unusual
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
