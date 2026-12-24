// Run: npm test. Checks that the translation in the app is the published one, word for word.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import type { TranslatedAyah, Translation } from '../../apps/web/src/content/schema.ts'
import { parseCsv, readTranslation } from './translation.ts'

const root = join(import.meta.dirname, '../..')
const readCsv = (id: string) => readFileSync(join(root, `content/translations/${id}.csv`), 'utf8')
/** The rows of the āyāt, without the information about the file and the names of the columns. */
const rowsOf = (csv: string) => parseCsv(csv).slice(2)

const stored = [
  { language: 'en', id: 'english_saheeh', publisher: 'Noor International Center', version: '1.1.2' },
  { language: 'sq', id: 'albanian_rwwad', publisher: 'Rowwad Translation Center', version: '1.0.5' },
]

/** Puts an āyah back together the way the CSV file writes it. */
const textOf = ({ text }: TranslatedAyah) =>
  text.map((piece) => (typeof piece === 'string' ? piece : `[${piece.note}]`)).join('')
const footnotesOf = ({ notes }: TranslatedAyah) => notes.map(({ number, text }) => `[${number}] ${text}`).join('\n')

/** A small file in the same format. The text is made up. */
const sample = ({ id = 'english_saheeh', columns = 'id,sura,aya,translation,footnotes', rows = ['1,1,1,"One,[1] two","[1] A ""note"""'] } = {}) =>
  [
    `"# Translation ID: ${id}\r\n# URL: https://quranenc.com/en/browse/${id}\r\n# Last update: 2025-01-01 00:00:00 (v1.2.3-csv.4)",,,,`,
    columns,
    ...rows,
    '',
  ].join('\r\n')

for (const { language, id, publisher, version } of stored) {
  test(`${id}: the CSV file is read without losing a character`, () => {
    const csv = readCsv(id)
    const cell = (text: string, isQuoted: boolean) => (isQuoted ? `"${text.replaceAll('"', '""')}"` : text)
    const written = parseCsv(csv).map((row, i) =>
      // The file puts its first cell, and the text and footnotes of every āyah, in quotes.
      row.map((text, column) => cell(text, i === 0 ? column === 0 : i > 1 && column > 2)).join(','),
    )
    assert.equal(`${written.join('\r\n')}\r\n`, csv)
  })

  test(`${id}: every āyah of the Quran keeps its text and its footnotes`, () => {
    const csv = readCsv(id)
    const rows = rowsOf(csv)
    const { surahs } = readTranslation(csv)
    assert.equal(rows.length, 6236)
    for (const [, surah, ayah, text, footnotes] of rows) {
      const converted = surahs.get(Number(surah))![Number(ayah) - 1]!
      assert.equal(converted.ayah, Number(ayah))
      assert.equal(textOf(converted), text, `${surah}:${ayah}`)
      assert.equal(footnotesOf(converted), footnotes, `the footnotes of ${surah}:${ayah}`)
    }
  })

  test(`${id}: the app gets the published text of al-Kahf`, () => {
    const path = `apps/web/src/content/generated/${language}/kahf-translation.json`
    const { ayat, ...source } = JSON.parse(readFileSync(join(root, path), 'utf8')) as Translation
    assert.deepEqual(source, { id, publisher, version, url: `https://quranenc.com/en/browse/${id}` })
    const kahf = rowsOf(readCsv(id)).filter(([, surah]) => surah === '18')
    assert.equal(ayat.length, 110)
    assert.deepEqual(ayat.map((ayah) => [String(ayah.ayah), textOf(ayah), footnotesOf(ayah)]), kahf.map((row) => row.slice(2)))
  })
}

test('a footnote is separated from the text, also when it has more than one line', () => {
  const { surahs, version } = readTranslation(sample({ rows: ['1,1,1,"One,[1] two[2]","[1] A ""note""\nin two lines\n[2] B"'] }))
  assert.equal(version, '1.2.3')
  assert.deepEqual(surahs.get(1), [
    {
      ayah: 1,
      text: ['One,', { note: 1 }, ' two', { note: 2 }],
      notes: [{ number: 1, text: 'A "note"\nin two lines' }, { number: 2, text: 'B' }],
    },
  ])
})

test('a damaged or unknown file stops the build', () => {
  const broken: [string, Parameters<typeof sample>[0], RegExp][] = [
    ['another translation', { id: 'english_other' }, /publisher of "english_other"/],
    ['other columns', { columns: 'id,sura,aya,text,footnotes' }, /the columns are/],
    ['a missing āyah', { rows: ['1,1,1,"One",""', '3,1,3,"Three",""'] }, /1:3 is not in its place/],
    ['an āyah without text', { rows: ['1,1,1,"",""'] }, /1:1 has no text/],
    ['a missing footnote', { rows: ['1,1,1,"One[1]",""'] }, /1:1 uses the notes "1" but has ""/],
    ['a footnote without a mark', { rows: ['1,1,1,"One","[1] A"'] }, /1:1 uses the notes "" but has "1"/],
    ['a footnote without a number', { rows: ['1,1,1,"One","A"'] }, /first note of 1:1 has no number/],
    ['a missing cell', { rows: ['1,1,1,"One"'] }, /1:1 has 4 cells/],
    ['an open quote', { rows: ['1,1,1,"One,""'] }, /can't be read/],
  ]
  for (const [what, parts, message] of broken) assert.throws(() => readTranslation(sample(parts)), message, what)
  assert.throws(() => readTranslation(readCsv('english_saheeh').slice(0, -40)), 'a file that was cut off')
})
