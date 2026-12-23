#!/usr/bin/env node
// Verifies that the Quran text in /content/quran is byte-for-byte the verified
// source, and that the app's word-analysis data points at real words.
// Run: npm run verify:quran   (also runs in CI and before every build)
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let failed = false
const fail = (msg) => { console.error(`✗ ${msg}`); failed = true }
const ok = (msg) => console.log(`✓ ${msg}`)

// 1. Checksums
const sums = readFileSync(join(root, 'content/quran/SHA256SUMS'), 'utf8').trim().split('\n')
for (const line of sums) {
  const [expected, file] = line.split(/\s+/)
  const actual = createHash('sha256').update(readFileSync(join(root, file))).digest('hex')
  if (actual === expected) ok(`${file} matches its recorded SHA-256`)
  else fail(`${file} has been modified (expected ${expected}, got ${actual})`)
}

// 2. Structure of al-Kahf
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
