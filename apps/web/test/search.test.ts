// Runs searches in Node, without a browser, and renders the search page with their results.
// No āyah is written here: the tests name āyāt by number and read them from content/quran/.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import { renderToString } from 'vue/server-renderer'
import { createMemoryHistory } from 'vue-router'
import { findQuote, type QuranText } from '../../../scripts/books/quran.ts'
import type { SearchIndex } from '../src/content/search-index.ts'
import { mushafForms, normalise, rootLetters } from '../src/lib/normalise.ts'

const web = fileURLToPath(new URL('..', import.meta.url))
const content = fileURLToPath(new URL('../../../content/', import.meta.url))
const readJson = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T
const index = readJson<SearchIndex>(`${web}src/content/generated/search.json`)

const quran: QuranText = new Map()
for (const file of readdirSync(`${content}quran`).filter((name) => name.endsWith('.json'))) {
  const surah = readJson<{ id: number; verses: { text: string }[] }>(`${content}quran/${file}`)
  quran.set(surah.id, surah.verses.map((verse) => verse.text))
}
const wordsOf = (surah: number, ayah: number) => quran.get(surah)![ayah - 1]!.split(' ')

// The parts of src/lib/search.ts that the tests use. Vite loads the file, so TypeScript in
// this folder doesn't see its types.
interface Run {
  type: string
  parts: { text: string; marked: boolean }[]
  place: { surah: number; ayah: number }
  marked: number[]
}
interface Result {
  passage: { book: number; chapter?: string; anchor?: string; ayah?: number }
  show: () => { title: Run[]; excerpt: Run[] }
}
interface Search {
  loadQuotes: () => Promise<void>
  search: (text: string) => {
    roots: { letters: string; words: Result[]; mentions: Result[] }[]
    ayat: { ayah: number; marked: number[] }[]
    passages: Result[]
  }
}

let vite: ViteDevServer
let search: Search['search']
let open: (path: string) => Promise<string>

before(async () => {
  vite = await createServer({
    root: web,
    configFile: `${web}vite.config.ts`,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  // The search covers all six books, so its links are checked in all six.
  const { READABLE_BOOKS } = await vite.ssrLoadModule('/src/content/pages.ts')
  READABLE_BOOKS.splice(0, READABLE_BOOKS.length, 1, 2, 3, 4, 5, 6)

  const module = (await vite.ssrLoadModule('/src/lib/search.ts')) as Search
  await module.loadQuotes()
  search = module.search

  const { createSSRApp } = await import('vue')
  const App = (await vite.ssrLoadModule('/src/App.vue')).default
  const { createAppRouter } = await vite.ssrLoadModule('/src/router.ts')
  open = async (path) => {
    const router = createAppRouter(createMemoryHistory())
    await router.push(path)
    return /<main[\s\S]*<\/main>/.exec(await renderToString(createSSRApp(App).use(router)))![0]
  }
})
after(() => vite.close())

const textOf = (runs: Run[]) => runs.map((run) => run.parts?.map(({ text }) => text).join('') ?? '').join('')
const marksOf = (runs: Run[]) =>
  runs.flatMap((run) => run.parts?.filter(({ marked }) => marked).map(({ text }) => normalise(text)) ?? [])

test('capitals, vowel marks and signs on letters do not matter', () => {
  for (const [typed, written] of [
    ['irab', 'iʿrāb'],
    ["I'rab", 'iʿrāb'],
    ['idafah', 'iḍāfah'],
    ['MUDAF', 'muḍāf'],
    ['quran', 'Qurʾān'],
    ['كتاب', 'كِتَابٌ'],
    ['اكبر', 'أَكْبَرُ'],
    ['ايمان', 'إِيمَانٌ'],
    ['امن', 'آمَنَ'],
    ['هدي', 'هُدًى'],
    ['رحمه', 'رَحْمَةٌ'],
    ['كـــتاب', 'كتاب'],
    ['سماء', 'سَمَاءٌ'],
    ['سما', 'سَمَاءٌ'],
  ] as const) {
    assert.equal(normalise(typed), normalise(written), `${typed} = ${written}`)
  }
  assert.notEqual(normalise('كتب'), normalise('كِتَابٌ'))
})

test('a word of the muṣḥaf is found in standard spelling', () => {
  // The sources write each quote in standard spelling to locate it: 500 examples to check with.
  let count = 0
  for (const name of readdirSync(`${content}books`, { recursive: true, encoding: 'utf8' })) {
    if (!name.endsWith('.md')) continue
    const source = readFileSync(`${content}books/${name}`, 'utf8')
    for (const [, surah, ayah, letters] of source.matchAll(/\{q:(\d+):(\d+)\|([^}]+)\}/g)) {
      const { words } = findQuote(quran, Number(surah), Number(ayah), letters!)
      letters!.trim().split(/\s+/).forEach((typed, i) => {
        const word = wordsOf(Number(surah), Number(ayah))[words![0] + i]!
        assert.ok(mushafForms(word).includes(normalise(typed)), `${typed} in ${surah}:${ayah}`)
        count++
      })
    }
  }
  assert.ok(count > 1000, `only ${count} words checked`)
})

test('an āyah of al-Kahf is found with, without and by its own spelling', () => {
  const found = (text: string) => search(text).ayat.map(({ ayah }) => ayah)
  // Word 6 of 18:1 has a small alif where standard spelling has a letter.
  assert.ok(wordsOf(18, 1)[6]!.includes('\u0670'))
  for (const typed of ['كتاب', 'الكتاب', 'كِتَاب', wordsOf(18, 1)[6]!]) {
    assert.ok(found(typed).includes(1) && found(typed).includes(49), typed)
  }
  assert.deepEqual(search('الكتاب').ayat.find(({ ayah }) => ayah === 1)!.marked, [6])
  // Every āyah is found by its own words, as someone would paste them.
  for (let ayah = 1; ayah <= 110; ayah++) {
    assert.ok(found(wordsOf(18, ayah).join(' ')).includes(ayah), `18:${ayah}`)
  }
  assert.deepEqual(found('noun'), [])
})

test('a quoted āyah of another sūrah is found in standard spelling', () => {
  // Word 1 of 2:2 is the same word with a small alif, and Book 1 quotes this āyah.
  assert.ok(wordsOf(2, 2)[1]!.includes('\u0670'))
  const quotes = search('كتاب').passages.flatMap((result) => result.show().excerpt.filter(({ type }) => type === 'quran'))
  assert.ok(quotes.some(({ place, marked }) => place.surah === 2 && place.ayah === 2 && marked.length === 1))
})

test('titles come before text, and whole words before parts of words', () => {
  const { passages } = search('noun')
  const titleHas = (result: Result, pattern: RegExp) => pattern.test(textOf(result.show().title))
  const kinds = passages.map((result) => {
    if (titleHas(result, /\bnoun\b/i)) return 0
    if (titleHas(result, /\bnoun/i)) return 1
    if (/\bnoun/i.test(textOf(result.show().excerpt))) return 2
    return titleHas(result, /noun/i) ? 3 : 4
  })
  assert.deepEqual(kinds, kinds.toSorted())
  assert.deepEqual([...new Set(kinds)], [0, 1, 2, 3, 4])

  // Inside the text: "of" as a word comes before words that only begin with it.
  const marks = search('past').passages.filter((result) => !titleHas(result, /past/i)).map((r) => marksOf(r.show().excerpt)[0])
  assert.ok(marks.lastIndexOf('past') < (marks.findIndex((mark) => mark !== 'past') + 1 || Infinity))
})

test('every word of the query must be there, and a phrase comes first', () => {
  const { passages } = search('verbal noun')
  assert.match(textOf(passages[0]!.show().title), /verbal noun/i)
  for (const result of passages) {
    const { title, excerpt } = result.show()
    const marks = [...marksOf(title), ...marksOf(excerpt)].join(' ')
    assert.match(marks, /verbal/)
    assert.match(marks, /noun/)
  }
})

test('a root finds exactly the words that the books give it', () => {
  for (const { letters, places } of index.roots) {
    const expected = places.filter(({ words }) => words.length).map(({ words }) => words.join('، '))
    const { roots, ayat, passages } = search(letters)
    const root = roots.find((root) => root.letters === letters)!
    assert.deepEqual(root.words.map((result) => textOf(result.show().title)), expected, letters)
    assert.equal(root.words.length + root.mentions.length, places.length, letters)
    // Written letter by letter, it is only a root, not letters to find in other words.
    assert.deepEqual([ayat, passages], [[], []], letters)
    // Two roots must not count as one because their letters look alike.
    assert.equal(roots.length, 1, `${letters}: ${roots.map((root) => root.letters).join()}`)
    for (const { show } of root.words) assert.ok(marksOf(show().excerpt).length > 0, letters)
  }
})

test('a root can be written in several ways', () => {
  const words = (text: string) => search(text).roots.flatMap(({ words }) => words.map((result) => textOf(result.show().title)))
  assert.equal(words('ك ت ب').length, 7)
  for (const typed of ['ك-ت-ب', 'كتب', 'كَتَبَ', 'ك، ت، ب']) assert.deepEqual(words(typed), words('ك ت ب'), typed)
  assert.deepEqual(words('ا م ن'), words('أ م ن'))
  assert.ok(search('كتب').passages.length > 0) // without spaces, it can also be a word
  for (const typed of ['في بيت', 'كتابه', 'رحمة', 'ك', 'root', '']) assert.equal(rootLetters(typed), undefined, typed)
  // This word has no root of its own in the books, and the search doesn't work one out.
  assert.deepEqual(search('قال').roots, [])
})

test('a mark is always a whole word, and marking changes no text', () => {
  const texts = new Set(index.passages.flatMap(({ texts }) => texts.map((text) => text.filter((p) => typeof p === 'string').join(''))))
  for (const typed of ['كتاب', 'قال', 'irab', 'noun', 'verb', 'ق و ل', 'الله']) {
    const { roots, passages } = search(typed)
    for (const result of [...roots.flatMap(({ words, mentions }) => [...words, ...mentions]), ...passages]) {
      const { excerpt } = result.show()
      const strings = excerpt.filter(({ type }) => type !== 'quran')
      for (const { parts } of strings) {
        parts.forEach(({ text, marked }, i) => {
          if (!marked) return
          assert.match(text, /^[\p{L}\p{M}\p{N}'’‘ ]+$/u)
          const [before, after] = [parts[i - 1]?.text.at(-1) ?? ' ', parts[i + 1]?.text[0] ?? ' ']
          assert.doesNotMatch(before + after, /[\p{L}\p{M}]/u, `${before}[${text}]${after}`)
        })
      }
      // The reader shows ʾ and ʿ as ’ and ‘, and so does the search.
      const shown = textOf(strings).replace(/^… | …$/g, '')
      const isPart = [...texts].some((text) => text.replace(/ʾ/g, '’').replace(/ʿ/g, '‘').includes(shown))
      assert.ok(isPart, `${typed}: ${shown}`)
    }
  }
})

test('the page shows the exact text of an āyah, with whole words marked', async () => {
  const main = await open(`/search?q=${encodeURIComponent('كتاب')}`)
  const asStored = (text: string) =>
    text.replace(/\u08F0/g, '\u0657').replace(/\u08F1/g, '\u065E').replace(/\u08F2/g, '\u0656')
  const shown = [...main.matchAll(/href="\/kahf\/(\d+)"[^>]*>Al-Kahf[\s\S]*?<span class="quran"[^>]*>([\s\S]*?)<\/span>/g)]
  assert.deepEqual(shown.map(([, ayah]) => Number(ayah)).sort((a, b) => a - b), [1, 27, 49])
  for (const [, ayah, html] of shown) {
    const plain = html!.replace(/<!--.*?-->/g, '')
    assert.equal(asStored(plain.replace(/<\/?mark>/g, '')), wordsOf(18, Number(ayah)).join(' '))
    assert.match(plain, /<mark>/)
    assert.doesNotMatch(plain, /[^ ]<mark>|<\/mark>[^ ]/)
  }
  assert.match(main, /Written by AI, not checked by a teacher yet\./)
  assert.ok(main.indexOf('Arabic in the books') > main.indexOf('Āyāt of Sūrat al-Kahf'))
})

test('the page explains itself when it has nothing to show', async () => {
  const examples = /href="\/search\?q=mudaf"[\s\S]*href="\/search\?q=%D9%83/
  assert.match(await open('/search'), examples)
  const nothing = await open('/search?q=xyzzy')
  assert.match(nothing, /No results/)
  assert.match(nothing, examples)
  assert.match(await open('/search?q=x'), /at least two letters/)
  // three letters that no book calls a root
  assert.match(await open(`/search?q=${encodeURIComponent('ظ غ ض')}`), /don’t say that any word has this root/)
})

test('every result leads to a page of a book, and to a place on it', async () => {
  const addresses = new Map<string, Set<string>>()
  for (const { book, chapter, anchor } of index.passages) {
    const path = `/books/${book}${chapter ? `/${chapter}` : ''}`
    const anchors = addresses.get(path) ?? new Set()
    addresses.set(path, anchor ? anchors.add(anchor) : anchors)
  }
  assert.equal(addresses.size, 76) // six books and their 70 chapters
  for (const [path, anchors] of addresses) {
    const main = await open(path)
    assert.doesNotMatch(main, /Page not found/, path)
    for (const anchor of anchors) assert.ok(main.includes(` id="${anchor}"`), `${path}#${anchor}`)
  }
})
