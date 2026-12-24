import englishBooks from '@/content/generated/en/books.json'
import type { Block, Book, Chapter, Inline } from '@/content/schema'
import { language } from '@/lib/language'
import { loadSurahs } from '@/lib/quran'

// TypeScript reads every `type` in a JSON file as `string`, not as the exact words that the
// schema lists, so it needs the detour over `unknown`. The converter's tests check the shape.
const lists = import.meta.glob<unknown>('../content/generated/sq/books.json', { import: 'default' })
export const books = (language === 'en' ? englishBooks : await lists[`../content/generated/${language}/books.json`]!()) as Book[]

export function findBook(number: number): Book | undefined {
  return books.find((book) => book.number === number)
}

const files = import.meta.glob<Chapter>('../content/generated/*/[0-9]/*.json', { import: 'default' })

/** Loads a chapter together with every sūrah it quotes. Unknown chapters give `undefined`. */
export async function loadChapter(book: number, id: string): Promise<Chapter | undefined> {
  const load = files[`../content/generated/${language}/${book}/${id}.json`]
  if (!load) return
  const chapter = await load()
  await loadSurahs(quotedSurahs(chapter))
  return chapter
}

export function quotedSurahs(chapter: Chapter): Set<number> {
  const surahs = new Set<number>()

  const fromText = (content: Inline[]) => {
    for (const node of content) {
      if (typeof node === 'string' || node.type === 'arabic') continue
      if (node.type === 'quran') surahs.add(node.ref.surah)
      else fromText(node.content)
    }
  }

  const fromBlock = (block: Block) => {
    switch (block.type) {
      case 'paragraph':
      case 'heading':
        return fromText(block.content)
      case 'list':
        return block.items.forEach(fromText)
      case 'table':
        return [block.header, ...block.rows].flat().forEach(fromText)
      case 'examples':
        return block.rows.forEach((row) => {
          fromText([...row.arabic, ...(row.transliteration ?? []), ...row.english])
        })
      case 'arabic-line':
        return fromText([...block.arabic, ...(block.english ?? [])])
      case 'ayah':
        surahs.add(block.ref.surah)
        return fromText(block.meaning)
      case 'box':
        fromText(block.title)
        return block.blocks.forEach(fromBlock)
    }
  }

  fromText(chapter.title)
  chapter.opening.forEach(fromBlock)
  for (const section of chapter.sections) {
    fromText(section.title)
    section.blocks.forEach(fromBlock)
  }
  return surahs
}
