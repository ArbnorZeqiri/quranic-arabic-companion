// Converts content/books/ into JSON for the app. Run: npm run content
// `npm run dev`, `npm run typecheck` and `npm run build` run it first. The output is not in git.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { convertBook, type BookMeta } from './books/convert.ts'
import type { QuranText } from './books/quran.ts'
import { buildSearchIndex } from './books/search.ts'

const root = join(import.meta.dirname, '..')
const output = join(root, 'apps/web/src/content/generated')
const readJson = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T

const quran: QuranText = new Map()
for (const file of readdirSync(join(root, 'content/quran')).filter((name) => name.endsWith('.json'))) {
  const surah = readJson<{ id: number; verses: { text: string }[] }>(join(root, 'content/quran', file))
  quran.set(surah.id, surah.verses.map((verse) => verse.text))
}

const books = readdirSync(join(root, 'content/books'))
  .filter((name) => /^b\d+$/.test(name))
  .map((name) => {
    const folder = join(root, 'content/books', name)
    const files = readdirSync(folder)
      .filter((file) => file.endsWith('.md'))
      .sort()
      .map((file) => ({ name: `content/books/${name}/${file}`, text: readFileSync(join(folder, file), 'utf8') }))
    return convertBook(readJson<BookMeta>(join(folder, 'meta.json')), files, quran)
  })
  .sort((a, b) => a.book.number - b.book.number)

const list = books.map(({ book }) => book)
const all = books.flatMap(({ chapters }) => chapters)
const index = buildSearchIndex(list, all)

// Everything is converted before the old output goes, so a mistake in a source keeps it.
rmSync(output, { recursive: true, force: true })
for (const chapter of all) {
  const folder = join(output, String(chapter.book))
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, `${chapter.id}.json`), JSON.stringify(chapter))
}
writeFileSync(join(output, 'books.json'), JSON.stringify(list))
writeFileSync(join(output, 'search.json'), JSON.stringify(index))

const count = (type: string) => JSON.stringify(all).split(`"type":"${type}"`).length - 1
console.log(`✓ ${books.length} books, ${all.length} chapters, ${count('ayah')} āyah blocks`)
console.log(`✓ ${count('quran')} Quran quotes placed`)
const texts = index.passages.reduce((sum, passage) => sum + passage.texts.length, 0)
console.log(`✓ search index: ${texts} texts in ${index.passages.length} passages, ${index.roots.length} roots`)
