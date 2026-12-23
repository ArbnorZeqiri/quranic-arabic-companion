// Finds out where the books explain each āyah of al-Kahf, and which words of the āyah each row
// of their word tables describes. The result holds only places, never the text itself.
import type { Block, Chapter, Inline, KahfAyah } from '../../apps/web/src/content/schema.ts'
import { isSameWord, type QuranText } from './quran.ts'

const KAHF = 18
const AYAH_COUNT = 110

/** A stretch of a chapter that explains one āyah, or a few that follow each other. */
interface Passage {
  ayat: number[]
  blocks: [start: number, end: number]
  table?: Extract<Block, { type: 'table' }>
}

/** The chapters are those that go through the sūrah āyah by āyah, one at the end of each book. */
export function mapKahf(chapters: Chapter[], quran: QuranText): KahfAyah[] {
  const verses = quran.get(KAHF)
  if (!verses) throw new Error('al-Kahf is not in content/quran/')

  const result: KahfAyah[] = []
  for (const chapter of chapters) {
    const parts = [{ id: undefined, blocks: chapter.opening }, ...chapter.sections]
    for (const { id: section, blocks } of parts) {
      for (const { ayat, blocks: range, table } of findPassages(blocks)) {
        const place = { book: chapter.book, chapter: chapter.id, ...(section && { section }) }
        const words = ayat.map((ayah) => verses[ayah - 1]!.split(' '))
        const rows = table && matchRows(table.rows.map(wordCell), words, chapter.book === 1)
        ayat.forEach((ayah, i) => {
          result.push({ ayah, ...place, ayat, blocks: range, ...(rows && { rows: rows.map((row) => row[i]!) }) })
        })
      }
    }
  }

  result.sort((a, b) => a.ayah - b.ayah)
  const isComplete = result.length === AYAH_COUNT && result.every(({ ayah }, i) => ayah === i + 1)
  if (!isComplete) throw new Error('the books must explain each āyah of al-Kahf exactly once')
  return result
}

/** Āyāt that directly follow each other share the explanation below them. */
function findPassages(blocks: Block[]): Passage[] {
  const passages: Passage[] = []
  blocks.forEach((block, i) => {
    const current = passages.at(-1)
    if (block.type === 'ayah' && block.ref.surah === KAHF) {
      if (current && blocks[i - 1]?.type === 'ayah') current.ayat.push(block.ref.ayah)
      else passages.push({ ayat: [block.ref.ayah], blocks: [0, 0] })
      passages.at(-1)!.blocks = [i + 1, i + 1]
    } else if (current) {
      current.blocks[1] = i + 1
      if (block.type !== 'table' || block.header[0]?.[0] !== 'Word') return
      if (current.table) throw new Error(`two word tables for 18:${current.ayat.join(', 18:')}`)
      current.table = block
    }
  })
  return passages
}

function wordCell(row: Inline[][]): string {
  return (row[0] ?? []).map((node) => (typeof node === 'string' ? node : node.type === 'arabic' ? node.text : '')).join('')
}

/**
 * For each row, and in it for each āyah, the indices of the words it describes.
 * In Book 1 the rows are the parts of every word, in order. In the other books a row is one
 * word without what is attached to it, and the particles and pronouns have no rows.
 */
function matchRows(rows: string[], ayat: string[][], isEveryWord: boolean): number[][][] {
  if (isEveryWord) {
    if (ayat.length > 1) throw new Error(`the table with "${rows[0]}" must belong to one āyah`)
    return matchParts(rows, ayat[0]!).map((words) => [words])
  }
  let last = -1
  return rows.map((row) => {
    const written = row.split(/ \/ |… | /)
    const forms = written.map(onlyLetters)
    const found = ayat.map((words) =>
      words.flatMap((word, i) => {
        const fits = forms.some((form, f) => contains(word, form) && !hasOtherEnding(word, written[f]!))
        // Two words in the books can be one in the muṣḥaf, as with the calling يا.
        const isBoth = forms.length > 1 && isSameWord(forms.join(''), word)
        return fits || isBoth ? [i] : []
      }),
    )
    // The books list the words in the order of the āyah, so a step back means a wrong match.
    const position = found.flatMap((words, i) => words.map((word) => i * 1000 + word))
    if (!position.length) throw new Error(`"${row}" is not in the āyah above its table`)
    if (position.at(-1)! < last) throw new Error(`"${row}" is not in the order of the āyah`)
    last = position[0]!
    return found
  })
}

const LAST_VOWEL = /([\u0621-\u064A\u0671])\u0651?([\u064E-\u0650])[^\u0621-\u0652\u0671]*$/

/** The same last letter with another vowel is another status: كَلِمَاتِ is not كَلِمَاتُ. */
function hasOtherEnding(word: string, form: string): boolean {
  const [, letter, vowel] = LAST_VOWEL.exec(form) ?? []
  const [, lastLetter, lastVowel] = LAST_VOWEL.exec(word) ?? []
  return letter !== undefined && letter === lastLetter && vowel !== lastVowel
}

function matchParts(rows: string[], words: string[]): number[][] {
  const result: number[][] = []
  let parts: string[] = []
  let index = 0
  for (const row of rows) {
    parts.push(onlyLetters(row))
    result.push([index])
    const word = words[index]
    if (word === undefined) throw new Error(`the table goes on after the last word, with "${row}"`)
    if (joinings(parts).some((form) => isSameWord(form, word))) {
      parts = []
      index++
    }
  }
  if (index !== words.length) throw new Error(`the table does not add up to word ${index + 1}, "${words[index]}"`)
  return result
}

const BEFORE = ['', 'و', 'ف', 'ل', 'ب', 'ك', 'س', 'أ', 'أف', 'وس', 'وب', 'ول', 'فل', 'ال', 'وال', 'فال', 'بال', 'كال']
const AFTER = ['', 'ه', 'ها', 'هم', 'هما', 'ك', 'كم', 'كموه', 'نا', 'ني', 'ي']

/** Whether the word is this form, with or without particles before and a pronoun after it. */
function contains(word: string, form: string): boolean {
  return BEFORE.some((before) =>
    AFTER.some((after) => joinings([before, form, after].filter(Boolean)).some((joined) => isSameWord(joined, word))),
  )
}

/** What the last letters of a part turn into when the next part is attached. */
const CHANGES: [end: RegExp, next: RegExp, becomes: string[]][] = [
  [/ة$/, /^/, ['ت']],
  [/ى$/, /^/, ['ي', 'ا']],
  [/وا$/, /^/, ['و']], // the silent alif is written only at the end of a word
  [/ء$/, /^/, ['ئ', 'ؤ']],
  [/ن$/, /^[نملي]/, ['']], // two letters written as one: إنّ + نا
]

/** The ways to write these parts as one word. */
function joinings(parts: string[]): string[] {
  return parts.reduce<string[]>((words, part, i) => {
    if (i === 0) return [part]
    return words.flatMap((word) => {
      const ways = [word + part]
      for (const [end, next, becomes] of CHANGES) {
        if (end.test(word) && next.test(part)) ways.push(...becomes.map((letters) => word.replace(end, letters) + part))
      }
      // After لـ the article loses its alif, and before another ل also its own ل.
      if (word.endsWith('ل') && part.startsWith('ال')) ways.push(word + part.slice(1), word + part.slice(2))
      return ways
    })
  }, [])
}

function onlyLetters(text: string): string {
  return text.replace(/[^\u0621-\u063A\u0641-\u064A]/g, '')
}
