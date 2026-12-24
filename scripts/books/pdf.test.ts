import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { chapterAnchor, sectionAnchor } from '../../apps/web/print/anchors.ts'
import { books as shelf } from '../../apps/web/src/data/books.ts'
import { pageCount, pagesOf } from './pdf.ts'
import { contentSum, pdfFile, pdfSum, readBooks, RECORD, type PdfRecord } from './pdf-record.ts'

const records = JSON.parse(readFileSync(RECORD, 'utf8')) as Record<string, PdfRecord>

for (const book of readBooks()) {
  test(`the PDF of Book ${book.number} was made from the text as it is now`, () => {
    const record = records[book.pdf]
    assert.ok(record, `${book.pdf} has no record. Run "npm run print ${book.number}".`)
    assert.equal(record.content, contentSum(book), `The book has changed. Run "npm run print ${book.number}".`)
    assert.equal(record.pdf, pdfSum(book), `${book.pdf} isn't the file that "npm run print" made.`)
  })

  test(`the PDF of Book ${book.number} has every chapter and section, in order`, () => {
    const pages = pagesOf(readFileSync(pdfFile(book)))
    const places = book.chapters.flatMap(({ id, sections }) => [
      chapterAnchor(id),
      ...sections.map((section) => sectionAnchor(id, section.id)),
    ])
    const numbers = ['contents', ...places].map((place) => pages[place] ?? assert.fail(`${place} is missing`))
    assert.deepEqual(numbers, numbers.toSorted((a, b) => a - b))
    assert.equal(numbers[0], 3, 'the contents come after the cover and the notice')
  })

  test(`the home page says how long the PDF of Book ${book.number} is`, () => {
    const { pages } = shelf.find(({ number }) => number === book.number)!
    assert.equal(pages, pageCount(readFileSync(pdfFile(book))))
  })
}
