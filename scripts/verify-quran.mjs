#!/usr/bin/env node
// Verifies that the Quran text in /content/quran is byte-for-byte the verified
// source, that the published translations are unchanged and complete, and that the
// app's word-analysis data points at real words.
// Run: npm run verify:quran   (also runs in CI and before every build)
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readTranslation } from './books/translation.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let failed = false
const fail = (msg) => { console.error(`✗ ${msg}`); failed = true }
const ok = (msg) => console.log(`✓ ${msg}`)

// 1. Checksums: every file is listed, and every listed file is unchanged
function checkSums(folder) {
  const lines = readFileSync(join(root, folder, 'SHA256SUMS'), 'utf8').trim().split('\n')
  const sums = new Map(lines.map((line) => line.split(/\s+/)).map(([expected, file]) => [file, expected]))
  // Without this, a second line for a changed file would replace its real checksum.
  if (sums.size !== lines.length) fail(`${folder}/SHA256SUMS lists a file more than once`)
  const files = readdirSync(join(root, folder))
    .filter((name) => !['README.md', 'SHA256SUMS'].includes(name))
    .map((name) => `${folder}/${name}`)
  for (const file of files) if (!sums.has(file)) fail(`${file} has no recorded SHA-256`)
  let unchanged = 0
  for (const [file, expected] of sums) {
    if (!files.includes(file)) { fail(`${file} is recorded in SHA256SUMS but missing`); continue }
    const actual = createHash('sha256').update(readFileSync(join(root, file))).digest('hex')
    if (actual === expected) unchanged++
    else fail(`${file} has been modified (expected ${expected}, got ${actual})`)
  }
  if (unchanged === files.length) ok(`${folder}: every file matches its recorded SHA-256 (${unchanged})`)
  return files.filter((file) => sums.has(file))
}
const files = checkSums('content/quran')
const translations = checkSums('content/translations')

// 2. Structure: the number in the file name, and āyāt numbered 1, 2, 3… up to the total
const seen = new Map()
for (const file of files) {
  const { id, total_verses, verses } = JSON.parse(readFileSync(join(root, file), 'utf8'))
  if (!file.startsWith(`content/quran/${id}-`)) fail(`${file} contains sūrah ${id}`)
  if (seen.has(id)) fail(`sūrah ${id} is stored twice`)
  seen.set(id, total_verses)
  if (verses.length !== total_verses || verses.some((verse, i) => verse.id !== i + 1 || !verse.text)) {
    fail(`${file} does not have āyāt 1 to ${total_verses}`)
  }
}
if (!failed) ok(`${seen.size} sūrahs have the right number and complete āyāt`)

// 3. Every sūrah that the books quote is stored, so none can disappear unnoticed
const quoted = new Set()
for (const name of readdirSync(join(root, 'content/books'), { recursive: true })) {
  if (!name.endsWith('.md')) continue
  const text = readFileSync(join(root, 'content/books', name), 'utf8')
  for (const [, surah] of text.matchAll(/(?:\{q:|^AYAH: )(\d+):/gm)) quoted.add(Number(surah))
}
const absent = [...quoted].filter((surah) => !seen.has(surah))
if (absent.length) fail(`the books quote sūrahs that are not stored: ${absent.join(', ')}`)
else ok(`all ${quoted.size} sūrahs quoted in the books are stored`)
const kahf = JSON.parse(readFileSync(join(root, 'content/quran/18-al-kahf.json'), 'utf8'))
if (kahf.id === 18 && kahf.verses.length === 110 && kahf.total_verses === 110) ok('Sūrat al-Kahf has 110 āyāt')
else fail('Sūrat al-Kahf does not have the expected 110 āyāt')

// 4. Word-analysis data must cover every word of the āyah, by index
const dataFiles = [{ file: 'apps/web/src/data/kahf-1.ts', ayah: 1 }]
for (const { file, ayah } of dataFiles) {
  const src = readFileSync(join(root, file), 'utf8')
  const tokens = [...src.matchAll(/token:\s*(\d+)/g)].map((m) => Number(m[1]))
  const words = kahf.verses[ayah - 1].text.split(' ')
  const expected = words.map((_, i) => i)
  if (JSON.stringify(tokens) === JSON.stringify(expected)) ok(`${file}: ${tokens.length} words, all mapped to āyah ${ayah}`)
  else fail(`${file}: tokens ${JSON.stringify(tokens)} do not match the ${words.length} words of āyah ${ayah}`)
}

// 5. Published translations: each file is the one its name says and has every sūrah and āyah.
// readTranslation throws if a row is missing or if the footnotes do not fit the text.
for (const file of translations) {
  try {
    const { id, version, surahs } = readTranslation(readFileSync(join(root, file), 'utf8'))
    if (file !== `content/translations/${id}.csv`) fail(`${file} contains the translation ${id}`)
    const incomplete = [...seen].filter(([surah, total]) => surahs.get(surah)?.length !== total)
    if (surahs.size !== 114) fail(`${file} has ${surahs.size} sūrahs, not 114`)
    else if (incomplete.length) fail(`${file} does not have every āyah of the sūrahs ${incomplete.map(([surah]) => surah).join(', ')}`)
    else ok(`${file}: version ${version}, complete, with every footnote in its place`)
  } catch (error) {
    fail(`${file}: ${error.message}`)
  }
}

if (failed) {
  console.error('\nQuran verification failed. Do not edit /content/quran or /content/translations by hand.')
  process.exit(1)
}
console.log('\nQuran verification passed.')
