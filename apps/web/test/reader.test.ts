// Renders the pages to HTML in Node, without a browser, and checks the result.
// Vite loads the components, so they run through the same setup as in the app.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer, type InlineConfig, type ViteDevServer } from 'vite'
import type { App as VueApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory, type Router } from 'vue-router'
import { titlesIn } from '../src/content/titles.ts'
import { en } from '../src/messages/en.ts'
import { kahfRoots } from '../src/data/kahf-roots.ts'
import { chapterPath, plainText, topicPath } from '../src/content/pages.ts'
import { glossary, topicGroups, topics } from '../src/content/reference.ts'
import type { Block, Book, Chapter, Inline, KahfAyah, QuranRef, TranslatedAyah, Translation } from '../src/content/schema.ts'

const web = fileURLToPath(new URL('..', import.meta.url))
const generated = `${web}src/content/generated/en/`
const quran = fileURLToPath(new URL('../../../content/quran/', import.meta.url))

const readJson = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T
const books = readJson<Book[]>(`${generated}books.json`)
const allPaths = ['/', ...titlesIn(en).allPages(books, topics).map((page) => page.path)]
/** Every chapter of every book, with its text. */
const chapters = books.flatMap((book) =>
  book.chapters.map((summary) => ({
    book,
    summary,
    path: chapterPath(book.number, summary.id),
    chapter: readJson<Chapter>(`${generated}${book.number}/${summary.id}.json`),
  })),
)

const options: InlineConfig = {
  root: web,
  configFile: `${web}vite.config.ts`,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
}
let vite: ViteDevServer
let createSsrApp: (typeof import('vue'))['createSSRApp']
let App: Parameters<(typeof import('vue'))['createSSRApp']>[0]
let InlineText: typeof App
let createAppRouter: (history: ReturnType<typeof createMemoryHistory>) => Router
let latinForDisplay: (text: string) => string

before(async () => {
  // The deploy workflow sets another base, which the addresses in these tests don't have.
  vite = await createServer({ ...options, base: '/' })
  createSsrApp = (await import('vue')).createSSRApp
  App = (await vite.ssrLoadModule('/src/App.vue')).default
  InlineText = (await vite.ssrLoadModule('/src/components/reader/InlineText.vue')).default
  createAppRouter = (await vite.ssrLoadModule('/src/router.ts')).createAppRouter
  latinForDisplay = (await vite.ssrLoadModule('/src/lib/latin.ts')).latinForDisplay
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
    .map((file) => [parseInt(file), readJson<{ transliteration: string; verses: { id: number; text: string }[] }>(quran + file)]),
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

test('a link to a chapter or a book goes there and changes nothing in the text', async () => {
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
        // "Book 5" goes to the contents of that book, which are not among the chapters.
        const target = ids.get(href!) ?? /^\/books\/([1-6])$/.exec(href!)?.[1]
        assert.equal(/\d+$/.exec(text!)?.[0], target, `${path}: "${text}" goes to ${href}`)
        if (text!.includes('Chapter')) assert.ok(ids.has(href!), `${path}: "${text}" goes to ${href}`)
      }
      const withoutLinks = content.flatMap((node) => (isChapterLink(node) ? node.content : [node]))
      assert.equal(textOf(html), textOf(await render(withoutLinks)))
      count += links.length
    }
  }
  assert.ok(count > 120, `only ${count} links found`)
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

test('Arabic words next to each other are in one right-to-left element', async () => {
  // Two elements next to each other in an English text would be shown from left to right.
  let phrases = 0
  for (const { path } of chapters) {
    const { main } = await open(path)
    const english = main.replace(/<p class="big-arabic"[^>]*dir="rtl"[\s\S]*?<\/p>/g, '')
    const pieces = english.replace(/<!--[\s\S]*?-->|<\/?(strong|em)\b[^>]*>/g, '')
    const found = /<span[^>]*dir="rtl"[^>]*>[^<،؛]+<\/span>\s*<span[^>]*dir="rtl"[^>]*>(?![،؛]<)[^<]+/.exec(pieces)
    assert.equal(found, null, `${path}: ${found?.[0]}`)
    phrases += [...main.matchAll(/<span class="ar-inline"[^>]*>(?:(?!<\/span>)[\s\S])*<strong/g)].length
  }
  assert.ok(phrases >= 9, `only ${phrases} phrases with bold words`)
})

/** The text that a reader must see, in order. Written without the app's own components. */
function expectedText(node: Inline | Block | (Inline | Block)[] | Inline[][]): string {
  if (typeof node === 'string') return latinForDisplay(node)
  if (Array.isArray(node)) return node.map((part) => expectedText(part)).join('')
  switch (node.type) {
    case 'arabic':
      return node.text
    case 'quran':
      return storedWords(node.ref)
    case 'strong':
    case 'em':
    case 'phrase':
    case 'chapter-link':
    case 'paragraph':
    case 'heading':
      return expectedText(node.content)
    case 'list':
      return expectedText(node.items)
    case 'table':
      return expectedText([node.header, ...node.rows].flat())
    case 'examples':
      return node.rows.map((row) => expectedText([row.arabic, row.transliteration ?? [], row.english])).join('')
    case 'arabic-line':
      return expectedText([node.arabic, node.english ?? []])
    case 'box':
      return expectedText(node.title) + expectedText(node.blocks)
    case 'ayah': {
      const { surah, ayah, words } = node.ref
      const sign = words ? '' : `\u06DD${ayah.toLocaleString('ar-EG', { useGrouping: false })}`
      const { transliteration: name } = surahs.get(surah)!
      return `${storedWords(node.ref)}${sign}${expectedText(node.meaning)}${name}${surah}:${ayah}`
    }
  }
}

/** Spaces don't count: the tags between two pieces of text decide how far apart they are. */
const compact = (text: string) => text.replace(/\s+/g, '')
/** "&amp;" comes last, or "&amp;lt;" would be decoded twice. */
const decoded = (text: string) => text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')

test('a chapter shows all of its text, in order', async () => {
  for (const { path, chapter } of chapters) {
    const { main } = await open(path)
    const article = /<article[^>]*><p class="notice"[\s\S]*?<\/p>([\s\S]*)<\/article>/.exec(main)![1]!
    const shown = compact(asStored(decoded(visibleText(article))))
    const parts = [chapter.opening, ...chapter.sections.flatMap(({ title, blocks }) => [title, blocks])]
    const expected = compact(parts.map((part) => expectedText(part)).join(''))
    let same = 0
    while (same < expected.length && expected[same] === shown[same]) same++
    const start = Math.max(same - 40, 0) // a short message, because the texts are long
    assert.ok(shown === expected, `${path}: "${shown.slice(start, same + 20)}" must be "${expected.slice(start, same + 20)}"`)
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

test('every link inside the site leads to a page, and to a place on it', async () => {
  const pages = new Map<string, string>()
  const links = new Set<string>()
  for (const path of allPaths) {
    const { html } = await open(path)
    pages.set(path, html)
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1])
    assert.equal(new Set(ids).size, ids.length, `${path} uses an id twice`)
    for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"]*|#[^"]*)"/g)) {
      // The link to the same page in Albanian loads the app again, so this test can't open it.
      if (href!.startsWith('/sq/')) assert.equal(href, `/sq${path}`)
      else links.add(href!.startsWith('#') ? path + href : href!)
    }
  }
  assert.ok(links.size > 80, `only ${links.size} links found`)
  for (const link of links) {
    if (link.endsWith('.pdf')) {
      assert.ok(readFileSync(`${web}public${link}`).length > 0, link)
      continue
    }
    const [path, hash] = link.replace(/\?[^#]*/, '').split('#')
    const page = pages.get(path || '/')
    assert.ok(page, `${link} is not a page`)
    if (hash) assert.ok(page.includes(` id="${hash}"`), `${link} has no such place`)
  }
})

test('every reference page shows its tables, where they come from and the chapters', async () => {
  for (const topic of topics) {
    const { main, route } = await open(topicPath(topic))
    assert.equal(route.name, 'topic', topic.id)
    assert.match(main, /Written by AI, not checked by a teacher yet\./)
    assert.equal(main.includes('type="search"'), topic.id === glossary.id, topic.id)
    assert.equal(main.match(/<h2/g)!.length, topic.tables.length, topic.id)

    const shown = compact(asStored(decoded(visibleText(main))))
    for (const { book, chapter, section, taughtIn } of topic.tables) {
      assert.ok(main.includes(`<h2 id="${section}"`), `${topic.id}: ${section}`)
      assert.ok(main.includes(`href="${chapterPath(book, chapter)}#${section}"`), `${topic.id}: ${section}`)
      for (const place of taughtIn) {
        assert.ok(main.includes(`href="${chapterPath(place.book, place.chapter)}"`), topic.id)
      }
      const { sections } = readJson<Chapter>(`${generated}${book}/${chapter}.json`)
      const text = compact(expectedText(sections.find(({ id }) => id === section)!.blocks))
      assert.ok(text.length > 0 && shown.includes(text), `${topic.id}: ${section} is not shown in full`)
    }
  }
})

test('the page of an āyah shows its stored words, and the cards that the book gives them', async () => {
  const kahf = readJson<KahfAyah[]>(`${generated}../kahf.json`)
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

test('the page of an āyah shows the published translation unchanged, with its footnotes and source', async () => {
  const { ayat, publisher, version, url } = readJson<Translation>(`${generated}kahf-translation.json`)
  // Unlike `visibleText`, this puts nothing between the pieces, so an extra space would show.
  const shownText = (html: string) =>
    html.replace(/<!--[\s\S]*?-->|<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  const published = ({ text }: TranslatedAyah) =>
    text.map((piece) => (typeof piece === 'string' ? piece : `[${piece.note}]`)).join('')

  for (const translated of ayat) {
    const { ayah, notes } = translated
    const { main } = await open(`/kahf/${ayah}`)
    const text = /<p class="translated"[^>]*>([\s\S]*?)<\/p>/.exec(main)![1]!
    assert.equal(shownText(text), published(translated), `18:${ayah}`)

    const items = [...main.matchAll(/<li id="note-(\d+)"[^>]*>([\s\S]*?)<\/li>/g)]
    assert.deepEqual(
      items.map((item) => shownText(item[2]!).trim()),
      notes.map(({ number, text }) => `[${number}] ${text}`),
      `the footnotes of 18:${ayah}`,
    )
    for (const { number } of notes) {
      assert.ok(text.includes(`id="mark-${number}"`) && text.includes(`href="/kahf/${ayah}#note-${number}"`), `mark ${number}`)
      assert.ok(main.includes(`href="/kahf/${ayah}#mark-${number}"`), `footnote ${number} leads back to the text`)
    }

    const source = /<p class="source"[^>]*>([\s\S]*?)<\/p>/.exec(main)![1]!
    assert.equal(shownText(source).trim(), `Translation: ${publisher}, version ${version}, from QuranEnc.com`)
    assert.ok(source.includes(`href="${url}"`))
    assert.match(main, /AI wrote the book’s rendering and the analysis[\s\S]*It did not write the translation/)
  }
})

test('the landing page credits the translation that the app shows', async () => {
  const { publisher, version, url } = readJson<Translation>(`${generated}kahf-translation.json`)
  const { main } = await open('/')
  const credit = /<h3[^>]*>The translation<\/h3>[\s\S]*?<\/div>/.exec(main)![0].replace(/\s+/g, ' ')
  for (const part of [publisher, `version ${version}`, `href="${url}"`]) assert.ok(credit.includes(part), part)
})

test('the page of an āyah and the landing page name the reciter and the source of the recordings', async () => {
  for (const address of ['/kahf/1', '/kahf/110', '/']) {
    const { main } = await open(address)
    assert.match(visibleText(main), /Mishari Rashid al-‘Afasy/, address)
    assert.match(main, /<a href="https:\/\/quran\.foundation"[^>]*>Quran Foundation<\/a>/, address)
    // Not even its address is in the page, so the browser can't load it before someone wants to listen.
    assert.doesNotMatch(main, /\.mp3|<audio/, address)
  }
})

test('each root comes from the place in Book 2 that the data names', () => {
  const kahf = readJson<KahfAyah[]>(`${generated}../kahf.json`)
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

test('the list of reference tables links to every topic, and the header to the list', async () => {
  const { html, main } = await open('/reference')
  assert.match(html, /<nav[^>]*>[\s\S]*href="\/reference"[\s\S]*<\/nav>/)
  assert.match(main, /Written by AI, not checked by a teacher yet\./)
  for (const topic of topics) assert.ok(main.includes(`href="${topicPath(topic)}"`), topic.id)
  assert.equal(main.match(/<h2/g)!.length, topicGroups.length)
})

test('the address of a file contains the folder that the site is published in', async () => {
  const server = await createServer({ ...options, base: '/folder/' })
  try {
    const { publicUrl } = await server.ssrLoadModule('/src/lib/site.ts')
    assert.equal(publicUrl('books/a.pdf'), '/folder/books/a.pdf')
  } finally {
    await server.close()
  }
})

test('unknown addresses say so', async () => {
  for (const path of ['/books/1/99', '/books/2/11', '/books/7', '/books/01', '/books/x', '/books/1/3/4', '/kahf/0', '/kahf/111', '/kahf/x', '/reference/x', '/nothing']) {
    const { main, route } = await open(path)
    assert.equal(route.name, 'not-found', path)
    assert.equal(route.path, path)
    assert.match(main, /Page not found[\s\S]*href="\/books\/1"/)
  }
})
