// Compares a translated chapter with the English one, line by line. In the books every paragraph,
// list item, table row and example is one line, so the same lines give the same blocks.
import type { Inline } from '../../apps/web/src/content/schema.ts'
import type { SourceFile } from './convert.ts'
import { parseInline, splitOutsideBraces, type ChapterNumbers } from './inline.ts'
import type { QuranText } from './quran.ts'

export interface Difference {
  /** Counted from 1, the same in both files. */
  line: number
  message: string
}

/**
 * The names of the grammar that both languages write in the same way. A line must name the same
 * ones as in English: "rafʿ" instead of "naṣb" would be a wrong rule. The English books write
 * some of them in the plural too.
 */
const TERMS = new Set(
  (
    'ism fiʿl ḥarf rafʿ naṣb jarr jazm marfūʿ manṣūb majrūr majzūm mubtadaʾ khabar muḍāf ilayhi jārr ' +
    'iḍāfah iʿrāb maṣdar ṣilah ḥāl tamyīz ẓarf badal tanwīn sukūn shaddah maddah fatḥah kasrah ḍammah ' +
    'hamzah alif nūn wāw yāʾ tāʾ lām fāʾ bāʾ fāʿil mafʿūl marbūṭah wāwī yāʾī nāqiṣ waṣl'
  ).split(' '),
)
const PLURALS: Record<string, string> = { ḥurūf: 'ḥarf', isms: 'ism', mubtadaʾs: 'mubtadaʾ', khabars: 'khabar', muḍāfs: 'muḍāf', wāws: 'wāw', yāʾs: 'yāʾ', fāʾs: 'fāʾ', ḥāls: 'ḥāl', tāʾs: 'tāʾ', iḍāfahs: 'iḍāfah', hamzated: 'hamzah', hamzahs: 'hamzah', sukūns: 'sukūn', nūns: 'nūn', maṣdars: 'maṣdar' }

const QUOTE = /\{q:[^{}]*\}/g
/** Arabic words with only spaces between them are one piece, so their order counts. */
const ARABIC = /[،؛]|[\u0600-\u060B\u060D-\u061A\u061C-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?: [\u0600-\u060B\u060D-\u061A\u061C-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g

/** An ending such as *-un*. Endings of English words, such as *-ed*, are translated. */
const ENDING = /(?<=\*)-(?:[uai]n?|[ūī]na?|ā|āni?|ayni?|āt[ui]n?)(?=\*)/g
/** Verb families: "Family V", "Families I, V and X", "II and X". Alone, "I", "V" and "X" can be something else. */
const FAMILIES = /(?:\bFamil(?:y|ies|j\p{L}*)(?:-\p{L}+)?\s+)?\b[IVX]+\b(?:(?:\s*[,–/-]\s*|\s+(?:and|or|to|dhe|ose|e|deri\s+(?:te|në))\s+)[IVX]+\b)*/gu

const find = (pattern: RegExp) => (text: string) => text.match(pattern) ?? []
const withoutQuotes = (text: string) => text.replace(QUOTE, ' ')

/** The terms in the order of the text, each as often as it is there. */
function termsIn(text: string): string[] {
  const words = text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []
  return words.map((word) => PLURALS[word] ?? word).filter((word) => TERMS.has(word))
}

const arabicIn = (text: string) => find(ARABIC)(withoutQuotes(text))
const numbersIn = (text: string) => find(/\d+/g)(withoutQuotes(text))

function familiesIn(text: string): string[] {
  return find(FAMILIES)(text)
    .filter((family) => /^Famil|[IVX]{2}/.test(family))
    .flatMap((family) => family.match(/\b[IVX]+\b/g) ?? [])
}

/** What must be the same in a piece of text, in any order. */
const SAME: [name: string, read: (text: string) => string[]][] = [
  ['quotes of the Quran', find(QUOTE)],
  ['Arabic', arabicIn],
  ['numbers', numbersIn],
  ['Roman numbers', familiesIn],
  ['endings', find(ENDING)],
  ['terms', (text) => [...new Set(termsIn(text))]],
]

/** What usually has the same order in both languages, and as often. */
const ORDER: [name: string, read: (text: string) => string[]][] = [
  ['Arabic', arabicIn],
  ['numbers', numbersIn],
  ['terms', termsIn],
]

/** The items that the first list has more often than the second. */
function missing(from: string[], other: string[]): string[] {
  const rest = [...other]
  return from.filter((item) => {
    const i = rest.indexOf(item)
    if (i >= 0) rest.splice(i, 1)
    return i < 0
  })
}

const LEAD = '<p class="lead">'
/** The part of a line that says what it is: "## ", "- ", "EX: " and so on. */
const MARK = /^(?:# \*|#{1,4} |- |\d+\. |EX: |AR: |AYAH: |MEAN: |:::\w* ?|<p class="lead">|\||$)?/

/** The pieces of a line that are compared by themselves, such as the cells of a table. */
function piecesOf(line: string, mark: string): string[] {
  const text = line.slice(mark.length)
  if (mark === '|') return splitOutsideBraces(text.replace(/\|$/, ''), '|')
  if (mark === 'EX: ') return splitOutsideBraces(text, '|')
  if (mark === 'AR: ') return splitOutsideBraces(text, '||')
  if (mark === LEAD) return [text.replace(/<\/p>$/, '')]
  return [text]
}

/** Where the links to chapters in a text lead. */
function linksIn(text: string, quran: QuranText, numbers: ChapterNumbers): string[] {
  const links = (nodes: Inline[]): string[] =>
    nodes.flatMap((node) => {
      if (typeof node !== 'object' || !('content' in node)) return []
      return node.type === 'chapter-link' ? [`${node.book}/${node.chapter ?? ''}`] : links(node.content)
    })
  return links(parseInline(text, quran, numbers))
}

const latinWords = (text: string) => withoutQuotes(text).match(/[A-Za-z]{2,}/g) ?? []

/** `english` and `translated` say how each language writes its links to chapters. */
export function compareLines(
  source: SourceFile,
  translation: SourceFile,
  quran: QuranText,
  numbers: { english: ChapterNumbers; translated: ChapterNumbers },
): Difference[] {
  const from = source.text.split(/\r?\n/)
  const to = translation.text.split(/\r?\n/)
  const differences: Difference[] = []

  for (let i = 0; i < Math.max(from.length, to.length); i++) {
    const report = (message: string) => differences.push({ line: i + 1, message })
    const [a, b] = [from[i], to[i]]
    if (a === undefined || b === undefined) {
      report(`the English file has ${from.length} lines, this one ${to.length}`)
      break
    }
    const mark = MARK.exec(a)![0]
    if (mark !== MARK.exec(b)![0] || (a === '') !== (b === '')) {
      report(`must start like the English line: ${a.slice(0, 60)}`)
      break // every line after it would be reported too
    }
    if (mark === 'AYAH: ' || /^\|[\s:|-]+\|$/.test(a)) {
      if (a !== b) report(`must be the same as in English: ${a}`)
      continue
    }

    const [pieces, others] = [piecesOf(a, mark), piecesOf(b, mark)]
    if (pieces.length !== others.length) {
      report(`has ${others.length} parts, the English line ${pieces.length}`)
      continue
    }
    pieces.forEach((piece, p) => {
      const other = others[p]!
      const place = pieces.length > 1 ? `part ${p + 1}: ` : ''
      if (mark === 'EX: ' && pieces.length === 3 && p === 1) {
        if (piece !== other) report(`${place}the transliteration must stay "${piece}"`)
        return
      }
      // A formula in an AR line has words to translate: "نِعْمَ + doer".
      if ((mark === 'EX: ' || mark === 'AR: ') && p === 0 && latinWords(piece).length === 0) {
        if (piece !== other) report(`${place}the Arabic must stay "${piece}"`)
        return
      }
      if ((piece === '') !== (other === '')) return report(`${place}must ${piece ? 'not ' : ''}be empty`)
      for (const [name, read] of SAME) {
        const lost = missing(read(piece), read(other))
        const added = missing(read(other), read(piece))
        if (lost.length) report(`${place}${name} missing: ${lost.join(' ')}`)
        if (added.length) report(`${place}${name} not in English: ${added.join(' ')}`)
      }
      if (piece === other && latinWords(piece).length > 3) report(`${place}is not translated: ${piece.slice(0, 60)}`)
      try {
        const [links, otherLinks] = [linksIn(piece, quran, numbers.english), linksIn(other, quran, numbers.translated)]
        if (missing(links, otherLinks).length || missing(otherLinks, links).length) {
          report(`${place}links to "${otherLinks.join(', ')}", the English line to "${links.join(', ')}"`)
        }
      } catch (error) {
        report(`${place}${error instanceof Error ? error.message : error}`)
      }
    })
  }
  return differences
}

/**
 * Places to read again. Languages order their words differently, so none of these must be a
 * mistake, but "rafʿ" and "naṣb" in the other order can be a reversed rule. For chapters in which
 * `compareLines` finds nothing, because then the lines and their pieces belong together.
 */
export function findReordered(source: SourceFile, translation: SourceFile): Difference[] {
  const to = translation.text.split(/\r?\n/)
  return source.text.split(/\r?\n/).flatMap((line, i) => {
    const mark = MARK.exec(line)![0]
    const others = piecesOf(to[i]!, mark)
    return piecesOf(line, mark).flatMap((piece, p) =>
      ORDER.flatMap(([name, read]) => {
        const [english, translated] = [read(piece).join(' '), read(others[p]!).join(' ')]
        return english === translated ? [] : [{ line: i + 1, message: `${name} in English: ${english} | here: ${translated}` }]
      }),
    )
  })
}
