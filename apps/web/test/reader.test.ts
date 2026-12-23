// Renders the pages of the reader to HTML in Node, without a browser, and checks the result.
// Vite loads the components, so they run through the same setup as in the app.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import type { App as VueApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, type Router } from 'vue-router'
import { kahfRoots } from '../src/data/kahf-roots.ts'
import { allPages, plainText } from '../src/content/pages.ts'
import type { Block, Book, Chapter, Inline, KahfAyah, QuranRef } from '../src/content/schema.ts'

const web = fileURLToPath(new URL('..', import.meta.url))
const generated = `${web}src/content/generated/`
const quran = fileURLToPath(new URL('../../../content/quran/', import.meta.url))

const readJson = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T
const books = readJson<Book[]>(`${generated}books.json`)
const book1 = books[0]!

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
  for (const { path } of allPages(books)) {
    const { main } = await open(path)
    const text = visibleText(main)
    const found = /\{q:|\*\*|:::|\bEX:|\bAYAH:|\bMEAN:|\|\||undefined|\[object|&lt;|NaN/.exec(text)
    assert.equal(found, null, `${path}: ${text.slice((found?.index ?? 0) - 40, (found?.index ?? 0) + 40)}`)
  }
})

test('every link inside the site leads to a page, and to a place on it', async () => {
  const pages = new Map<string, string>()
  const links = new Set<string>()
  for (const path of ['/', ...allPages(books).map((page) => page.path)]) {
    const { html } = await open(path)
    pages.set(path, html)
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1])
    assert.equal(new Set(ids).size, ids.length, `${path} uses an id twice`)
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
    assert.ok(page, `${link} is not a page`)
    if (hash) assert.ok(page.includes(` id="${hash}"`), `${link} has no such place`)
  }
})

test('the page of an āyah shows its stored words, and the cards that the book gives them', async () => {
  const kahf = readJson<KahfAyah[]>(`${generated}kahf.json`)
  for (const { ayah, book, chapter: id, section, blocks, rows } of kahf) {
    const { main } = await open(`/kahf/${ayah}`)
    const words = storedWords({ surah: 18, ayah }).split(' ')
    const verse = /<section class="verse"[\s\S]*?<\/section>/.exec(main)![0]
    const hasCards = rows?.some((row) => row.length)
    const shown = hasCards
      ? [...verse.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((match) => match[1]!)
      : /<span class="quran" [^>]*>([^<]*)</.exec(verse)![1]!.split(' ')
    assert.deepEqual(shown.map(asStored), words, `18:${ayah}`)

    const chapter = readJson<Chapter>(`${generated}${book}/${id}.json`)
    const all = section ? chapter.sections.find((s) => s.id === section)!.blocks : chapter.opening
    const table = all.slice(...blocks).find((block) => block.type === 'table') as Extract<Block, { type: 'table' }>
    const cards = [...main.matchAll(/<article[^>]*><h3[^>]*>([\s\S]*?)<\/h3>/g)].map((match) => visibleText(match[1]!))
    const first = Math.min(...(rows ?? []).flat())
    const expected = (rows ?? []).flatMap((row, i) => (row.includes(first) ? [plainText(table.rows[i]![0]!)] : []))
    assert.deepEqual(cards.map((text) => text.trim()), expected, `cards of 18:${ayah}`)
    assert.ok(main.includes(`href="/books/${book}/${id}#ayah-18-${ayah}"`), `18:${ayah} links to its chapter`)
    assert.match(main, /Written by AI, not checked by a teacher yet\./)
  }
})

test('each root comes from the place in Book 2 that the data names', () => {
  const kahf = readJson<KahfAyah[]>(`${generated}kahf.json`)
  const cells = (blocks: Block[]) => blocks.flatMap((block) => (block.type === 'table' ? block.rows : []))
  for (const { ayah, label, root, family, chapter: id, section } of kahfRoots) {
    const { chapter, section: part, blocks } = kahf.find((place) => place.ayah === ayah)!
    const source = readJson<Chapter>(`${generated}1/${chapter}.json`)
    const explanation = source.sections.find((s) => s.id === part)!.blocks.slice(...blocks)
    const labels = cells(explanation).map((row) => plainText(row[0]!))
    assert.equal(labels.filter((text) => text === label).length, 1, `${label} is one row of 18:${ayah}`)

    const book2 = readJson<Chapter>(`${generated}2/${id}.json`)
    const place = section ? book2.sections.find((s) => s.id === section)!.blocks : book2.opening
    if (family) {
      const row = cells(place).map((r) => r.map((cell: Inline[]) => plainText(cell))).find((r) => r.includes(root))
      assert.ok(row?.includes(family), `Book 2 lists ${root} under Family ${family}`)
    } else {
      assert.ok(JSON.stringify(place).includes(root), `Book 2 names ${root} in ${id}#${section}`)
    }
  }
})

test('unknown addresses say so, and a book without a reader offers its PDF', async () => {
  for (const path of ['/books/1/99', '/books/7', '/books/01', '/books/x', '/books/1/3/4', '/kahf/0', '/kahf/111', '/kahf/x', '/nothing']) {
    const { main, route } = await open(path)
    assert.equal(route.name, 'not-found', path)
    assert.equal(route.path, path)
    assert.match(main, /Page not found[\s\S]*href="\/books\/1"/)
  }
  const { main, route } = await open('/books/2/1')
  assert.equal(route.path, '/books/2')
  assert.match(main, /isn’t in the reader yet[\s\S]*href="\/books\/Book-2-Morphology\.pdf"/)
})
