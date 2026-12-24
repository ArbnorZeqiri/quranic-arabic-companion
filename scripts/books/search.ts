// Makes the search index of the app from the converted books: see
// apps/web/src/content/search-index.ts for its shape.
import { ayahAnchor, tableText } from '../../apps/web/src/content/pages.ts'
import type { Block, Book, Chapter, Inline, QuranRef } from '../../apps/web/src/content/schema.ts'
import type { Passage, RootPlace, SearchIndex, SearchText } from '../../apps/web/src/content/search-index.ts'
import { english } from './languages.ts'

/** Running text without bold and italic. */
type Plain = Exclude<Inline, { content: Inline[] }>

const AL_KAHF = 18
const LETTER = '[\\u0621-\\u063A\\u0641-\\u064A]'
/** The books write a root as three or four letters with a space between them. */
const ROOT = new RegExp(`^${LETTER}(?: ${LETTER}){2,3}$`)

const plain = (content: Inline[]): Plain[] =>
  content.flatMap((node) => (typeof node === 'object' && 'content' in node ? plain(node.content) : [node]))

/** The cells of a row as one text. Empty cells are left out. */
const joinCells = (cells: Inline[][]): Plain[] =>
  cells.filter((cell) => cell.length).flatMap((cell, i) => [...(i ? [' · '] : []), ...plain(cell)])

/**
 * The Arabic part of an example. If something stands between its words, as in "كِتَابٌ ← كُتُبٌ", the
 * whole part must still be shown from right to left, so it gets the two invisible characters
 * that start and end such a part (RLI and PDI).
 */
function rightToLeft(content: Inline[]): Inline[] {
  return plain(content).length > 1 ? ['\u2067', ...content, '\u2069'] : content
}

/** Joins strings that stand next to each other. */
function toSearchText(nodes: Plain[]): SearchText {
  const pieces: SearchText = []
  for (const node of nodes) {
    const piece = typeof node === 'string' ? node : node.type === 'arabic' ? node.text : node.ref
    const last = pieces.at(-1)
    if (typeof piece === 'string' && typeof last === 'string') pieces[pieces.length - 1] = last + piece
    else pieces.push(piece)
  }
  return pieces
}

/** The Arabic words or phrases in a text, divided at commas and at "…". */
const arabicItems = (nodes: Plain[]): string[] =>
  nodes
    .flatMap((node) => (typeof node === 'object' && node.type === 'arabic' ? node.text.split(/[،…]/) : []))
    .map((item) => item.trim())
    .filter(Boolean)

const rootsIn = (nodes: Plain[]) => arabicItems(nodes).filter((item) => ROOT.test(item))

type Stated = Map<string, string[]>
function state(stated: Stated, root: string, words: string[]) {
  stated.set(root, [...(stated.get(root) ?? []), ...words])
}

/**
 * The roots in a piece of text. A word gets a root only if the root follows it directly, as in
 * "word (root)" or "word → root". A root anywhere else in a sentence is only mentioned there:
 * working out which word it belongs to would be a guess.
 */
function rootsInText(nodes: Plain[]): Stated {
  const stated: Stated = new Map()
  for (const root of rootsIn(nodes)) state(stated, root, [])
  nodes.forEach((node, i) => {
    const [root, ...others] = typeof node === 'object' ? rootsIn([node]) : []
    if (!root || others.length || (nodes[i - 1] !== ' (' && nodes[i - 1] !== ' → ')) return
    const word = arabicItems(nodes.slice(i - 2, i - 1)).at(-1)
    // A single letter before the root is the root letter that a word hides, not a word.
    if (word && lettersIn(word) > 1 && !ROOT.test(word)) state(stated, root, [word])
  })
  return stated
}

const lettersIn = (word: string) => word.match(new RegExp(LETTER, 'g'))?.length ?? 0

/** The roots in a table row, from its "Root" column. */
function rootsInRow(row: Inline[][], wordColumn: number, rootColumn: number): Stated {
  const stated: Stated = new Map()
  const cell = plain(row[rootColumn] ?? [])
  const words = arabicItems(plain(row[wordColumn] ?? []))
  const items = arabicItems(cell)
  if (!items.length) return stated // "—": a particle, a name or a foreign word
  if (!words.length || !items.every((item) => ROOT.test(item))) {
    throw new Error(`a "Root" column has no root or no word: ${JSON.stringify(row)}`)
  }
  // With commas, the first root belongs to the first word and so on. Otherwise there is one
  // root, or two that scholars differ about, for every word in the row.
  const isList = cell.some((node) => typeof node === 'object' && node.type === 'arabic' && node.text.includes('،'))
  if (isList && items.length !== words.length) {
    throw new Error(`a table row has ${words.length} words but ${items.length} roots: ${JSON.stringify(row)}`)
  }
  items.forEach((root, i) => state(stated, root, isList ? words.slice(i, i + 1) : words))
  return stated
}

export function buildSearchIndex(books: Book[], chapters: Chapter[], language = english): SearchIndex {
  const passages: Passage[] = []
  const roots = new Map<string, RootPlace[]>()

  const add = (nodes: Plain[], stated = rootsInText(nodes)) => {
    const passage = passages.length - 1
    const texts = passages[passage]!.texts
    for (const [root, words] of stated) {
      const places = roots.get(root) ?? []
      roots.set(root, [...places, { passage, text: texts.length, words }])
    }
    texts.push(toSearchText(nodes))
  }

  const addTable = (table: Extract<Block, { type: 'table' }>) => {
    const names = tableText(table).header
    const rootColumn = names.indexOf('Root')
    const wordColumn = Math.max(names.indexOf('Some words'), 0)
    for (const row of table.rows) {
      const nodes = joinCells(row)
      const stated = rootsInText(nodes)
      if (rootColumn >= 0) for (const [root, words] of rootsInRow(row, wordColumn, rootColumn)) stated.set(root, words)
      add(nodes, stated)
    }
  }

  const addBlocks = (blocks: Block[], place: Pick<Passage, 'book' | 'chapter' | 'section'>) => {
    blocks.forEach((block, i) => {
      switch (block.type) {
        case 'paragraph':
          return add(plain(block.content))
        case 'heading':
          return passages.push({ ...place, anchor: block.id, title: toSearchText(plain(block.content)), texts: [] })
        case 'list':
          return block.items.forEach((item) => add(plain(item)))
        case 'table':
          return addTable(block)
        case 'examples': {
          // "Consider the root … From it Arabic builds:" gives its root to the examples below.
          const before = blocks[i - 1]
          const introduction = before?.type === 'paragraph' ? plain(before.content) : []
          const last = introduction.at(-1)
          const [root, ...others] = rootsIn(introduction)
          const isIntroduced = root && !others.length && typeof last === 'string' && language.introducesRoot.test(last)
          return block.rows.forEach((row) => {
            const nodes = joinCells([rightToLeft(row.arabic), row.transliteration ?? [], row.english])
            const stated = rootsInText(nodes)
            if (isIntroduced) state(stated, root, arabicItems(plain(row.arabic)))
            add(nodes, stated)
          })
        }
        case 'arabic-line':
          return add(joinCells([rightToLeft(block.arabic), block.english ?? []]))
        case 'ayah': {
          const { surah, ayah } = block.ref
          const isKahf = surah === AL_KAHF
          const title = `${isKahf ? 'Sūrat al-Kahf' : 'Āyah'} ${surah}:${ayah}`
          passages.push({ ...place, anchor: ayahAnchor(block.ref), ...(isKahf && { ayah }), title: [title], texts: [] })
          // The app searches the āyāt of al-Kahf by itself, so here one would be found twice.
          const text: Plain[] = isKahf ? [] : [{ type: 'quran', ref: block.ref satisfies QuranRef }, ' · ']
          return add([...text, ...plain(block.meaning)])
        }
        case 'box':
          add(plain(block.title))
          return addBlocks(block.blocks, place)
      }
    })
  }

  for (const book of books) {
    passages.push({ book: book.number, title: [book.title], texts: [] })
    for (const text of [[book.subtitle], [{ type: 'arabic' as const, text: book.arabicTitle }], joinCells(book.topics)]) {
      add(text)
    }
    for (const { id, title, opening, sections } of chapters.filter((chapter) => chapter.book === book.number)) {
      const place = { book: book.number, chapter: id }
      passages.push({ ...place, title: toSearchText(plain(title)), texts: [] })
      addBlocks(opening, place)
      for (const section of sections) {
        const { id: anchor, title, blocks } = section
        passages.push({ ...place, section: anchor, anchor, title: toSearchText(plain(title)), texts: [] })
        addBlocks(blocks, { ...place, section: anchor })
      }
    }
  }
  return { passages, roots: [...roots].map(([letters, places]) => ({ letters, places })) }
}
