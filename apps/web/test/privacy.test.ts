// The privacy page makes promises. These tests fail when the code no longer keeps them.
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseSchedule } from '../src/lib/card-schedule.ts'
import { parseStudy } from '../src/lib/daily-goal.ts'
import { parseResults } from '../src/lib/practice-results.ts'
import { parseProgress } from '../src/lib/progress.ts'
import { parseSettings } from '../src/lib/settings.ts'
import { en } from '../src/messages/en.ts'

const web = fileURLToPath(new URL('../', import.meta.url))
const code = globSync(['src/**/*.{ts,js,vue,css}', 'offline/service-worker.js', 'index.html', 'public/*.webmanifest'], { cwd: web })
  .filter((file) => !file.includes('generated'))
  .map((file) => ({ file, text: readFileSync(web + file, 'utf8') }))
const page = JSON.stringify(en.privacyPage)
const HINT = 'First change `privacyPage` in src/messages/ and the date in PrivacyPage.vue, then this test.'

const places = (pattern: RegExp) => code.filter(({ text }) => pattern.test(text)).map(({ file }) => file.replaceAll('\\', '/')).sort()

/** Every match of the pattern's group, once, in order. */
function find(pattern: RegExp): string[] {
  return [...new Set(code.flatMap(({ text }) => [...text.matchAll(pattern)].map((match) => match[1]!)))].sort()
}

test('the page names everything that the app saves', () => {
  const names: Record<string, RegExp> = {
    cards: /how well you know each flashcard, when you first and last saw it, and when it comes back/,
    practice: /which drill questions you got right or wrong/,
    progress: /your place in each book, and the chapters you have marked as read/,
    settings: /your text sizes, your choice of light or dark, and the language you chose/,
    study: /your daily goal, when you last studied and for how long on that day, and the days on which you reached the goal/,
  }
  assert.deepEqual(find(/\bstored(?:<[^(]*>)?\(\s*['"`]([^'"`]+)/g), Object.keys(names), HINT)
  // The header saves the language. Nothing else may use the storage, whatever the name is written like.
  assert.deepEqual(places(/import \{[^}]*\b(stored|save)\b[^}]*\} from '[^']*\/storage/), ['src/components/SiteHeader.vue', ...['card-schedule', 'daily-goal', 'practice-results', 'progress', 'settings'].map((name) => `src/lib/${name}.ts`)], HINT)
  assert.deepEqual(places(/\blocalStorage\./), ['index.html', 'src/lib/storage.ts'], HINT)
  assert.deepEqual(places(/\bcaches\./), ['offline/service-worker.js'], HINT)
  const fields = [parseProgress, parseResults, parseStudy, parseSettings].map((parse) => Object.keys(parse(undefined)).join(' '))
  assert.deepEqual(fields, ['places read', 'right wrong', 'goal day seconds last reached', 'theme arabic english'], HINT)
  const card = { stability: 1, difficulty: 1, due: 1, last: 1, first: 1, step: 0, relearning: true, other: 1 }
  const saved = Object.keys(parseSchedule({ cards: { card } }).cards.card!)
  assert.deepEqual(saved, ['stability', 'difficulty', 'due', 'last', 'first', 'step', 'relearning'], HINT)
  for (const [name, words] of Object.entries(names)) assert.match(page, words, name)
  assert.match(page, /a copy of the app/)
  assert.deepEqual(find(/(document\.cookie|cookieStore|sessionStorage|indexedDB)/g), [], HINT)
})

test('the page shows every part of its text', () => {
  // The other tests read the messages, so a part that the page leaves out would go unnoticed. The
  // Albanian text has the same parts as the English one: see messages.test.ts.
  const template = readFileSync(`${web}src/pages/PrivacyPage.vue`, 'utf8')
  for (const key of Object.keys(en.privacyPage)) assert.match(template, new RegExp(`\\bt\\.${key}\\b`), `PrivacyPage.vue doesn't show "${key}"`)
})

test('only the player and the service worker load something, and only the player from another server', () => {
  assert.deepEqual(places(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/), ['offline/service-worker.js'], HINT)
  assert.deepEqual(places(/new (Audio|Image)\(|<(audio|video|iframe)\b/), ['src/lib/recitation.ts'], HINT)
  // Every address except those of links (`<a href>`) and the name of the SVG format.
  const addresses = code.flatMap(({ file, text }) =>
    [...text.replace(/<a\s[^>]*>|xmlns="[^"]*"/g, '').matchAll(/["'`(]\s*(?:https?:)?\/\/([\w-]+(?:\.[\w-]+)+)/g)].map((match) => `${file.replaceAll('\\', '/')} ${match[1]}`),
  )
  assert.deepEqual(addresses.sort(), ['src/lib/recitation.ts verses.quran.foundation', 'src/lib/site.ts github.com'], HINT)
  assert.match(page, /contacts its server only when you press “Listen”/)
})

test('other requests do not name the page, because the address of a search holds its words', () => {
  assert.match(readFileSync(`${web}index.html`, 'utf8'), /<meta name="referrer" content="strict-origin" \/>/)
})
