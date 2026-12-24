/**
 * The shape of the book content that the app reads.
 *
 * `scripts/convert-books.ts` turns `content/books/**.md` into JSON of these types.
 * A `{q:…}` quote is never copied into that JSON: it holds a `QuranRef`, and the app reads
 * the words from `content/quran/` through `src/lib/quran.ts`.
 */

/** The languages of the app. The books are written in English and translated from it. */
export type Language = 'en' | 'sq'

/** A place in the Quran. Without `words` it means the whole āyah. */
export interface QuranRef {
  surah: number
  ayah: number
  /** Index of the first and last word, counted from 0 in the āyah split on spaces. */
  words?: [first: number, last: number]
}

/**
 * A piece of running text. A plain string is Latin text; everything else is an object
 * with a `type`, so `typeof node === 'string'` is the first check when rendering.
 */
export type Inline =
  | string
  | { type: 'arabic'; text: string }
  | { type: 'strong' | 'em'; content: Inline[] }
  /** An Arabic phrase in several pieces, because some of it is bold. It reads from right to left. */
  | { type: 'phrase'; content: Inline[] }
  /** "Chapter 3" in the text of a book. `chapter` is the `id` of that chapter. */
  | { type: 'chapter-link'; book: number; /** Missing in a link to the whole book. */ chapter?: string; content: Inline[] }
  | { type: 'quran'; ref: QuranRef }

export type BoxKind = 'rule' | 'note' | 'tip' | 'warn' | 'quran' | 'summary'

/**
 * The text of a table in the English book. The drills and flashcards find their columns, answers
 * and ids by it, so they work with a translated table too. See `tableText` in `pages.ts`.
 */
export interface TableText {
  header: string[]
  rows: string[][]
}

export interface ExampleRow {
  arabic: Inline[]
  transliteration?: Inline[]
  /** The translation, or a comment on the example. */
  english: Inline[]
}

/** `type` tells the variants apart: TypeScript narrows on it, like a C# switch on a record type. */
export type Block =
  | { type: 'paragraph'; lead?: true; content: Inline[] }
  | { type: 'heading'; level: 3 | 4; id: string; content: Inline[] }
  /** `start` is the first number of an ordered list. A list can go on after other text. */
  | { type: 'list'; start?: number; items: Inline[][] }
  | { type: 'table'; header: Inline[][]; rows: Inline[][][]; /** Only in a translated book. */ source?: TableText }
  | { type: 'examples'; rows: ExampleRow[] }
  | { type: 'arabic-line'; arabic: Inline[]; english?: Inline[] }
  | { type: 'ayah'; ref: QuranRef; meaning: Inline[] }
  | { type: 'box'; kind: BoxKind; title: Inline[]; blocks: Block[]; /** The English title, in a translated book. */ source?: string }

export interface Section {
  /** Unique in its chapter. Used as the anchor in the page address. */
  id: string
  title: Inline[]
  blocks: Block[]
}

export interface ChapterSummary {
  /** The chapter number as printed in the book, or `introduction`, `appendix`, `afterword`. */
  id: string
  title: Inline[]
  sections: Pick<Section, 'id' | 'title'>[]
}

export interface Chapter {
  book: number
  id: string
  title: Inline[]
  /** What comes before the first section. */
  opening: Block[]
  sections: Section[]
}

/** A book and its table of contents, without the text of the chapters. */
export interface Book {
  number: number
  title: string
  shortTitle: string
  subtitle: string
  arabicTitle: string
  /** Accent colour as a CSS hex value. */
  accent: string
  /** File name in `public/books/`. */
  pdf: string
  topics: Inline[][]
  chapters: ChapterSummary[]
}

/**
 * Where the books explain an āyah of al-Kahf. It holds only places: the page takes the text
 * from the chapter.
 */
export interface KahfAyah {
  ayah: number
  book: number
  chapter: string
  /** Missing when the āyah stands before the first section of the chapter. */
  section?: string
  /** The āyāt that share this explanation, in order. Usually only this one. */
  ayat: number[]
  /** The blocks after the āyah that explain it, as the two arguments of `slice`. */
  blocks: [start: number, end: number]
  /**
   * For each row of the word table, the words of this āyah that it describes, by index. A row
   * about another of the `ayat` has none. Missing when the book has no word table here.
   */
  rows?: number[][]
}

/** A published translation of one sūrah, word for word as its publisher issued it. */
export interface Translation {
  /** Its name at QuranEnc.com, also the name of the file in `content/translations/`. */
  id: string
  publisher: string
  version: string
  /** Its page at QuranEnc.com. */
  url: string
  ayat: TranslatedAyah[]
}

export interface TranslatedAyah {
  ayah: number
  /** The text, divided where a footnote is marked. The source writes the mark as `[779]`. */
  text: (string | { note: number })[]
  /** The footnotes in the order of their marks. The numbers run through the whole Quran. */
  notes: { number: number; text: string }[]
}
