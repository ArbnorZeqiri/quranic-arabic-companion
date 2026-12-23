#!/usr/bin/env node
// Verifies that the Quran text in /content/quran is byte-for-byte the verified
// source, and that the app's word-analysis data points at real words.
// Run: npm run verify:quran   (also runs in CI and before every build)
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let failed = false
const fail = (msg) => { console.error(`✗ ${msg}`); failed = true }
const ok = (msg) => console.log(`✓ ${msg}`)

// 1. Checksums: every sūrah file is listed, and every listed file is unchanged
const sums = new Map(
  readFileSync(join(root, 'content/quran/SHA256SUMS'), 'utf8')
    .trim()
    .split('\n')
    .map((line) => line.split(/\s+/))
    .map(([expected, file]) => [file, expected]),
)
const files = readdirSync(join(root, 'content/quran'))
  .filter((name) => !['README.md', 'SHA256SUMS'].includes(name))
  .map((name) => `content/quran/${name}`)
for (const file of files) if (!sums.has(file)) fail(`${file} has no recorded SHA-256`)
let unchanged = 0
for (const [file, expected] of sums) {
  if (!files.includes(file)) { fail(`${file} is recorded in SHA256SUMS but missing`); continue }
  const actual = createHash('sha256').update(readFileSync(join(root, file))).digest('hex')
  if (actual === expected) unchanged++
  else fail(`${file} has been modified (expected ${expected}, got ${actual})`)
}
if (unchanged === files.length) ok(`${unchanged} sūrah files match their recorded SHA-256`)

// 2. Structure: the number in the file name, and āyāt numbered 1, 2, 3… up to the total
const seen = new Set()
for (const file of files.filter((name) => sums.has(name))) {
  const { id, total_verses, verses } = JSON.parse(readFileSync(join(root, file), 'utf8'))
  if (!file.startsWith(`content/quran/${id}-`)) fail(`${file} contains sūrah ${id}`)
  if (seen.has(id)) fail(`sūrah ${id} is stored twice`)
  seen.add(id)
  if (verses.length !== total_verses || verses.some((verse, i) => verse.id !== i + 1 || !verse.text)) {
    fail(`${file} does not have āyāt 1 to ${total_verses}`)
  }
}
if (!failed) ok(`${seen.size} sūrahs have the right number and complete āyāt`)
const kahf = JSON.parse(readFileSync(join(root, 'content/quran/18-al-kahf.json'), 'utf8'))
if (kahf.id === 18 && kahf.verses.length === 110 && kahf.total_verses === 110) ok('Sūrat al-Kahf has 110 āyāt')
else fail('Sūrat al-Kahf does not have the expected 110 āyāt')

// 3. Word-analysis data must cover every word of the āyah, by index
const dataFiles = [{ file: 'apps/web/src/data/kahf-1.ts', ayah: 1 }]
for (const { file, ayah } of dataFiles) {
  const src = readFileSync(join(root, file), 'utf8')
  const tokens = [...src.matchAll(/token:\s*(\d+)/g)].map((m) => Number(m[1]))
  const words = kahf.verses[ayah - 1].text.split(' ')
  const expected = words.map((_, i) => i)
  if (JSON.stringify(tokens) === JSON.stringify(expected)) ok(`${file}: ${tokens.length} words, all mapped to āyah ${ayah}`)
  else fail(`${file}: tokens ${JSON.stringify(tokens)} do not match the ${words.length} words of āyah ${ayah}`)
}

if (failed) {
  console.error('\nQuran verification failed. Do not edit /content/quran by hand.')
  process.exit(1)
}
console.log('\nQuran verification passed.')
