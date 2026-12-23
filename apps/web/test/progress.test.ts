// What the app keeps in the browser: it must survive a blocked, a full and an unreadable storage.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, type Router } from 'vue-router'
import type { Book } from '../src/content/schema.ts'
import { parseProgress } from '../src/lib/progress.ts'
import { load, PREFIX, save, stored } from '../src/lib/storage.ts'

/** Stands in for the browser's storage, which Node doesn't have. */
class FakeStorage {
  items = new Map<string, string>()
  getItem(key: string) {
    return this.items.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.items.set(key, value)
  }
}

let storage: FakeStorage
function useStorage(get: () => unknown) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get })
}
beforeEach(() => {
  storage = new FakeStorage()
  useStorage(() => storage)
})

const parseNumber = (saved: unknown) => ({ n: typeof saved === 'object' && saved && 'n' in saved ? Number(saved.n) : 0 })

test('a change is saved, and the next visit and other tabs get it', () => {
  const here = stored('test', parseNumber)
  const otherTab = stored('test', parseNumber)
  here.change({ n: 5 })
  assert.equal(here.state.n, 5)
  assert.deepEqual([...storage.items], [[`${PREFIX}test`, '{"n":5}']])
  assert.equal(stored('test', parseNumber).state.n, 5)
  otherTab.reload()
  assert.equal(otherTab.state.n, 5)
})

test('without storage the app works with the defaults, and changes last until it is closed', () => {
  const blocked = () => {
    throw new Error('SecurityError')
  }
  const full = new FakeStorage()
  full.setItem = () => {
    throw new Error('QuotaExceededError')
  }
  for (const get of [blocked, () => undefined, () => null, () => full]) {
    useStorage(get)
    const { state, change } = stored('test', parseNumber)
    assert.equal(state.n, 0)
    change({ n: 5 })
    assert.equal(state.n, 5)
    save('test', { n: 6 })
    assert.equal(load('test'), null)
  }
})

test('saved rubbish and data of an older version give the defaults', () => {
  const empty = { places: [], read: [] }
  for (const text of ['', '{', 'undefined', 'null', '42', '"text"', '[]', '[1]', '{}', '{"places":{},"read":"1/3"}']) {
    storage.setItem(`${PREFIX}progress`, text)
    assert.deepEqual(parseProgress(load('progress')), empty, text)
  }
  const place = { book: 2, chapter: '3', block: 7 }
  const mixed = {
    places: [null, 'x', { book: '1', chapter: '1', block: 0 }, { book: 1, chapter: '2' }, place],
    read: [1, null, '1/3', {}],
    other: true,
  }
  assert.deepEqual(parseProgress(mixed), { places: [place], read: ['1/3'] })
})

// From here on: the pages of the app, rendered in Node as in reader.test.ts.
const web = fileURLToPath(new URL('..', import.meta.url))
const books = JSON.parse(readFileSync(`${web}src/content/generated/books.json`, 'utf8')) as Book[]

let vite: ViteDevServer
let App: Parameters<typeof createSSRApp>[0]
let createAppRouter: (history: ReturnType<typeof createMemoryHistory>) => Router
let progress: typeof import('../src/lib/progress.ts')

before(async () => {
  vite = await createServer({
    root: web,
    configFile: `${web}vite.config.ts`,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  App = (await vite.ssrLoadModule('/src/App.vue')).default
  createAppRouter = (await vite.ssrLoadModule('/src/router.ts')).createAppRouter
  // The app's own copy of the module. The one imported above has a state of its own.
  progress = (await vite.ssrLoadModule('/src/lib/progress.ts')) as typeof progress
})
after(() => vite.close())

async function open(path: string) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const html = await renderToString(createSSRApp(App).use(router))
  return html.replace(/<!--[\s\S]*?-->/g, '')
}

test('the landing page offers the last chapter, whichever book it is in', async () => {
  assert.doesNotMatch(await open('/'), /Continue reading/)
  for (const { number, chapters } of books) {
    for (const { id } of [chapters[0]!, chapters.at(-1)!]) {
      progress.rememberPlace({ book: number, chapter: id, block: 4 })
      const home = await open('/')
      assert.match(home, new RegExp(`href="/books/${number}/${id}#continue-reading"[^>]*>\\s*Continue reading: `))
    }
  }
  assert.equal(progress.progress.places.length, books.length, 'one place for each book')

  progress.rememberPlace({ book: 1, chapter: 'gone', block: 4 })
  assert.doesNotMatch(await open('/'), /Continue reading/)
})

test('a book offers its own last chapter, also after reading in another book', async () => {
  progress.rememberPlace({ book: 1, chapter: '3', block: 9 })
  progress.rememberPlace({ book: 2, chapter: '1', block: 2 })
  const page = await open('/books/1')
  assert.match(page, /href="\/books\/1\/3#continue-reading"/)
  assert.match(page, /Start from the beginning/)
})

test('opening a chapter again keeps the place in it until the reader moves on', () => {
  const place = () => progress.findPlace(1)
  progress.rememberPlace({ book: 1, chapter: '3', block: 9 })
  progress.rememberPlace({ book: 1, chapter: '3', block: 0 })
  assert.equal(place()?.block, 9)
  progress.rememberPlace({ book: 1, chapter: '3', block: 5 })
  assert.equal(place()?.block, 5)
  progress.rememberPlace({ book: 1, chapter: '4', block: 0 })
  assert.deepEqual({ ...place() }, { book: 1, chapter: '4', block: 0 })
})

test('the contents show in words which chapters are read, until the mark is removed', async () => {
  const marks = async () => (await open('/books/1')).match(/✓<\/span> Read/g)?.length ?? 0
  assert.equal(await marks(), 0)
  progress.markAsRead(1, '3', true)
  progress.markAsRead(1, '3', true)
  progress.markAsRead(1, 'introduction', true)
  progress.markAsRead(2, '4', true)
  assert.equal(await marks(), 2)
  assert.match(await open('/books/1/3'), /<input[^>]*checked[^>]*> I have read this chapter/)
  assert.match(await open('/books/1/4'), /<input(?![^>]*checked)[^>]*> I have read this chapter/)
  progress.markAsRead(1, '3', false)
  assert.equal(await marks(), 1)
})
