import { shallowReactive } from 'vue'
import { splitArabic } from '@/content/arabic'
import { KAHF_AYAH_COUNT } from '@/content/pages'
import type { QuranRef } from '@/content/schema'
import type { Passage, RootPlace, SearchIndex, SearchText, StatedRoot } from '@/content/search-index'
import { language } from '@/lib/language'
import { latinForDisplay } from '@/lib/latin'
import { mushafForms, normalise, rootLetters } from '@/lib/normalise'
import { getQuote, getWords, loadSurahs } from '@/lib/quran'

/*
 * How it works: every text is split into words, and every word is reduced to the letters that
 * matter (see normalise.ts). That happens once, after loading. A search then goes through all
 * the words, which takes a few milliseconds, so there is no need for a cleverer index.
 */

const AL_KAHF = 18

// ---------------------------------------------------------------- words

/** split() with this pattern puts the words at the odd positions. */
const WORD = /([\p{L}\p{M}\p{N}'’‘]+)/u

/** The words of a text and what stands between them, in the order of the text. */
const splitText = (text: string) =>
  splitArabic(text).flatMap((run, r) =>
    run
      .split(WORD)
      .map((part, i) => ({ text: part, isWord: i % 2 === 1, isArabic: r % 2 === 1 }))
      .filter((part) => part.text),
  )

const wordsIn = (text: string) =>
  splitText(text)
    .filter(({ isWord }) => isWord)
    .map(({ text }) => text)

/** The spellings of one word, with "|" between them. Most words have only one. */
type Letters = string

/** The words of a text, piece by piece, as letters to compare. */
type PreparedText = Letters[][]

const knownWords = new Map<string, string>()
/** The books repeat most words, and looking one up is faster than normalising it again. */
function normaliseOnce(word: string): string {
  let letters = knownWords.get(word)
  if (letters === undefined) knownWords.set(word, (letters = normalise(word)))
  return letters
}

const prepareQuran = (words: string[]): Letters[] => words.map((word) => mushafForms(word).join('|'))

// ---------------------------------------------------------------- loading

interface PreparedPassage {
  passage: Passage
  title: PreparedText
  texts: PreparedText[]
}

// `import.meta.glob` instead of `import()`, so that TypeScript doesn't read this large file.
const files = import.meta.glob<SearchIndex>('../content/generated/*/search.json', { import: 'default' })

/** What has been loaded so far. Reactive, so the results update when more arrives. */
const loaded = shallowReactive({
  passages: undefined as PreparedPassage[] | undefined,
  roots: [] as StatedRoot[],
  /** Whether the āyāt that the books quote can be searched too. */
  quotes: false,
})

/** The quotes in the books, and where to put their letters once their sūrahs are loaded. */
let quotes: { ref: QuranRef; letters: Letters[] }[] = []

function prepareText(text: SearchText): PreparedText {
  return text.map((piece) => {
    if (typeof piece === 'string') return wordsIn(piece).map(normaliseOnce)
    const letters: Letters[] = []
    quotes.push({ ref: piece, letters })
    return letters
  })
}

let loadingIndex: Promise<void> | undefined
/** Loads the index on the first search. A second call waits for the same download. */
export function loadIndex(): Promise<void> {
  loadingIndex ??= (async () => {
    const index = await files[`../content/generated/${language}/search.json`]!()
    quotes = []
    loaded.roots = index.roots
    loaded.passages = index.passages.map((passage) => ({
      passage,
      title: prepareText(passage.title),
      texts: passage.texts.map(prepareText),
    }))
  })()
  loadingIndex.catch(() => (loadingIndex = undefined)) // so the next call tries again
  return loadingIndex
}

/**
 * Loads the āyāt that the books quote from other sūrahs. Only a search in Arabic needs them,
 * and it can already show its other results before they arrive.
 */
export async function loadQuotes(): Promise<void> {
  await loadIndex()
  if (loaded.quotes) return
  await loadSurahs(quotes.map(({ ref }) => ref.surah))
  if (loaded.quotes) return
  for (const { ref, letters } of quotes) letters.push(...prepareQuran(getQuote(ref)))
  loaded.passages = [...loaded.passages!] // a new array, so the page searches again
  loaded.quotes = true
}

export function isIndexLoaded(): boolean {
  return loaded.passages !== undefined
}

export function areQuotesLoaded(): boolean {
  return loaded.quotes
}

// ---------------------------------------------------------------- matching

/** How well a text matches, best first. */
const PHRASE = 0 // the whole words, next to each other
const WHOLE = 1
const START = 2
const INSIDE = 3
const NONE = 4

/**
 * Titles come before running text and whole words before parts of words. A match inside a word
 * comes last even in a title: "noun" should not find "Pronouns" first.
 */
const TITLE_ORDER = [0, 1, 2, 6]
const TEXT_ORDER = [3, 4, 5, 7]

/** The Arabic article, also after one of the particles that are written together with it. */
const ARTICLE = /^(?:[وف]?[بك]?ال|[وف]?لل)$/

function compare(letters: Letters, wanted: string): number {
  if (!letters.includes(wanted)) return NONE // true for nearly every word, so this is the fast way out
  let best = NONE
  for (const word of letters.split('|')) {
    if (word === wanted || (word.endsWith(wanted) && ARTICLE.test(word.slice(0, -wanted.length)))) return WHOLE
    if (wanted.length > 1 && word.startsWith(wanted)) best = START
    else if (wanted.length > 2 && word.includes(wanted)) best = Math.min(best, INSIDE)
  }
  return best
}

const compareAny = (letters: Letters, spellings: string[]) =>
  Math.min(...spellings.map((spelling) => compare(letters, spelling)))

/** The text must have every word of the query. The one that fits worst decides. */
function match(text: PreparedText, query: Query): number {
  let worst = PHRASE
  for (const spellings of query.words) {
    let best = NONE
    for (const words of text) {
      for (const letters of words) {
        // Most queries have one spelling per word, and this loop runs for every word of the books.
        const quality = spellings.length === 1 ? compare(letters, spellings[0]!) : compareAny(letters, spellings)
        if (quality < best) best = quality
      }
    }
    if (best === NONE) return NONE
    worst = Math.max(worst, best)
  }
  return worst === WHOLE && query.words.length > 1 && hasPhrase(text, query) ? PHRASE : worst
}

function hasPhrase(text: PreparedText, { words: wanted }: Query): boolean {
  return text.some((words) =>
    words.some((_, start) => wanted.every((spellings, i) => compareAny(words[start + i] ?? '', spellings) === WHOLE)),
  )
}

// ---------------------------------------------------------------- the search

interface Query {
  /** Each word that was typed, in the spellings it may have. */
  words: string[][]
  isArabic: boolean
  isLatin: boolean
  /** The letters, if the query can be a root. */
  root?: string
  /** Whether it is written as one: with a space or a hyphen between the letters. */
  isSpelledOut: boolean
}

/** Signs that only the muṣḥaf uses: a word with one of them was copied from an āyah. */
const MUSHAF_SIGN = /[\u0670\u0671\u06D6-\u06ED]/

function readQuery(text: string): Query {
  const root = rootLetters(text)
  const typed = wordsIn(text)
  return {
    words: typed
      .map((word) => (MUSHAF_SIGN.test(word) ? mushafForms(word) : [normalise(word)]))
      .filter(([first]) => first),
    isArabic: /\p{Script=Arabic}/u.test(text),
    isLatin: /\p{Script=Latin}/u.test(text),
    root,
    isSpelledOut: root !== undefined && typed.length > 1,
  }
}

/** One letter would find nearly everything. */
export function isTooShort(text: string): boolean {
  return readQuery(text).words.map(([first]) => first).join('').length < 2
}

export function isArabicQuery(text: string): boolean {
  return readQuery(text).isArabic
}

export interface AyahResult {
  ayah: number
  /** Index of each word to mark. */
  marked: number[]
}

export interface PassageResult {
  passage: Passage
  /** The title is a word that has the root, instead of the heading of the passage. */
  isWord?: boolean
  /**
   * The text to show, with the matches marked. It is a function, because a search can find
   * hundreds of passages and the page shows only the first ones.
   */
  show: () => { title: Run[]; excerpt: Run[] }
}

export interface RootResults {
  letters: string
  /** Only words to which a book gives this root. */
  words: PassageResult[]
  /** Places that write out the root without saying which word has it. */
  mentions: PassageResult[]
}

export interface SearchResults {
  roots: RootResults[]
  ayat: AyahResult[]
  passages: PassageResult[]
}

export function search(text: string): SearchResults {
  const query = readQuery(text)
  const roots = searchRoots(query)
  // "ك ت ب" asks for the root and nothing else. "كتب" can also be a word or a part of one.
  if (query.isSpelledOut) return { roots, ayat: [], passages: [] }
  return { roots, ayat: searchKahf(query), passages: searchPassages(query) }
}

/** "كتب" for "ك ت ب", and `undefined` for anything that isn't a root written letter by letter. */
export function joinRoot(text: string): string | undefined {
  const { root, isSpelledOut } = readQuery(text)
  return isSpelledOut ? root : undefined
}

let kahf: Letters[][] | undefined
function searchKahf(query: Query): AyahResult[] {
  if (!query.isArabic || query.isLatin) return []
  kahf ??= Array.from({ length: KAHF_AYAH_COUNT }, (_, i) => prepareQuran(getWords(AL_KAHF, i + 1)))
  return kahf
    .map((words, i) => ({ ayah: i + 1, words, quality: match([words], query) }))
    .filter(({ quality }) => quality !== NONE)
    .sort((a, b) => a.quality - b.quality) // equal ones keep the order of the sūrah
    .map(({ ayah, words }) => ({ ayah, marked: findMarks([words], query)[0]! }))
}

function searchPassages(query: Query): PassageResult[] {
  const found: { order: number; prepared: PreparedPassage; best: number }[] = []
  for (const prepared of loaded.passages ?? []) {
    // The name of an āyah is no real title, so it doesn't count for more than the text.
    const titleOrder = prepared.passage.ayah === undefined ? TITLE_ORDER : TEXT_ORDER
    let order = titleOrder[match(prepared.title, query)] ?? Infinity
    let best = -1
    let bestQuality = NONE
    prepared.texts.forEach((text, i) => {
      const quality = match(text, query)
      if (quality < bestQuality) [best, bestQuality] = [i, quality]
    })
    order = Math.min(order, TEXT_ORDER[bestQuality] ?? Infinity)
    if (order < Infinity) found.push({ order, prepared, best })
  }
  return found
    .sort((a, b) => a.order - b.order) // equal ones keep the order of the books
    .map(({ prepared: { passage, title, texts }, best }) => {
      const text = Math.max(best, 0) // without a match in the text, show how it begins
      return {
        passage,
        show: () => ({
          title: toRuns(passage.title, findMarks(title, query)),
          excerpt: toRuns(passage.texts[text] ?? [], texts[text] && findMarks(texts[text], query), EXCERPT_WORDS),
        }),
      }
    })
}

function searchRoots({ root }: Query): RootResults[] {
  if (!root) return []
  return loaded.roots
    .filter(({ letters }) => rootLetters(letters) === root)
    .map(({ letters, places }) => ({
      letters,
      words: places.filter(({ words }) => words.length).map((place) => showRoot(letters, place)),
      mentions: places.filter(({ words }) => !words.length).map((place) => showRoot(letters, place)),
    }))
}

function showRoot(letters: string, { passage: number, text: textNumber, words }: RootPlace): PassageResult {
  const { passage } = loaded.passages![number]!
  const text = passage.texts[textNumber]!
  return {
    passage,
    isWord: words.length > 0,
    show: () => ({
      title: toRuns(words.length ? [words.join('، ')] : passage.title),
      excerpt: toRuns(text, findExact(text, [...words, letters]), EXCERPT_WORDS),
    }),
  }
}

/** How many different words the books give a root. */
export function countWordsWithRoot(): number {
  return new Set(loaded.roots.flatMap(({ places }) => places.flatMap(({ words }) => words))).size
}

// ---------------------------------------------------------------- showing a match

/** For each piece of a text, the index of every word to mark. */
type Marks = number[][]

/**
 * The words that are, or begin with, a word of the query. A match inside a word is marked only
 * if there is nothing better: with "nouns" in a text, "pronouns" isn't what someone looked for.
 */
function findMarks(text: PreparedText, query: Query): Marks {
  const isFound = query.words.map((spellings) => {
    const best = Math.min(...text.flat().map((letters) => compareAny(letters, spellings)))
    return (letters: Letters) => compareAny(letters, spellings) <= (best === INSIDE ? INSIDE : START)
  })
  return text.map((words) => words.flatMap((letters, i) => (isFound.some((test) => test(letters)) ? [i] : [])))
}

/** The same for words and phrases that must be exactly as given. */
const findExact = (text: SearchText, phrases: string[]): Marks =>
  text.map((piece) => {
    if (typeof piece !== 'string') return []
    const words = wordsIn(piece)
    return phrases.flatMap((phrase) => {
      const wanted = wordsIn(phrase)
      return words.flatMap((_, start) =>
        wanted.every((word, i) => words[start + i] === word) ? wanted.map((_, i) => start + i) : [],
      )
    })
  })

export interface RunPart {
  text: string
  marked: boolean
}

/** A piece of text to show: in one script, or a quote that the page reads from the Quran text. */
export type Run =
  | { type: 'latin' | 'arabic'; parts: RunPart[] }
  | { type: 'quran'; place: QuranRef; marked: number[] }

/** A word, what stands between two words, or a quote. `word` is its place in the text. */
type ExcerptPart =
  | { word: number; text: string; isArabic: boolean; isMarked: boolean }
  | { word: number; place: QuranRef; marked: number[] }

const EXCERPT_WORDS = 40
const WORDS_BEFORE_MATCH = 10

/**
 * Divides a text for display. Only whole words are marked: a mark inside an Arabic word could
 * break the joining of its letters. With a limit, it shows only the words around the first mark.
 */
function toRuns(text: SearchText, marks: Marks = [], limit = Infinity): Run[] {
  // `word` counts the words of the whole text. What stands between two words belongs to the
  // first one, and a quote counts as one word, because it is never cut.
  let word = -1
  const parts = text.flatMap((piece, p): ExcerptPart[] => {
    const marked = marks[p] ?? []
    if (typeof piece !== 'string') return [{ word: ++word, place: piece, marked }]
    let i = -1
    return splitText(piece).map(({ text, isWord, isArabic }) => {
      if (isWord) [word, i] = [word + 1, i + 1]
      // A space between two marked words is marked too, so a phrase gets one mark.
      const isMarked = isWord ? marked.includes(i) : text === ' ' && marked.includes(i) && marked.includes(i + 1)
      return { word, text, isArabic, isMarked }
    })
  })

  const total = word + 1
  const first = parts.find((part) => ('text' in part ? part.isMarked : part.marked.length))?.word ?? 0
  const start = Math.max(0, Math.min(first - WORDS_BEFORE_MATCH, total - limit))
  const end = start + limit

  const runs: Run[] = []
  const add = (text: string, isMarked: boolean, type: 'latin' | 'arabic') => {
    let run = runs.at(-1)
    if (run?.type !== type) runs.push((run = { type, parts: [] }))
    const last = run.parts.at(-1)
    if (last?.marked === isMarked) last.text += text
    else run.parts.push({ text, marked: isMarked })
  }
  if (start > 0) add('… ', false, 'latin')
  for (const part of parts) {
    if (part.word >= end || (start > 0 && part.word < start)) continue
    if ('text' in part) add(part.isArabic ? part.text : latinForDisplay(part.text), part.isMarked, part.isArabic ? 'arabic' : 'latin')
    else runs.push({ type: 'quran', place: part.place, marked: part.marked })
  }
  if (end < total) add(' …', false, 'latin')
  return runs
}
