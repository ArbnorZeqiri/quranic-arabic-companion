// Asks QuranEnc whether a stored translation has a newer version. Run: npm run check:translations
// GitHub runs it once a month (.github/workflows/translations.yml). It is not part of the build,
// so a problem at QuranEnc can't block a merge or a deploy.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readTranslation } from './books/translation.ts'
import { checkVersions } from './books/translation-updates.ts'

const folder = join(import.meta.dirname, '../content/translations')
const stored = readdirSync(folder)
  .filter((name) => name.endsWith('.csv'))
  .map((name) => readTranslation(readFileSync(join(folder, name), 'utf8')))

for (const { isCurrent, message } of await checkVersions(stored)) {
  if (isCurrent) {
    console.log(`✓ ${message}`)
  } else {
    console.error(`✗ ${message}`)
    process.exitCode = 1
  }
}
