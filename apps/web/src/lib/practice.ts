import { drills, type Drill } from '@/content/practice'
import { plainText } from '@/content/pages'
import type { Inline } from '@/content/schema'
import { kahfParts, loadAyah, type WordCard } from '@/lib/kahf'
import { findChapter, type BookChapter } from '@/lib/reference'

/** One thing to choose, such as the status of a word. */
export interface Choice {
  name: string
  options: string[]
  /** Index of the right option. */
  answer: number
}

export interface Question {
  /** Unique in its drill, and the same on the next visit. */
  id: string
  /** The word as the book's table writes it. It can be a part of a word, such as an ending. */
  word: Inline[]
  /** Where the word stands in al-Kahf. `words` has the index of each word that it is a part of. */
  ayah: number
  words: number[]
  choices: Choice[]
  /** The word's row in the table, to show with the answer. */
  card: WordCard
}

export interface LoadedDrill {
  drill: Drill
  taughtIn: BookChapter[]
  questions: Question[]
}

/** Loads the questions of a drill from the books. Unknown drills give `undefined`. */
export async function loadDrill(id: string): Promise<LoadedDrill | undefined> {
  const drill = drills.find((drill) => drill.id === id)
  if (!drill) return
  const columns = drill.id === 'kind' ? ['Kind'] : ['Status', 'Number', 'Gender', 'Type']

  const questions = (await loadWords(1)).flatMap((word): Question[] => {
    // Verbs have a status too, but not the other three.
    if (drill.id === 'describe' && !factOf(word.card, 'Kind').startsWith('ism')) return []
    const asked = hasGender(word.card) ? columns : columns.filter((column) => column !== 'Gender')
    const choices = asked.flatMap((column) => choiceFrom(column, factOf(word.card, column)) ?? [])
    return choices.length ? [{ ...word, word: word.card.label, choices }] : []
  })
  return { drill, taughtIn: drill.taughtIn.map(findChapter), questions }
}

/** The words of al-Kahf that the tables of a book analyse, in the order of the sūrah. */
async function loadWords(book: number): Promise<Pick<Question, 'id' | 'ayah' | 'words' | 'card'>[]> {
  const ayat = kahfParts().find((part) => part.book.number === book)?.ayat ?? []
  const pages = await Promise.all(ayat.map(loadAyah))
  return pages.flatMap((page) => {
    if (!page?.words) return []
    const { ayah, words } = page
    // A row of the table can cover two words of the āyah, and then both have the same card.
    const cards = [...new Set(words.flat())]
    return cards.map((card, i) => ({
      id: `${ayah}-${i}`,
      ayah,
      words: [...words.keys()].filter((word) => words[word]!.includes(card)),
      card,
    }))
  })
}

/** The text in a column of the word's row, or nothing if the book leaves it out. */
function factOf(card: WordCard, column: string): string {
  const fact = card.facts.find(({ name }) => plainText(name) === column)
  return fact ? plainText(fact.value) : ''
}

/** What the columns can say, in the order in which the books teach it. */
const OPTIONS: Record<string, string[]> = {
  Kind: ['ism', 'fiʿl', 'ḥarf'],
  Status: ['rafʿ', 'naṣb', 'jarr'],
  Number: ['singular', 'dual', 'plural'],
  Gender: ['masculine', 'feminine'],
  Type: ['flexible', 'partly flexible', 'non-flexible'],
}
const IN_FULL: Record<string, string> = { 'masc.': 'masculine', 'fem.': 'feminine' }

/**
 * The tables can say more than the choice has, such as "naṣb (in place)" or "plural (broken)".
 * That stays out of the question, and the card shows it with the answer. Where a column says
 * something else, or nothing, there is no question about it.
 */
function choiceFrom(column: string, value: string): Choice | undefined {
  const options = OPTIONS[column]!
  const short = value.replace(/ \(.*\)$/, '')
  const answer = options.indexOf(IN_FULL[short] ?? short)
  return answer < 0 ? undefined : { name: column, options, answer }
}

/**
 * Whether to ask for the gender of a word. Not for the name of Allah, which is masculine in
 * grammar only. And not for a broken plural: the tables give the gender of its singular, but the
 * plural of a thing is treated as feminine in a sentence (Book 1, Chapter 4), so both can be right.
 */
function hasGender(card: WordCard): boolean {
  const letters = plainText(card.label).replace(/[^\u0621-\u064A]/g, '')
  return letters !== 'الله' && !factOf(card, 'Number').includes('broken')
}

const ROUND = 10

/**
 * The questions of one round. Up to half are ones that went wrong the last time. The rest are new,
 * in the order of the sūrah. When there are no new ones left, the round is filled with old ones.
 */
export function pickRound<T extends { id: string }>(
  questions: T[],
  lastResult: (id: string) => boolean | undefined,
  random: () => number = Math.random,
): T[] {
  const wrong = shuffle(questions.filter(({ id }) => lastResult(id) === false), random)
  const fresh = questions.filter(({ id }) => lastResult(id) === undefined)
  const right = shuffle(questions.filter(({ id }) => lastResult(id) === true), random)

  const again = wrong.splice(0, ROUND / 2)
  return shuffle([...again, ...fresh, ...wrong, ...right].slice(0, ROUND), random)
}

/** A copy in random order (Fisher–Yates). */
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}
