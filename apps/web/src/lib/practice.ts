import { drills, type Drill } from '@/content/practice'
import { ayahPath, chapterPath, plainText, tableText } from '@/content/pages'
import type { Block, Inline } from '@/content/schema'
import type { Messages } from '@/messages/en'
import { secondRoots } from '@/data/second-roots'
import { loadChapter } from '@/lib/books'
import { kahfParts, loadAyah, type WordCard } from '@/lib/kahf'
import { chapterLabel, messages } from '@/lib/language'
import { findChapter, type BookChapter } from '@/lib/reference'
import { distance, letterTiles, rootReadings, weigh } from '@/lib/roots'

const t = messages.drill

/** One thing to choose, such as the status of a word. */
export interface Choice {
  name: string
  options: Inline[]
  /** Index of the right option. */
  answer: number
}

/** Places to fill with tiles, such as the letters of a root. */
export interface Places {
  /** What belongs in each place. */
  labels: string[]
  tiles: Inline[][]
  /** Letters can stand in several places. The forms of a verb are used once. */
  reuse: boolean
  /** The text for each place. There are two where the books give a word two roots. */
  solutions: string[][]
}

export interface Question {
  /** Unique in its drill, and the same on the next visit. */
  id: string
  /** The word as the book's table writes it. It can be a part of a word, such as an ending. */
  word: Inline[]
  /** One more line below the question. */
  hint?: Inline[]
  /** Where the word stands in al-Kahf. `words` has the index of each word that it is a part of. */
  verse?: { ayah: number; words: number[] }
  choices: Choice[]
  places?: Places
  /** The word's row in the table, to show with the answer. */
  card?: WordCard
  /** What the reader should know in addition, after the answer. */
  note?: Inline[]
  /** Where the books say more about it. */
  source: { path: string; title: Inline[]; short: string }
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
  return { drill, taughtIn: drill.taughtIn.map(findChapter), questions: await QUESTIONS[drill.id](drill) }
}

const QUESTIONS: Record<Drill['id'], (drill: Drill) => Promise<Question[]>> = {
  kind: async () => (await loadWords(1)).flatMap((word) => describe(word, ['Kind'])),
  describe: async () =>
    (await loadWords(1))
      // Verbs have a status too, but not the other three.
      .filter(({ card }) => factOf(card, 'Kind').startsWith('ism'))
      .flatMap((word) => describe(word, ['Status', 'Number', 'Gender', 'Type'])),
  root: async () => (await loadWords(1, 2, 6)).flatMap(rootQuestion),
  pattern: async () => patternQuestions(await loadWords(2, 6)),
  'verb-row': verbRows,
}

/** A question to which only the answer is missing. */
type Word = Omit<Question, 'choices' | 'card'> & { card: WordCard }

/** The words of al-Kahf that the tables of some books analyse, in the order of the sūrah. */
async function loadWords(...books: number[]): Promise<Word[]> {
  const ayat = kahfParts().filter((part) => books.includes(part.book.number)).flatMap((part) => part.ayat)
  const pages = await Promise.all(ayat.map(loadAyah))
  return pages.flatMap((page) => {
    if (!page?.words) return []
    const { ayah, words } = page
    // A row of the table can cover two words of the āyah, and then both have the same card.
    const cards = [...new Set(words.flat())]
    return cards.map((card, i) => ({
      id: `${ayah}-${i}`,
      word: card.label,
      verse: { ayah, words: [...words.keys()].filter((word) => words[word]!.includes(card)) },
      card,
      source: { path: ayahPath(ayah), title: [t.aboutAyah(ayah)], short: t.ayah(ayah) },
    }))
  })
}

/** The English text in a column of the word's row, or nothing if the book leaves it out. */
function factOf(card: WordCard, column: string): string {
  return card.facts.find(({ english }) => english.name === column)?.english.value ?? ''
}

type Column = keyof Messages['columns']
type Value = keyof Messages['values']

/** What the columns can say, in the order in which the books teach it. */
const OPTIONS: Record<Column, Value[]> = {
  Kind: ['ism', 'fiʿl', 'ḥarf'],
  Status: ['rafʿ', 'naṣb', 'jarr'],
  Number: ['singular', 'dual', 'plural'],
  Gender: ['masculine', 'feminine'],
  Type: ['flexible', 'partly flexible', 'non-flexible'],
}
const IN_FULL: Record<string, string> = { 'masc.': 'masculine', 'fem.': 'feminine' }

function describe(word: Word, columns: Column[]): Question[] {
  const asked = hasGender(word.card) ? columns : columns.filter((column) => column !== 'Gender')
  const choices = asked.flatMap((column) => choiceFrom(column, factOf(word.card, column)) ?? [])
  return choices.length ? [{ ...word, choices }] : []
}

/**
 * The tables can say more than the choice has, such as "naṣb (in place)" or "plural (broken)".
 * That stays out of the question, and the card shows it with the answer. Where a column says
 * something else, or nothing, there is no question about it.
 */
function choiceFrom(column: Column, value: string): Choice | undefined {
  const options = OPTIONS[column]
  const short = value.replace(/ \(.*\)$/, '')
  const answer = options.findIndex((option) => option === (IN_FULL[short] ?? short))
  if (answer < 0) return
  return { name: messages.columns[column], options: options.map((option) => messages.values[option]), answer }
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

const arabic = (text: string): Inline => ({ type: 'arabic', text })
/** One word in Arabic letters, without spaces or signs. */
const isOneWord = (text: string) => /^[\u0621-\u0652\u0670]+$/.test(text)

/** "Book 6, Chapter 9" */
const placeName = (book: number, chapter: string) => messages.bookPlace(book, chapterLabel(chapter)!)

function chapterLink(book: number, chapter: string): Inline {
  return { type: 'chapter-link', book, chapter, content: [placeName(book, chapter)] }
}

function rootOf(card: WordCard): string {
  return card.root?.root ?? factOf(card, 'Root')
}

function rootQuestion(word: Word): Question[] {
  const text = plainText(word.word)
  const root = rootOf(word.card)
  // Some rows write the verb's forms behind the number of the family.
  const [family] = (word.card.root?.family ?? factOf(word.card, 'Family / pattern')).split(' ')
  const other = secondRoots.find((other) => other.root === root && other.family === family)
  const solutions = [root, ...(other ? [other.second] : [])].flatMap(rootReadings)
  if (!solutions.length || !isOneWord(text)) return []
  const labels = t.letters.slice(0, solutions[0]!.length)
  const tiles = letterTiles(text, solutions).map((letter) => [arabic(letter)])
  const note = other && [
    `${t.otherRoot} `,
    arabic(other.second),
    `${t.otherRootToo} `,
    chapterLink(other.book, other.chapter),
    '.',
  ]
  return [{ ...word, choices: [], places: { labels, tiles, reuse: true, solutions }, note }]
}

/** The nouns whose pattern can be seen in the word, each with three patterns that are close to it. */
function patternQuestions(words: Word[]): Question[] {
  // The same column has the family of a verb, as a number.
  const nouns = words.filter(({ card }) => isOneWord(factOf(card, 'Family / pattern')))
  const patterns = [...new Set(nouns.map(({ card }) => factOf(card, 'Family / pattern')))]

  return nouns.flatMap((noun): Question[] => {
    const text = plainText(noun.word)
    const right = factOf(noun.card, 'Family / pattern')
    const [root] = rootReadings(rootOf(noun.card))
    const fit = root && isOneWord(text) ? weigh(text, right, root) : 0
    if (!root || !fit) return []
    const others = patterns
      .filter((pattern) => pattern !== right && weigh(text, pattern, root) < fit)
      .sort((a, b) => distance(a, right) - distance(b, right))
      .slice(0, 6)
    const options = shuffle([right, ...shuffle(others).slice(0, 3)])
    const choice = { name: t.pattern, options: options.map(arabic), answer: options.indexOf(right) }
    return [{ ...noun, hint: [`${t.itsRoot} `, arabic(root.join(' ')), '.'], choices: [choice] }]
  })
}

/** The rows of the verb tables: "Past | Present | Verbal noun | Doer | …". The past is the question. */
async function verbRows({ taughtIn }: Drill): Promise<Question[]> {
  const chapters = await Promise.all(taughtIn.map(async (place) => ({ place, chapter: await loadChapter(place.book, place.chapter) })))
  return chapters.flatMap(({ place, chapter }) =>
    chapter!.sections.flatMap((section) =>
      section.blocks.filter(isVerbTable).flatMap((table) => {
        const { header, rows } = table
        const english = tableText(table)
        return rows.map((row, r): Question => {
          const [past, ...forms] = row
          // Book 6 writes the meaning behind the verb: "وَعَدَ promise".
          const [verb, ...meaning] = past!
          // "—" means that the verb has no such form, or that it isn't used.
          const used = forms.map((form, i) => ({ form, label: plainText(header[i + 1]!) })).filter(({ form }) => plainText(form) !== '—')
          return {
            id: `${place.book}-${place.chapter}-${english.rows[r]![0]}`,
            word: [verb!],
            hint: meaning.length ? [t.itMeans, ...meaning, '.'] : undefined,
            choices: [],
            places: {
              labels: used.map(({ label }) => label),
              tiles: shuffle(used.map(({ form }) => form)),
              reuse: false,
              solutions: [used.map(({ form }) => plainText(form))],
            },
            source: {
              path: `${chapterPath(place.book, place.chapter)}#${section.id}`,
              title: [messages.bookTitle(place.book, ''), ...section.title],
              short: placeName(place.book, place.chapter),
            },
          }
        })
      }),
    ),
  )
}

function isVerbTable(block: Block): block is Extract<Block, { type: 'table' }> {
  if (block.type !== 'table') return false
  const names = tableText(block).header
  return names[0] === 'Past' && names.includes('Verbal noun') && names.includes('Doer')
}

/**
 * Compares the tiles in the places with the solution that they come closest to. `chosen` has the
 * index of a tile for each place.
 */
export function checkPlaces({ tiles, solutions }: Places, chosen: (number | undefined)[]): { solution: string[]; right: boolean[] } {
  const texts = solutions[0]!.map((_, place) => plainText(tiles[chosen[place] ?? -1] ?? []))
  const results = solutions.map((solution) => ({ solution, right: solution.map((text, place) => text === texts[place]) }))
  const score = ({ right }: { right: boolean[] }) => right.filter(Boolean).length
  return results.reduce((best, result) => (score(result) > score(best) ? result : best))
}

const ROUND = 10

/**
 * The questions of one round. Up to half are ones that went wrong the last time. The rest are new,
 * in the order of the drill. When there are no new ones left, the round is filled with old ones.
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
