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
import { chapterPath, readerPages } from '../src/content/pages.ts'
import type { Book, Chapter, Inline, QuranRef } from '../src/content/schema.ts'

const web = fileURLToPath(new URL('..', import.meta.url))
const generated = `${web}src/content/generated/`
const quran = fileURLToPath(new URL('../../../content/quran/', import.meta.url))

const readJson = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T
const books = readJson<Book[]>(`${generated}books.json`)
/** Every chapter of every book, with its text. */
const chapters = books.flatMap((book) =>
  book.chapters.map((summary) => ({
    book,
    summary,
    path: chapterPath(book.number, summary.id),
    chapter: readJson<Chapter>(`${generated}${book.number}/${summary.id}.json`),
  })),
)

let vite: ViteDevServer
let createSsrApp: (typeof import('vue'))['createSSRApp']
let App: Parameters<(typeof import('vue'))['createSSRApp']>[0]
let InlineText: typeof App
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
  InlineText = (await vite.ssrLoadModule('/src/components/reader/InlineText.vue')).default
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
  assert.equal(books.length, 6)
  for (const { book, summary, path } of chapters) {
    const { main, route } = await open(path)
    assert.equal(route.name, 'chapter', path)
    assert.match(main, /Written by AI, not checked by a teacher yet\./)
    assert.equal(main.includes('In this chapter'), summary.sections.length > 0, path)
    for (const { id } of summary.sections) {
      assert.ok(main.includes(`href="${path}#${id}"`), `${path}: link to ${id}`)
      assert.ok(main.includes(`<h2 id="${id}"`), `${path}: heading ${id}`)
    }

    const pager = /<nav class="pager"[\s\S]*?<\/nav>/.exec(main)![0]
    const links = [...pager.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)
    const i = book.chapters.indexOf(summary)
    const [previous, next] = [book.chapters[i - 1], book.chapters[i + 1]]
    // The last chapter leads to the next book, and the last book back to its own contents.
    const after = next ? chapterPath(book.number, next.id) : `/books/${Math.min(book.number + 1, 6)}`
    assert.deepEqual(links, [...(previous ? [chapterPath(book.number, previous.id)] : []), after], path)
  }
})

test('the page of every book links to its chapters and its PDF', async () => {
  for (const book of books) {
    const { main } = await open(`/books/${book.number}`)
    assert.ok(main.includes(`href="/books/${book.pdf}"`), book.pdf)
    const paths = book.chapters.map(({ id }) => chapterPath(book.number, id))
    assert.match(main, new RegExp(`href="${paths[0]}"[^>]*>\\s*Start reading`))
    const contents = [...main.matchAll(/<li[^>]*>[\s\S]*?href="([^"]*)"/g)].map(([, href]) => href)
    assert.deepEqual(contents, paths)
  }
})

type ChapterLink = Extract<Inline, { type: 'chapter-link' }>
const isChapterLink = (node: Inline): node is ChapterLink => typeof node === 'object' && node.type === 'chapter-link'

/** Every piece of running text that has a chapter link directly in it. */
function linkedTexts(node: unknown): Inline[][] {
  if (typeof node !== 'object' || node === null) return []
  const isLinked = Array.isArray(node) && node.some(isChapterLink)
  return [...(isLinked ? [node as Inline[]] : []), ...Object.values(node).flatMap(linkedTexts)]
}

test('a link to a chapter goes to that chapter and changes nothing in the text', async () => {
  const router = createAppRouter(createMemoryHistory())
  const render = async (content: Inline[]) => {
    const html = await renderToString(createSsrApp(InlineText, { content }).use(router))
    return html.replace(/<!--[\s\S]*?-->/g, '')
  }
  const textOf = (html: string) => html.replace(/<[^>]*>/g, '')
  const ids = new Map(chapters.map(({ path, summary }) => [path, summary.id]))
  let count = 0

  for (const { path, chapter } of chapters) {
    for (const content of linkedTexts([chapter.opening, chapter.sections])) {
      const html = await render(content)
      const links = [...html.matchAll(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g)]
      assert.equal(links.length, content.filter(isChapterLink).length)
      for (const [, href, text] of links) {
        assert.notEqual(href, path, `${path} links to itself`)
        // "Chapter 3" goes to the page whose address ends in 3, and "Chapters 4–5" to 4 and 5.
        assert.equal(/\d+$/.exec(text!)?.[0], ids.get(href!), `${path}: "${text}" goes to ${href}`)
      }
      const withoutLinks = content.flatMap((node) => (isChapterLink(node) ? node.content : [node]))
      assert.equal(textOf(html), textOf(await render(withoutLinks)))
      count += links.length
    }
  }
  assert.ok(count > 40, `only ${count} links found`)
})

test('every Quran quote is exactly the stored text, and nothing else uses its font', async () => {
  for (const { path, chapter } of chapters) {
    const { main } = await open(path)
    const shown = [...main.matchAll(/<span class="quran[^"]*"[^>]*>([^<]*)<\/span>/g)]
      .map((match) => match[1]!)
      .filter((text) => !text.startsWith('\u06DD')) // the sign with the number of the āyah
    assert.deepEqual(shown.map(asStored), references([chapter.opening, chapter.sections]).map(storedWords), path)
  }
})

test('a large Arabic line runs from right to left, unless it has English words in it', async () => {
  const found = { rtl: 0, ltr: 0 }
  for (const { path } of chapters) {
    const { main } = await open(path)
    for (const [, attributes, line] of main.matchAll(/<p class="big-arabic"([^>]*)>([\s\S]*?)<\/p>/g)) {
      const direction = attributes!.includes('dir="rtl"') ? 'rtl' : 'ltr'
      assert.equal(direction, /[a-z]/i.test(visibleText(line!)) ? 'ltr' : 'rtl', `${path}: ${visibleText(line!)}`)
      found[direction]++
    }
  }
  assert.ok(found.rtl > 10 && found.ltr > 0, JSON.stringify(found))
})

test('no raw markup is left in the text', async () => {
  for (const { path } of readerPages(books)) {
    const { main } = await open(path)
    const text = visibleText(main)
    const found = /\{q:|\*\*|:::|\bEX:|\bAYAH:|\bMEAN:|\|\||undefined|\[object|&lt;|NaN/.exec(text)
    assert.equal(found, null, `${path}: ${text.slice((found?.index ?? 0) - 40, (found?.index ?? 0) + 40)}`)
  }
})

test('every link inside the site leads to a page, and to a place on it', async () => {
  const pages = new Map<string, string>()
  const links = new Set<string>()
  for (const path of ['/', ...readerPages(books).map((page) => page.path)]) {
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
    assert.ok(page, `${link} is not a page`)
    if (hash) assert.ok(page.includes(` id="${hash}"`), `${link} has no such place`)
  }
})

test('unknown addresses say so', async () => {
  for (const path of ['/books/1/99', '/books/2/11', '/books/7', '/books/01', '/books/x', '/books/1/3/4', '/nothing']) {
    const { main, route } = await open(path)
    assert.equal(route.name, 'not-found', path)
    assert.equal(route.path, path)
    assert.match(main, /Page not found[\s\S]*href="\/books\/1"/)
  }
})
