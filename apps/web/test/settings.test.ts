// The reading settings, and the script in index.html that applies them before the app starts.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { parseSettings } from '../src/lib/settings.ts'
import { PREFIX } from '../src/lib/storage.ts'

const defaults = { theme: 'device', arabic: 'normal', english: 'normal' }

test('settings that are missing or unknown get the default, and the others stay', () => {
  for (const saved of [null, undefined, 42, 'dark', [], {}, { theme: 'blue', arabic: 3, english: null }]) {
    assert.deepEqual(parseSettings(saved), defaults)
  }
  assert.deepEqual(parseSettings({ theme: 'dark', arabic: 'huge', english: 'large', font: 'x' }), {
    theme: 'dark',
    arabic: 'normal',
    english: 'large',
  })
})

const script = /<script>([\s\S]*?)<\/script>/.exec(readFileSync(new URL('../index.html', import.meta.url), 'utf8'))![1]!

/** Runs the script with a stand-in for the browser, and returns what it changed. */
function runScript(getItem: (key: string) => string | null) {
  const root: { dataset: { theme?: string } } = { dataset: {} }
  const tag = { content: 'light dark' }
  const document = { documentElement: root, querySelector: () => tag }
  runInNewContext(script, { document, localStorage: { getItem } })
  return [root.dataset.theme, tag.content]
}

test('the script in index.html applies light or dark, and ignores everything else', () => {
  const saved = (text: string) => (key: string) => (key === `${PREFIX}settings` ? text : null)
  assert.deepEqual(runScript(saved('{"theme":"dark"}')), ['dark', 'dark'])
  assert.deepEqual(runScript(saved('{"theme":"light","arabic":"large"}')), ['light', 'light'])

  const untouched = [undefined, 'light dark']
  for (const text of ['{"theme":"device"}', '{"theme":"blue"}', '{"theme":1}', 'null', '[]', '{', '']) {
    assert.deepEqual(runScript(saved(text)), untouched, text)
  }
  assert.deepEqual(runScript(() => null), untouched)
  const blocked = () => {
    throw new Error('SecurityError')
  }
  assert.deepEqual(runScript(blocked), untouched)
})
