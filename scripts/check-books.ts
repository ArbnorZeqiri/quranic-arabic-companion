// Compares the translated books with the English ones. Run: npm run check:books
// It also lists places where the terms, the Arabic or the numbers have another order than in
// English. Those are not mistakes by themselves, but read them again.
// With a path it checks only that chapter: npm run check:books content/books/b1/sq/03-number.md
import { compareLines, findReordered } from './books/compare.ts'
import { convertBook, countChapters } from './books/convert.ts'
import { translations } from './books/languages.ts'
import { readBooks, readQuran, readTranslatedBook, sourceOf } from './books/sources.ts'

const only = process.argv.slice(2).map((path) => path.replaceAll('\\', '/'))
const quran = readQuran()
const books = readBooks()
const counts = new Map(books.map(({ meta, files }) => [meta.num, countChapters(files)]))
let checked = 0

for (const language of translations) {
  for (const book of books) {
    const translated = readTranslatedBook(book, language) ?? { files: [], meta: book.meta }
    for (const file of translated.files) {
      if (only.length && !only.some((path) => file.name.endsWith(path) || path.endsWith(file.name))) continue
      checked++
      const numbers = { book: book.meta.num, counts }
      try {
        const source = sourceOf(file, book)
        const differences = compareLines(source, file, quran, { english: numbers, translated: { ...numbers, language } })
        for (const { line, message } of differences) problem(`${file.name}:${line}: ${message}`)
        if (differences.length) continue
        for (const { line, message } of findReordered(source, file)) console.log(`  ${file.name}:${line}: ${message}`)
        convertBook(translated.meta, [file], quran, counts, language)
      } catch (error) {
        problem(error instanceof Error ? error.message : String(error))
      }
    }
  }
}

function problem(message: string) {
  console.error(`✗ ${message}`)
  process.exitCode = 1
}

if (!checked) problem('no translated chapter found')
else if (!process.exitCode) console.log(`✓ ${checked} translated ${checked === 1 ? 'chapter has' : 'chapters have'} the blocks, the Arabic, the numbers and the links of the English`)
