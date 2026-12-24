// The privacy page makes promises. These tests fail when the code no longer keeps them.
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const web = fileURLToPath(new URL('../', import.meta.url))
const code = globSync(['src/**/*.{ts,vue,css}', 'offline/service-worker.js', 'index.html'], { cwd: web })
  .filter((file) => !file.includes('generated'))
  .map((file) => ({ file, text: readFileSync(web + file, 'utf8') }))
const page = readFileSync(`${web}src/pages/PrivacyPage.vue`, 'utf8').replace(/\s+/g, ' ')
const HINT = 'First change src/pages/PrivacyPage.vue and its date, then this test.'

/** Every match of the pattern's group, once, in order. */
function find(pattern: RegExp): string[] {
  return [...new Set(code.flatMap(({ text }) => [...text.matchAll(pattern)].map((match) => match[1]!)))].sort()
}

test('the page names everything that the app saves', () => {
  const names: Record<string, RegExp> = {
    cards: /how well you know each flashcard/,
    practice: /which drill questions you got right/,
    progress: /your place in each book, and the chapters you have marked as read/,
    settings: /your text sizes, and your choice of light or dark/,
    study: /your daily goal, how long you studied on the last day, and the days/,
  }
  assert.deepEqual(find(/\bstored\('([^']+)'/g), Object.keys(names), HINT)
  for (const [name, words] of Object.entries(names)) assert.match(page, words, name)
  assert.match(page, /a copy of the app/)
  assert.deepEqual(find(/(document\.cookie|cookieStore|sessionStorage|indexedDB)/g), [], HINT)
})

test('only the player and the service worker load something, and only the player from another server', () => {
  const places = (pattern: RegExp) => code.filter(({ text }) => pattern.test(text)).map(({ file }) => file.replaceAll('\\', '/'))
  assert.deepEqual(places(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/), ['offline/service-worker.js'], HINT)
  assert.deepEqual(places(/new (Audio|Image)\(|<(audio|video|iframe|img)\b/), ['src/lib/recitation.ts'], HINT)
  // An address outside a link: the recordings, and the names of formats such as SVG.
  const addresses = code.flatMap(({ text }) =>
    [...text.matchAll(/(href="|url\(['"]?|src="|['"`])(https?:\/\/[^\s'"`)]+)/g)].filter((match) => match[1] !== 'href="').map((match) => new URL(match[2]!).host),
  )
  assert.deepEqual([...new Set(addresses)].sort(), ['github.com', 'verses.quran.foundation'], HINT)
  assert.match(page, /contacts its server only when you press “Listen”/)
})
