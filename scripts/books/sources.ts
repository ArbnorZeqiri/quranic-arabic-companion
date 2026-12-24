// Reads content/books/ and content/quran/ for the scripts.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { BookMeta, SourceFile } from './convert.ts'
import type { BookLanguage } from './languages.ts'
import type { QuranText } from './quran.ts'

export const root = join(import.meta.dirname, '../..')
const readJson = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T

export function readQuran(): QuranText {
  const quran: QuranText = new Map()
  for (const file of readdirSync(join(root, 'content/quran')).filter((name) => name.endsWith('.json'))) {
    const surah = readJson<{ id: number; verses: { text: string }[] }>(join(root, 'content/quran', file))
    quran.set(surah.id, surah.verses.map((verse) => verse.text))
  }
  return quran
}

export interface BookSource {
  /** Seen from the main folder, for messages: "content/books/b1". */
  folder: string
  meta: BookMeta
  files: SourceFile[]
}

/** What a translated book has of its own. The number, the colour and so on come from the English one. */
type TranslatedMeta = Pick<BookMeta, 'title' | 'short' | 'subtitle' | 'blurb'>

function readFiles(folder: string): SourceFile[] {
  return readdirSync(join(root, folder))
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => ({ name: `${folder}/${file}`, text: readFileSync(join(root, folder, file), 'utf8') }))
}

export function readBooks(): BookSource[] {
  return readdirSync(join(root, 'content/books'))
    .filter((name) => /^b\d+$/.test(name))
    .map((name) => {
      const folder = `content/books/${name}`
      return { folder, meta: readJson<BookMeta>(join(root, folder, 'meta.json')), files: readFiles(folder) }
    })
    .sort((a, b) => a.meta.num - b.meta.num)
}

/**
 * The same book in another language, or `undefined` as long as nobody has translated it. Chapters
 * without a meta.json stop the build, because they would be left out without a word.
 */
export function readTranslatedBook(book: BookSource, { code }: BookLanguage): BookSource | undefined {
  const folder = `${book.folder}/${code}`
  if (!existsSync(join(root, folder))) return
  if (!existsSync(join(root, folder, 'meta.json'))) {
    if (readFiles(folder).length > 0) throw new Error(`${folder} has chapters but no meta.json`)
    return
  }
  const meta = { ...book.meta, ...readJson<TranslatedMeta>(join(root, folder, 'meta.json')) }
  return { folder, meta, files: readFiles(folder) }
}

/** The English chapter of a translated one. Both files have the same name. */
export function sourceOf(file: SourceFile, book: BookSource): SourceFile {
  const source = book.files.find(({ name }) => basename(name) === basename(file.name))
  if (!source) throw new Error(`${file.name}: ${book.folder} has no English file with this name`)
  return source
}
