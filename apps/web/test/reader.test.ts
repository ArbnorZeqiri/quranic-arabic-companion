// Renders the pages to HTML in Node, without a browser, and checks the result.
// Vite loads the components, so they run through the same setup as in the app.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import type { App as VueApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, type Router } from 'vue-router'
import { chapterPath, readerPages, referencePages, topicPath } from '../src/content/pages.ts'
import { glossary, topicGroups, topics } from '../src/content/reference.ts'
import type { Book, Chapter, QuranRef } from '../src/content/schema.ts'

const web = fileURLToPath(new URL('..', import.meta.url))
const generated = `${web}src/content/generated/`
const quran = fileURLToPath(new URL('../../../content/quran/', import.meta.url))

const readJson = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T
const books = readJson<Book[]>(`${generated}books.json`)
const book1 = books[0]!
const allPaths = ['/', ...[...readerPages(books), ...referencePages(topics)].map((page) => page.path)]

let vite: ViteDevServer
let createSsrApp: (typeof import('vue'))['createSSRApp']
let App: Parameters<(typeof import('vue'))['createSSRApp']>[0]
let createAppRouter: (history: ReturnType<typeof createMemoryHistory>) => Router

before(async () => {
  vite = await createServer({
    root: web,
    configFile: `${web}vite.config.ts`,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  createSsrApp = (await import('vue')).createSSRApp
  App = (await vite.ssrLoadModule('/src/App.vue')).default
  createAppRouter = (await vite.ssrLoadModule('/src/router.ts')).createAppRouter
})
after(() => vite.close())

async function open(path: string) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const app: VueApp = createSsrApp(App).use(router)
  const html = await renderToString(app)
  return { html, main: /<main[\s\S]*<\/main>/.exec(html)![0], route: router.currentRoute.value }
}

const visibleText = (html: string) =>
  html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '\n').replace(/&#39;/g, "'").replace(/&quot;/g, '"')

/** Every Quran reference in a chapter, in reading order. */
function references(node: unknown): QuranRef[] {
  if (Array.isArray(node)) return node.flatMap(references)
  if (typeof node !== 'object' || node === null) return []
  const { type, ref } = node as { type?: string; ref?: QuranRef }
  if (type === 'examples') {
    const { rows } = node as unknown as { rows: Record<string, unknown>[] }
    return rows.flatMap((row) => references([row.arabic, row.transliteration, row.english]))
  }
  const rest = Object.entries(node).filter(([key]) => key !== 'ref')
  return [...(ref ? [ref] : []), ...rest.flatMap(([, value]) => references(value))]
}

const surahs = new Map(
  readdirSync(quran)
    .filter((file) => /^\d+-.*\.json$/.test(file))
    .map((file) => [parseInt(file), readJson<{ verses: { id: number; text: string }[] }>(quran + file)]),
)

/** The words as they are stored, read here without the app's own code. */
function storedWords({ surah, ayah, words }: QuranRef): string {
  const text = surahs.get(surah)!.verses.find((verse) => verse.id === ayah)!.text
  return words ? text.split(' ').slice(words[0], words[1] + 1).join(' ') : text
}

// The app shows the three open tanween marks with newer codepoints (see lib/quran.ts).
const asStored = (text: string) =>
  text.replace(/\u08F0/g, '\u0657').replace(/\u08F1/g, '\u065E').replace(/\u08F2/g, '\u0656')

test('every chapter shows its title, sections, notice and links', async () => {
  for (const [i, summary] of book1.chapters.entries()) {
    const { main, route } = await open(`/books/1/${summary.id}`)
    assert.equal(route.name, 'chapter', summary.id)
    assert.match(main, /Written by AI, not checked by a teacher yet\./)
    for (const { id } of summary.sections) {
      assert.ok(main.includes(`href="/books/1/${summary.id}#${id}"`), `${summary.id}: link to ${id}`)
      assert.ok(main.includes(`<h2 id="${id}"`), `${summary.id}: heading ${id}`)
    }
    const [previous, next] = [book1.chapters[i - 1], book1.chapters[i + 1]]
    assert.equal(main.includes('rel="prev"'), Boolean(previous), summary.id)
    assert.equal(main.includes('rel="next"'), Boolean(next), summary.id)
    if (previous) assert.ok(main.includes(`href="/books/1/${previous.id}"`))
    if (next) assert.ok(main.includes(`href="/books/1/${next.id}"`))
  }
})

test('every Quran quote is exactly the stored text, and nothing else uses its font', async () => {
  for (const { id } of book1.chapters) {
    const chapter = readJson<Chapter>(`${generated}1/${id}.json`)
    const { main } = await open(`/books/1/${id}`)
    const shown = [...main.matchAll(/<span class="quran[^"]*"[^>]*>([^<]*)<\/span>/g)]
      .map((match) => match[1]!)
      .filter((text) => !text.startsWith('\u06DD')) // the sign with the number of the āyah
    assert.deepEqual(shown.map(asStored), references([chapter.opening, chapter.sections]).map(storedWords), id)
  }
})

test('no raw markup is left in the text', async () => {
  for (const path of allPaths) {
    const { main } = await open(path)
    const text = visibleText(main)
    const found = /\{q:|\*\*|:::|\bEX:|\bAYAH:|\bMEAN:|\|\||undefined|\[object|&lt;|NaN/.exec(text)
    assert.equal(found, null, `${path}: ${text.slice((found?.index ?? 0) - 40, (found?.index ?? 0) + 40)}`)
  }
})

/** Chapters of the books that the reader doesn't show yet. A link to one opens its book's page. */
const notInReader = new Set(
  books
    .flatMap((book) => book.chapters.map((chapter) => chapterPath(book.number, chapter.id)))
    .filter((path) => !allPaths.includes(path)),
)

test('every link inside the site leads to a page, and to a place on it', async () => {
  const pages = new Map<string, string>()
  const links = new Set<string>()
  for (const path of allPaths) {
    const { html } = await open(path)
    pages.set(path, html)
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"]*|#[^"]*)"/g)) {
      links.add(href!.startsWith('#') ? path + href : href!)
    }
  }
  assert.ok(links.size > 80, `only ${links.size} links found`)
  for (const link of links) {
    if (link.endsWith('.pdf')) {
      assert.ok(readFileSync(`${web}public${link}`).length > 0, link)
      continue
    }
    const [path, hash] = link.split('#')
    const page = pages.get(path || '/')
    if (!page && notInReader.has(path!)) {
      assert.equal((await open(link)).route.name, 'book', link)
      continue
    }
    assert.ok(page, `${link} is not a page`)
    if (hash) assert.ok(page.includes(` id="${hash}"`), `${link} has no such place`)
  }
})

/** All text in a part of a chapter, in reading order. */
function textOf(node: unknown): string {
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node !== 'object' || node === null) return ''
  return Object.entries(node)
    .filter(([key]) => !['type', 'id', 'kind'].includes(key))
    .map(([key, value]) => (key === 'ref' ? storedWords(value as QuranRef) : textOf(value)))
    .join('')
}

// The app shows the hamzah and ʿayn of Latin text as narrower signs (see lib/latin.ts).
const latinAsShown = (text: string) => text.replace(/\u02BE/g, '\u2019').replace(/\u02BF/g, '\u2018')
const squeeze = (text: string) => text.replace(/\s+/g, '')

test('every reference page shows its tables, where they come from and the chapters', async () => {
  for (const topic of topics) {
    const { main, route } = await open(topicPath(topic))
    assert.equal(route.name, 'topic', topic.id)
    assert.match(main, /Written by AI, not checked by a teacher yet\./)
    assert.equal(main.includes('type="search"'), topic.id === glossary.id, topic.id)
    assert.equal(main.match(/<h2/g)!.length, topic.tables.length, topic.id)

    const shown = squeeze(asStored(visibleText(main)))
    for (const { book, chapter, section, taughtIn } of topic.tables) {
      assert.ok(main.includes(`<h2 id="${section}"`), `${topic.id}: ${section}`)
      assert.ok(main.includes(`href="${chapterPath(book, chapter)}#${section}"`), `${topic.id}: ${section}`)
      for (const place of taughtIn) {
        assert.ok(main.includes(`href="${chapterPath(place.book, place.chapter)}"`), topic.id)
      }
      const { sections } = readJson<Chapter>(`${generated}${book}/${chapter}.json`)
      const text = squeeze(latinAsShown(textOf(sections.find(({ id }) => id === section)!.blocks)))
      assert.ok(text.length > 0 && shown.includes(text), `${topic.id}: ${section} is not shown in full`)
    }
  }
})

test('the list of reference tables links to every topic, and the header to the list', async () => {
  const { html, main } = await open('/reference')
  assert.match(html, /<nav[^>]*>[\s\S]*href="\/reference"[\s\S]*<\/nav>/)
  assert.match(main, /Written by AI, not checked by a teacher yet\./)
  for (const topic of topics) assert.ok(main.includes(`href="${topicPath(topic)}"`), topic.id)
  assert.equal(main.match(/<h2/g)!.length, topicGroups.length)
})

test('unknown addresses say so, and a book without a reader offers its PDF', async () => {
  for (const path of ['/books/1/99', '/books/7', '/books/01', '/books/x', '/books/1/3/4', '/nothing', '/reference/x']) {
    const { main, route } = await open(path)
    assert.equal(route.name, 'not-found', path)
    assert.equal(route.path, path)
    assert.match(main, /Page not found[\s\S]*href="\/books\/1"/)
  }
  const { main, route } = await open('/books/2/1')
  assert.equal(route.path, '/books/2')
  assert.match(main, /isn’t in the reader yet[\s\S]*href="\/books\/Book-2-Morphology\.pdf"/)
})
