/**
 * How the spelling of the muṣḥaf differs from standard spelling. The converter uses this to
 * find the quotes of the books, and the search to find an āyah by the letters that people type.
 */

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
 * How the muṣḥaf writes a sound, and the ways to write it in standard spelling. The first rule
 * that fits applies. Without a second part the letter stays the same. Other signs are ignored.
 */
const SPELLINGS: [mushaf: RegExp, standard?: string[]][] = [
  [/\u0648\u0670/y, ['ا', 'و']], // wāw with a small alif: the long ā of الحياة
  [new RegExp(`\\u0649\\u0670(?=[^${LETTER}]*[${LETTER}])`, 'y'), ['ى', 'ا']], // the same with yāʾ, inside a word
  [/\u0649\u0670/y, ['ى']], // at the end of a word, as in على
  [/\u0648\u064F\u06E5/y, ['وو']], // a small wāw stands for the second of two
  [/(?<=\u0648\u06E1)\u0627\u0652/y, ['ا']], // the silent alif after -aw, as in دعوا
  [/\u0627\u0652/y, ['ا', '']], // any other silent alif at the end: ندعو has none in standard spelling
  [/\u0623\u0653/y, ['ءا']], // آ, which the books' letters are split into as well
  [new RegExp(optionalAlif, 'y'), ['ا', '']],
  [/\u0670/y, ['ا']], // any other small alif, as in كتاب
  [/\u06E7/y, ['ي']], // a small yāʾ, as in إبراهيم
  [/[\u0621\u0654]/y, ['ء', 'ؤ', 'ئ', 'أ']], // a hamza without a seat has one in standard spelling
  [/\u0671/y, ['ا']], // alif waṣlah
  [new RegExp(`[${LETTER}]`, 'y')],
]

/** Words that follow no rule above, with the letters that the muṣḥaf has for them. */
export const UNUSUAL = new Map([
  ['لاتخذت', 'لتخذت'],
  ['ورأى', 'ورءا'],
  ['تفتأ', 'تفتؤا'],
])

/** The word's letters as the muṣḥaf has them, without vowels and small signs. */
export function lettersOf(mushafWord: string): string {
  return mushafWord.replace(new RegExp(`[^${LETTER}]`, 'g'), '')
}

/** Reads a word of the muṣḥaf sound by sound, and gives the standard spellings of each. */
export function standardSpellings(mushafWord: string): string[][] {
  const sounds: string[][] = []
  for (let i = 0; i < mushafWord.length; ) {
    let length = 1
    for (const [mushaf, standard] of SPELLINGS) {
      mushaf.lastIndex = i // with the "y" flag, a match must start exactly here
      const [match] = mushaf.exec(mushafWord) ?? []
      if (!match) continue
      sounds.push(standard ?? [match])
      length = match.length
      break
    }
    i += length
  }
  return sounds
}
