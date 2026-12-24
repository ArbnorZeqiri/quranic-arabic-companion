// What the converter has to know about the language that a book is written in.
import type { Language } from '../../apps/web/src/content/schema.ts'

export interface BookLanguage {
  code: Language
  /**
   * The words before a number that make a link, as regular expressions without groups of their
   * own. Albanian nouns change their ending: "Kapitulli 4", but "në Kapitullin 4".
   */
  book: string
  books: string
  chapter: string
  chapters: string
  /** What stands between two numbers, besides "–" and ", ". */
  and: string
  to: string
  /** How the chapters without a number begin. */
  unnumbered: { id: string; title: RegExp }[]
  /** The end of a paragraph that names the root of the examples below it. */
  introducesRoot: RegExp
}

export const english: BookLanguage = {
  code: 'en',
  book: 'Book',
  books: 'Books',
  chapter: 'Chapter',
  chapters: 'Chapters',
  and: ' and ',
  to: ' to ',
  unnumbered: [
    { id: 'introduction', title: /^(Before You Begin|Introduction)\b/ },
    { id: 'appendix', title: /^Appendix/ },
    { id: 'afterword', title: /^Afterword/ },
  ],
  introducesRoot: / builds:$/,
}

export const albanian: BookLanguage = {
  code: 'sq',
  book: 'Lib(?:ri|rin|rit)',
  books: 'Libra(?:t|ve)',
  chapter: 'Kapitull(?:i|in|it)',
  chapters: 'Kapituj(?:t|ve)',
  and: ' dhe ',
  to: ' deri (?:te|në) ',
  unnumbered: [
    { id: 'introduction', title: /^(Para se të filloni|Hyrje)(?!\p{L})/u },
    { id: 'appendix', title: /^Shtojcë/ },
    { id: 'afterword', title: /^Pasthënie/ },
  ],
  introducesRoot: / ndërton:$/,
}

/** The languages that the books are translated into. English is the source. */
export const translations: BookLanguage[] = [albanian]
