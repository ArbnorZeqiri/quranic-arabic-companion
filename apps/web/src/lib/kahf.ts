import allAyat from '@/content/generated/kahf.json'
import { boxTitle, tableText } from '@/content/pages'
import type { Block, Book, Chapter, Inline, KahfAyah, TranslatedAyah, Translation } from '@/content/schema'
import { kahfRoots, type KahfRoot } from '@/data/kahf-roots'
import { findBook, loadChapter } from '@/lib/books'
import { language, messages } from '@/lib/language'
import { getWords } from '@/lib/quran'

const ayat = allAyat as unknown as KahfAyah[]
// Each language shows a translation that was published in that language.
const translations = import.meta.glob<Translation>('../content/generated/*/kahf-translation.json', { import: 'default' })
const loadTranslation = translations[`../content/generated/${language}/kahf-translation.json`]!

/** The āyāt that one book explains. */
export interface KahfPart {
  book: Book
  chapter: string
  coverage: string
  ayat: number[]
}

export function kahfParts(): KahfPart[] {
  const parts = new Map<number, KahfPart>()
  for (const { ayah, book: number, chapter } of ayat) {
    let part = parts.get(number)
    if (!part) parts.set(number, (part = { ...bookOf(number), chapter, ayat: [] }))
    part.ayat.push(ayah)
  }
  return [...parts.values()]
}

/** What one column says about a word. */
export interface Fact {
  name: Inline[]
  value: Inline[]
  /** The same two in English, for the app to recognise. In the English books they are the same. */
  english: { name: string; value: string }
  isNote: boolean
}

/** What the word table of a book says about one word, or about one part of it. */
export interface WordCard {
  label: Inline[]
  /** The other columns of the table that say something. The last one is a note. */
  facts: Fact[]
  /** What the asterisk in one of the columns means. The book has it below the table. */
  footnote?: Inline[]
  root?: KahfRoot
}

export interface AyahPageData {
  ayah: number
  book: Book
  coverage: string
  chapter: Chapter
  /** The book's own rendering, which AI wrote. */
  meaning: Inline[]
  /** A published translation, and who published it. */
  translation: TranslatedAyah
  translationSource: Omit<Translation, 'ayat'>
  /** The āyāt that the book explains together, this one included. */
  together: number[]
  /** For each word its cards, or none. Missing when the book has no word table here. */
  words?: WordCard[][]
  /** The rest of the explanation. */
  blocks: Block[]
  /** What the abbreviations in the chapter's tables mean. Not every chapter has this box. */
  guide?: Extract<Block, { type: 'box' }>
}

export async function loadAyah(ayah: number): Promise<AyahPageData | undefined> {
  const place = ayat.find((a) => a.ayah === ayah)
  if (!place) return
  const [chapter, { ayat: translatedAyat, ...translationSource }] = await Promise.all([
    loadChapter(place.book, place.chapter),
    loadTranslation(),
  ])
  if (!chapter) throw new Error(`Book ${place.book} has no chapter ${place.chapter}`)

  const { section, rows } = place
  const all = section ? chapter.sections.find((s) => s.id === section)!.blocks : chapter.opening
  const verse = all.find((block) => block.type === 'ayah' && block.ref.surah === 18 && block.ref.ayah === ayah)
  if (verse?.type !== 'ayah') throw new Error(`18:${ayah} is not in its chapter`)

  const translated = translatedAyat.find((a) => a.ayah === ayah)
  if (!translated) throw new Error(`18:${ayah} has no translation`)

  const explanation = all.slice(...place.blocks)
  const table = rows && explanation.filter((block) => block.type === 'table').find((table) => tableText(table).header[0] === 'Word')
  return {
    ayah,
    ...bookOf(place.book),
    chapter,
    meaning: verse.meaning,
    translation: translated,
    translationSource,
    together: place.ayat,
    words: table && wordCards(ayah, table, rows, explanation.find(isFootnote)?.content),
    blocks: explanation.filter((block) => block !== table),
    guide: chapter.opening.find((block) => block.type === 'box' && boxTitle(block) === 'How to read the tables') as
      AyahPageData['guide'],
  }
}

function bookOf(number: number) {
  const book = findBook(number)
  if (!book) throw new Error(`There is no Book ${number}`)
  return { book, coverage: messages.kahfPage.coverage[number]! }
}

type Table = Extract<Block, { type: 'table' }>
type Paragraph = Extract<Block, { type: 'paragraph' }>

function isFootnote(block: Block): block is Paragraph {
  const start = block.type === 'paragraph' && block.content[0]
  return typeof start === 'string' && start.startsWith('*')
}

function wordCards(ayah: number, table: Table, wordsOfRow: number[][], footnote?: Inline[]): WordCard[][] {
  const count = getWords(18, ayah).length
  const { header } = table
  const english = tableText(table)
  const cards = table.rows.map((row, r): WordCard => {
    const values = english.rows[r]!
    const facts = header.map((name, i) => ({
      name,
      value: row[i]!,
      english: { name: english.header[i]!, value: values[i]! },
      isNote: i === header.length - 1,
    }))
    return {
      label: row[0]!,
      // The first column is the word itself, and "—" means that nothing applies.
      facts: facts.slice(1).filter(({ english }) => !['', '—'].includes(english.value)),
      footnote: values.some((value) => value.endsWith('*')) ? footnote : undefined,
      root: kahfRoots.find((root) => root.ayah === ayah && root.label === values[0]),
    }
  })
  return Array.from({ length: count }, (_, word) => cards.filter((_, i) => wordsOfRow[i]!.includes(word)))
}
