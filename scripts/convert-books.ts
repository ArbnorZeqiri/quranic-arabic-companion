// Converts content/books/ and the translation of al-Kahf into JSON for the app. Run: npm run content
// `npm run dev`, `npm run typecheck` and `npm run build` run it first. The output is not in git.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { plainText } from '../apps/web/src/content/pages.ts'
import type { Translation } from '../apps/web/src/content/schema.ts'
import { compareLines } from './books/compare.ts'
import { convertBook, countChapters, type ConvertedBook } from './books/convert.ts'
import { mapKahf } from './books/kahf.ts'
import { english, translations, type BookLanguage } from './books/languages.ts'
import { buildSearchIndex } from './books/search.ts'
import { readBooks, readQuran, readTranslatedBook, root, sourceOf, type BookSource } from './books/sources.ts'
import { joinWithSource } from './books/translated.ts'
import { readTranslation } from './books/translation.ts'

const output = join(root, 'apps/web/src/content/generated')
const quran = readQuran()
const sources = readBooks()
// Counted before the conversion, because a book can name a chapter of a later book.
const chapterCounts = new Map(sources.map(({ meta, files }) => [meta.num, countChapters(files)]))
const books = sources.map(({ meta, files }) => convertBook(meta, files, quran, chapterCounts))

/**
 * A translated book, or `undefined` as long as a chapter is missing. It stops at the first place
 * where a chapter differs from the English one.
 */
function convertTranslation(source: BookSource, original: ConvertedBook, language: BookLanguage): ConvertedBook | undefined {
  const translated = readTranslatedBook(source, language)
  if (!translated) return
  const numbers = { book: source.meta.num, counts: chapterCounts }
  for (const file of translated.files) {
    const [first] = compareLines(sourceOf(file, source), file, quran, {
      english: numbers,
      translated: { ...numbers, language },
    })
    if (first) throw new Error(`${file.name}:${first.line}: ${first.message}`)
  }
  if (translated.files.length < source.files.length) return
  const converted = convertBook(translated.meta, translated.files, quran, chapterCounts, language)
  return joinWithSource(converted, original)
}

/** The books of each language. A language is left out until all of its books are there. */
const languages = new Map([[english, books]])
for (const language of translations) {
  const translated = sources.map((source, i) => convertTranslation(source, books[i]!, language)).filter((book) => book !== undefined)
  if (translated.length === books.length) languages.set(language, translated)
  else console.log(`  ${language.code}: ${translated.length} of ${books.length} books are translated, so it is left out`)
}

const all = books.flatMap(({ chapters }) => chapters)
const kahf = mapKahf(all.filter(({ title }) => plainText(title).startsWith('Sūrat al-Kahf, Āyāt')), quran)

/** The published translation that the āyah pages show in each language. */
const published = new Map([
  ['en', 'english_saheeh'],
  ['sq', 'albanian_rwwad'],
])

function readKahfTranslation(id: string): Translation {
  const { surahs, ...source } = readTranslation(readFileSync(join(root, `content/translations/${id}.csv`), 'utf8'))
  const ayat = surahs.get(18)
  if (!ayat) throw new Error(`the translation "${id}" has no Sūrat al-Kahf`)
  return { ...source, ayat }
}

const files = new Map<string, unknown>([['kahf.json', kahf]])
const count = (value: unknown, type: string) => JSON.stringify(value).split(`"type":"${type}"`).length - 1
for (const [language, converted] of languages) {
  const chapters = converted.flatMap(({ chapters }) => chapters)
  const list = converted.map(({ book }) => book)
  const index = buildSearchIndex(list, chapters, language)
  for (const chapter of chapters) files.set(`${language.code}/${chapter.book}/${chapter.id}.json`, chapter)
  files.set(`${language.code}/books.json`, list)
  files.set(`${language.code}/search.json`, index)

  const texts = index.passages.reduce((sum, passage) => sum + passage.texts.length, 0)
  console.log(`✓ ${language.code}: ${list.length} books, ${chapters.length} chapters, ${count(chapters, 'ayah')} āyah blocks`)
  console.log(`  ${count(chapters, 'quran')} Quran quotes placed, ${count(chapters, 'chapter-link')} links between chapters`)
  console.log(`  search index: ${texts} texts in ${index.passages.length} passages, ${index.roots.length} roots`)
}
console.log(`✓ ${kahf.length} āyāt of al-Kahf explained, ${kahf.filter(({ rows }) => rows).length} of them with a word table`)
for (const [language, id] of published) {
  const translation = readKahfTranslation(id)
  files.set(`${language}/kahf-translation.json`, translation)
  console.log(`✓ ${language}: translation of al-Kahf, ${translation.ayat.length} āyāt, ${translation.publisher}, version ${translation.version}`)
}

// Everything is converted before the old output goes, so a mistake in a source keeps it.
rmSync(output, { recursive: true, force: true })
for (const [name, content] of files) {
  const path = join(output, name)
  mkdirSync(join(path, '..'), { recursive: true })
  writeFileSync(path, JSON.stringify(content))
}
