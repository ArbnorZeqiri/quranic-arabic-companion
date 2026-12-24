// Converts content/books/ and the translation of al-Kahf into JSON for the app. Run: npm run content
// `npm run dev`, `npm run typecheck` and `npm run build` run it first. The output is not in git.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { plainText } from '../apps/web/src/content/pages.ts'
import type { Translation } from '../apps/web/src/content/schema.ts'
import { convertBook, countChapters, type BookMeta } from './books/convert.ts'
import { mapKahf } from './books/kahf.ts'
import type { QuranText } from './books/quran.ts'
import { buildSearchIndex } from './books/search.ts'
import { readTranslation } from './books/translation.ts'

const root = join(import.meta.dirname, '..')
const output = join(root, 'apps/web/src/content/generated')
const readJson = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T

const quran: QuranText = new Map()
for (const file of readdirSync(join(root, 'content/quran')).filter((name) => name.endsWith('.json'))) {
  const surah = readJson<{ id: number; verses: { text: string }[] }>(join(root, 'content/quran', file))
  quran.set(surah.id, surah.verses.map((verse) => verse.text))
}

const sources = readdirSync(join(root, 'content/books'))
  .filter((name) => /^b\d+$/.test(name))
  .map((name) => {
    const folder = join(root, 'content/books', name)
    const files = readdirSync(folder)
      .filter((file) => file.endsWith('.md'))
      .sort()
      .map((file) => ({ name: `content/books/${name}/${file}`, text: readFileSync(join(folder, file), 'utf8') }))
    return { meta: readJson<BookMeta>(join(folder, 'meta.json')), files }
  })
  .sort((a, b) => a.meta.num - b.meta.num)

// Counted before the conversion, because a book can name a chapter of a later book.
const chapterCounts = new Map(sources.map(({ meta, files }) => [meta.num, countChapters(files)]))
const books = sources.map(({ meta, files }) => convertBook(meta, files, quran, chapterCounts))

const all = books.flatMap(({ chapters }) => chapters)
const kahf = mapKahf(all.filter(({ title }) => plainText(title).startsWith('Sūrat al-Kahf, Āyāt')), quran)

const list = books.map(({ book }) => book)
const index = buildSearchIndex(list, all)

const { surahs, ...source } = readTranslation(
  readFileSync(join(root, 'content/translations/english_saheeh.csv'), 'utf8'),
)
const ayat = surahs.get(18)
if (!ayat) throw new Error('the translation has no Sūrat al-Kahf')
const translation: Translation = { ...source, ayat }

// Everything is converted before the old output goes, so a mistake in a source keeps it.
rmSync(output, { recursive: true, force: true })
for (const chapter of all) {
  const folder = join(output, String(chapter.book))
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, `${chapter.id}.json`), JSON.stringify(chapter))
}
writeFileSync(join(output, 'books.json'), JSON.stringify(list))
writeFileSync(join(output, 'kahf.json'), JSON.stringify(kahf))
writeFileSync(join(output, 'kahf-translation.json'), JSON.stringify(translation))
writeFileSync(join(output, 'search.json'), JSON.stringify(index))

const count = (type: string) => JSON.stringify(all).split(`"type":"${type}"`).length - 1
console.log(`✓ ${books.length} books, ${all.length} chapters, ${count('ayah')} āyah blocks`)
console.log(`✓ ${count('quran')} Quran quotes placed, ${count('chapter-link')} links between chapters`)
console.log(`✓ ${kahf.length} āyāt of al-Kahf explained, ${kahf.filter(({ rows }) => rows).length} of them with a word table`)
const texts = index.passages.reduce((sum, passage) => sum + passage.texts.length, 0)
console.log(`✓ search index: ${texts} texts in ${index.passages.length} passages, ${index.roots.length} roots`)
console.log(`✓ translation of al-Kahf: ${ayat.length} āyāt, ${translation.publisher}, version ${translation.version}`)
