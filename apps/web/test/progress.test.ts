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
import { load, PREFIX, save, saving, stored } from '../src/lib/storage.ts'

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
const blocked = () => {
  throw new Error('SecurityError')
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
  const full = new FakeStorage()
  full.setItem = () => {
    throw new Error('QuotaExceededError')
  }
  for (const get of [blocked, () => undefined, () => null, () => full]) {
    useStorage(get)
    const { state, change, reload } = stored('test', parseNumber)
    assert.equal(state.n, 0)
    change({ n: 5 })
    // Coming back to the page reads the storage again. That must not lose the change.
    reload()
    assert.equal(state.n, 5)
    assert.equal(load('test'), null)
    assert.equal(saving.works, false)
  }
  useStorage(() => storage)
  save('test', { n: 6 })
  assert.equal(saving.works, true)
})

test('in a full storage, a change that did not fit stays, also when a smaller one fits', () => {
  const big = stored('big', parseNumber)
  const small = stored('small', parseNumber)
  storage.setItem = (key, value) => {
    if (key === `${PREFIX}big`) throw new Error('QuotaExceededError')
    storage.items.set(key, value)
  }
  big.change({ n: 40 })
  small.change({ n: 1 })
  big.reload()
  assert.equal(big.state.n, 40)
})

test('saved rubbish and data of an older version give the defaults', () => {
  const empty = { places: [], read: [] }
  for (const text of ['', '{', 'undefined', 'null', '42', '"text"', '[]', '[1]', '{}', '{"places":{},"read":"1/3"}']) {
    storage.setItem(`${PREFIX}progress`, text)
    assert.deepEqual(parseProgress(load('progress')), empty, text)
  }
  const place = { book: 2, chapter: '3', section: 'x', block: 7 }
  const mixed = {
    places: [null, 'x', { book: '1', chapter: '1', block: 0 }, { book: 1, chapter: '2' }, { ...place, section: 5 }, place],
    read: [1, null, '1/3', {}],
    other: true,
  }
  assert.deepEqual(parseProgress(mixed), { places: [place], read: ['1/3'] })
})

// From here on: the pages of the app, rendered in Node as in reader.test.ts.
const web = fileURLToPath(new URL('..', import.meta.url))
const books = JSON.parse(readFileSync(`${web}src/content/generated/en/books.json`, 'utf8')) as Book[]

let vite: ViteDevServer
let App: Parameters<typeof createSSRApp>[0]
let createAppRouter: (history: ReturnType<typeof createMemoryHistory>) => Router
let progress: typeof import('../src/lib/progress.ts')
let appStorage: typeof import('../src/lib/storage.ts')

before(async () => {
  vite = await createServer({
    root: web,
    configFile: `${web}vite.config.ts`,
    base: '/', // also when BASE_PATH is set, as it is for GitHub Pages
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  App = (await vite.ssrLoadModule('/src/App.vue')).default
  createAppRouter = (await vite.ssrLoadModule('/src/router.ts')).createAppRouter
  // The app's own copy of the module. The one imported above has a state of its own.
  progress = (await vite.ssrLoadModule('/src/lib/progress.ts')) as typeof progress
  appStorage = (await vite.ssrLoadModule('/src/lib/storage.ts')) as typeof appStorage
})
after(() => vite.close())

async function open(path: string) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const html = await renderToString(createSSRApp(App).use(router))
  return html.replace(/<!--[\s\S]*?-->/g, '')
}

/** The visible text of a page, with single spaces. */
const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

test('a first visit offers Book 1 and shows no progress', async () => {
  progress.resetProgress()
  const home = await open('/')
  assert.match(home, /href="\/books\/1"[^>]*>Read Book 1</)
  for (const page of [home, await open('/books/1')]) {
    assert.doesNotMatch(page, /Continue reading|Your progress (stays|isn)/)
  }
})

test('the landing page offers the last chapter, whichever book it is in', async () => {
  for (const { number, chapters } of books) {
    for (const { id } of [chapters[0]!, chapters.at(-1)!]) {
      progress.rememberPlace({ book: number, chapter: id, block: 4 })
      const home = await open('/')
      assert.ok(home.includes(`href="/books/${number}/${id}#continue-reading"`), `${number}/${id}`)
      assert.match(textOf(home), new RegExp(`Continue reading: Book ${number}\\b`))
      assert.match(textOf(home), /Your progress stays on this device\. Reset progress/)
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

test('the link to continue names the book, the chapter and the section', async () => {
  const chapter = books[0]!.chapters.find(({ id }) => id === '1')!
  const section = chapter.sections[1]!
  progress.rememberPlace({ book: 1, chapter: '1', section: section.id, block: 12 })
  const title = `Continue reading: Book 1, Chapter 1 ${chapter.title.join('')} Section: `
  for (const path of ['/', '/books/1']) assert.ok(textOf(await open(path)).includes(title), path)

  // A section that an edit has removed is left out, and the chapter still opens.
  progress.rememberPlace({ book: 1, chapter: '1', section: 'gone', block: 13 })
  assert.doesNotMatch(await open('/'), /Section:/)
})

test('a browser that saves nothing still shows the pages, and they say so', async () => {
  useStorage(blocked)
  progress.rememberPlace({ book: 1, chapter: '2', block: 3 })
  assert.equal(appStorage.saving.works, false)
  for (const path of ['/', '/books/1', '/books/1/2']) {
    const text = textOf(await open(path))
    assert.match(text, /Your progress isn’t saved, because this browser doesn’t let the app store it\./, path)
    assert.doesNotMatch(text, /stays on this device/, path)
  }
  useStorage(() => storage)
  progress.rememberPlace({ book: 1, chapter: '2', block: 4 })
  assert.match(await open('/'), /stays on this device/)
})

test('a reset removes the places and the marks, here and in the storage', async () => {
  progress.rememberPlace({ book: 3, chapter: '2', block: 1 })
  progress.markAsRead(3, '2', true)
  progress.resetProgress()
  assert.deepEqual(parseProgress(load('progress')), { places: [], read: [] })
  assert.doesNotMatch(await open('/'), /Continue reading/)
  assert.doesNotMatch(await open('/books/3'), /✓/)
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
