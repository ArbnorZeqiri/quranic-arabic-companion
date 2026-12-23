/**
 * The shape of the book content that the app reads.
 *
 * `scripts/convert-books.ts` turns `content/books/**.md` into JSON of these types.
 * A `{q:…}` quote is never copied into that JSON: it holds a `QuranRef`, and the app reads
 * the words from `content/quran/` through `src/lib/quran.ts`.
 */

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
  | { type: 'chapter-link'; book: number; chapter: string; content: Inline[] }
  | { type: 'quran'; ref: QuranRef }

export type BoxKind = 'rule' | 'note' | 'tip' | 'warn' | 'quran' | 'summary'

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
  | { type: 'table'; header: Inline[][]; rows: Inline[][][] }
  | { type: 'examples'; rows: ExampleRow[] }
  | { type: 'arabic-line'; arabic: Inline[]; english?: Inline[] }
  | { type: 'ayah'; ref: QuranRef; meaning: Inline[] }
  | { type: 'box'; kind: BoxKind; title: Inline[]; blocks: Block[] }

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
