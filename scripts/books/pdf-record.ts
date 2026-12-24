/** Remembers from which text each PDF was made, so that a test can say when one is out of date. */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Book } from '../../apps/web/src/content/schema.ts'

const url = (path: string) => new URL(`../../${path}`, import.meta.url)
const sha256 = (...parts: (string | Buffer)[]) => {
  const hash = createHash('sha256')
  for (const part of parts) hash.update(part)
  return hash.digest('hex')
}

export const RECORD = url('content/books/pdfs.json')
export const pdfFile = (book: Book) => url(`apps/web/public/books/${book.pdf}`)

export interface PdfRecord {
  edition: string
  /** Checksum of the converted book. */
  content: string
  /** Checksum of the PDF itself. */
  pdf: string
}

export function readBooks(): Book[] {
  return JSON.parse(readFileSync(url('apps/web/src/content/generated/en/books.json'), 'utf8')) as Book[]
}

export function contentSum(book: Book): string {
  const chapters = book.chapters.map(({ id }) => readFileSync(url(`apps/web/src/content/generated/en/${book.number}/${id}.json`)))
  return sha256(JSON.stringify(book), ...chapters)
}

export function pdfSum(book: Book): string {
  return sha256(readFileSync(pdfFile(book)))
}
