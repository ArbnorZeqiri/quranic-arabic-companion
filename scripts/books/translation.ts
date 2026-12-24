// Reads a published translation of the Quran: a CSV file from QuranEnc.com, stored unchanged in
// content/translations/. Anything unexpected in the file stops the build, because the terms
// allow only the complete, unchanged text.
import type { TranslatedAyah, Translation } from '../../apps/web/src/content/schema.ts'

/** The files name their ID, version and address, but not their publisher. */
const PUBLISHERS = new Map([
  ['english_saheeh', 'Noor International Center'],
  ['albanian_rwwad', 'Rowwad Translation Center'],
])

const COLUMNS = ['id', 'sura', 'aya', 'translation', 'footnotes']

/** A whole file: what `Translation` says about it, and the āyāt of every sūrah by its number. */
export interface TranslationFile extends Omit<Translation, 'ayat'> {
  surahs: Map<number, TranslatedAyah[]>
}

export function readTranslation(csv: string): TranslationFile {
  const [[info = ''] = [], columns = [], ...rows] = parseCsv(csv)
  if (columns.join() !== COLUMNS.join()) throw new Error(`the columns are "${columns}", not "${COLUMNS}"`)

  const id = find(info, /^# Translation ID: (\w+)\r?$/m, 'ID')
  const publisher = PUBLISHERS.get(id)
  if (!publisher) throw new Error(`the publisher of "${id}" is not recorded in scripts/books/translation.ts`)

  const surahs: TranslationFile['surahs'] = new Map()
  for (const row of rows) {
    const [, surah, ayah, text, footnotes] = row
    if (row.length !== COLUMNS.length) throw new Error(`the row of ${surah}:${ayah} has ${row.length} cells`)
    const ayat = surahs.get(Number(surah)) ?? []
    if (Number(ayah) !== ayat.length + 1) throw new Error(`${surah}:${ayah} is not in its place`)
    ayat.push(readAyah(`${surah}:${ayah}`, ayat.length + 1, text!, footnotes!))
    surahs.set(Number(surah), ayat)
  }

  return {
    id,
    publisher,
    // "v1.1.2-csv.1" is version 1.1.2 of the translation. The rest is about the file format.
    version: find(info, /^# Last update: .*\(v(\d+\.\d+\.\d+)-csv\.\d+\)\r?$/m, 'version'),
    url: find(info, /^# URL: (https:\/\/quranenc\.com\/\S+)\r?$/m, 'address'),
    surahs,
  }
}

function find(info: string, pattern: RegExp, what: string): string {
  const found = pattern.exec(info)?.[1]
  if (!found) throw new Error(`the first lines of the file don't give its ${what}`)
  return found
}

function readAyah(place: string, ayah: number, source: string, footnotes: string): TranslatedAyah {
  if (!source.trim()) throw new Error(`${place} has no text`)

  // The pattern has a group, so `split` also returns what it matched: text, number, text, number…
  const text = source
    .split(/\[(\d+)\]/)
    .map((piece, i) => (i % 2 ? { note: Number(piece) } : piece))
    .filter((piece) => piece !== '')

  const notes: TranslatedAyah['notes'] = []
  for (const line of footnotes ? footnotes.split('\n') : []) {
    const [, number, start] = /^\[(\d+)\] (.*)$/.exec(line) ?? []
    const last = notes.at(-1)
    if (number) notes.push({ number: Number(number), text: start! })
    else if (last) last.text += `\n${line}` // a note of more than one line
    else throw new Error(`the first note of ${place} has no number`)
  }

  const used = text.flatMap((piece) => (typeof piece === 'object' ? [piece.note] : []))
  const given = notes.map(({ number }) => number)
  if (used.join() !== given.join()) throw new Error(`${place} uses the notes "${used}" but has "${given}"`)
  return { ayah, text, notes }
}

/** The rows of a CSV file with Windows line endings (RFC 4180). */
export function parseCsv(text: string): string[][] {
  // One cell and what follows it. A cell in quotes can hold commas, line breaks and quotes, which
  // are doubled there. The flag `y` makes every match start exactly where the last one ended.
  const cell = /(?:"([^"]*(?:""[^"]*)*)"|([^",\r\n]*))(,|\r\n|$)/y
  const rows: string[][] = []
  let row: string[] = []
  while (cell.lastIndex < text.length) {
    const start = cell.lastIndex
    const match = cell.exec(text)
    if (!match) throw new Error(`the CSV file can't be read after character ${start}`)
    const [, quoted, plain, end] = match
    row.push(quoted?.replaceAll('""', '"') ?? plain!)
    if (end === ',') continue
    rows.push(row)
    row = []
  }
  if (row.length) throw new Error('the CSV file ends in the middle of a row')
  return rows
}
