// Joins a translated book with the English one, so that both work with the same addresses.
import type { Block, Chapter, Inline, TableText } from '../../apps/web/src/content/schema.ts'
import type { ConvertedBook } from './convert.ts'
import { plainText } from './inline.ts'

/**
 * Gives the chapters, sections and headings of a translated book the ids of the English one, and
 * its tables the English text by which the app recognises columns and answers. The two books
 * must have the same blocks: see compare.ts.
 */
export function joinWithSource({ book, chapters }: ConvertedBook, source: ConvertedBook): ConvertedBook {
  const pairs = pairUp(chapters, source.chapters, `Book ${book.number}`)
  return {
    book: {
      ...book,
      chapters: pairUp(book.chapters, source.book.chapters, 'the contents').map(([chapter, { id, sections }]) => ({
        ...chapter,
        id,
        sections: pairUp(chapter.sections, sections, id).map(([section, { id }]) => ({ ...section, id })),
      })),
    },
    chapters: pairs.map(([chapter, english]) => joinChapter(chapter, english)),
  }
}

function joinChapter(chapter: Chapter, source: Chapter): Chapter {
  const place = `Book ${source.book}, ${source.id}`
  return {
    ...chapter,
    id: source.id,
    opening: joinBlocks(chapter.opening, source.opening, place),
    sections: pairUp(chapter.sections, source.sections, place).map(([section, { id, blocks }]) => ({
      ...section,
      id,
      blocks: joinBlocks(section.blocks, blocks, `${place}, ${id}`),
    })),
  }
}

function joinBlocks(blocks: Block[], source: Block[], place: string): Block[] {
  return pairUp(blocks, source, place).map(([block, english]): Block => {
    if (block.type === 'heading' && english.type === 'heading') return { ...block, id: english.id }
    if (block.type === 'table' && english.type === 'table') return { ...block, source: textOf(english) }
    if (block.type === 'box' && english.type === 'box') {
      return { ...block, blocks: joinBlocks(block.blocks, english.blocks, place) }
    }
    if (block.type !== english.type) throw new Error(`${place}: "${block.type}" instead of "${english.type}"`)
    return block
  })
}

function textOf({ header, rows }: Extract<Block, { type: 'table' }>): TableText {
  const texts = (cells: Inline[][]) => cells.map(plainText)
  return { header: texts(header), rows: rows.map(texts) }
}

function pairUp<A, B>(items: A[], others: B[], place: string): [A, B][] {
  if (items.length !== others.length) throw new Error(`${place}: ${items.length} parts instead of ${others.length}`)
  return items.map((item, i) => [item, others[i]!])
}
