// Parses running text: **bold**, *italic*, {q:…} quotes, chapter numbers, and Arabic inside English.
import { splitArabic } from '../../apps/web/src/content/arabic.ts'
import type { Inline } from '../../apps/web/src/content/schema.ts'
import { english, type BookLanguage } from './languages.ts'
import { findQuote, type QuranText } from './quran.ts'

/** What is needed to link "Chapter 3" or "Book 5" in the text of a book to its page. */
export interface ChapterNumbers {
  /** The book that the text is in. */
  book: number
  /** How many numbered chapters each book has, by book number. */
  counts: Map<number, number>
  /** English if it is left out. */
  language?: BookLanguage
}

interface Patterns {
  mentions: RegExp
  /** The first number of a mention with the words before it, or any later number. */
  chapterNumber: RegExp
  bookNumber: RegExp
  chapter: RegExp
  bookOfChapter: RegExp
  /** A book that no chapter follows, and a chapter that follows no book. */
  bookAlone: RegExp
  chapterAlone: RegExp
}

function patternsFor({ book, books, chapter, chapters, and, to }: BookLanguage): Patterns {
  // `String.raw` keeps the backslashes, so this reads like a normal pattern.
  const r = String.raw
  return {
    // "Chapter 3" and "Chapters 4–5", also after "Book 2, ", and otherwise "Book 5" and
    // "Books 1 and 2". The plural needs a second number.
    mentions: new RegExp(
      r`((?:\b${book} \d+, )?\b(?:${chapter} \d+|${chapters} \d+(?:(?:–|, |${and})\d+)+)` +
        r`|\b${book} \d+|\b${books} \d+(?:(?:–|, |${and}|${to})\d+)+)`,
    ),
    chapterNumber: new RegExp(r`((?:^.*?(?:${chapter}|${chapters}) )?\d+)`),
    bookNumber: new RegExp(r`((?:^(?:${book}|${books}) )?\d+)`),
    chapter: new RegExp(r`(?:${chapter}|${chapters}) \d`),
    bookOfChapter: new RegExp(r`^${book} (\d+)`),
    bookAlone: new RegExp(r`\b(?:${book}|${books}) \d+\b(?!, (?:${chapter}|${chapters}) \d)`),
    chapterAlone: new RegExp(r`(?<!\b${book} \d+, )\b(?:${chapter}|${chapters}) \d`),
  }
}

const patterns = new Map<BookLanguage, Patterns>()
function patternsOf(language: BookLanguage = english): Patterns {
  const known = patterns.get(language) ?? patternsFor(language)
  patterns.set(language, known)
  return known
}

function linkMentions(text: string, { book, counts, language }: ChapterNumbers): Inline[] {
  const { mentions, chapter: isChapter, bookOfChapter, chapterNumber } = patternsOf(language)
  // split() with a capture group keeps the matches: they land at the odd positions.
  return text.split(mentions).flatMap((part, i): Inline[] => {
    if (i % 2 === 0) return [part]
    if (!isChapter.test(part)) return linkBooks(part, book, counts, language)
    const target = Number(bookOfChapter.exec(part)?.[1] ?? book)
    // Each number becomes a link, the first one with its words: "Chapters 4", "–", "5".
    return part.split(chapterNumber).map((piece, j): Inline => {
      if (j % 2 === 0) return piece
      const chapter = /\d+$/.exec(piece)![0]
      if (Number(chapter) < 1 || Number(chapter) > (counts.get(target) ?? 0)) {
        throw new Error(`there is no Chapter ${chapter} in Book ${target}`)
      }
      return { type: 'chapter-link', book: target, chapter, content: [piece] }
    })
  })
}

/** The same for "Books 1 and 2". A book has no links to itself. */
function linkBooks(mention: string, book: number, counts: Map<number, number>, language?: BookLanguage): Inline[] {
  return mention.split(patternsOf(language).bookNumber).map((piece, i): Inline => {
    if (i % 2 === 0) return piece
    const target = Number(/\d+$/.exec(piece)![0])
    if (!counts.has(target)) throw new Error(`there is no Book ${target}`)
    return target === book ? piece : { type: 'chapter-link', book: target, content: [piece] }
  })
}

/** "Book 2 shows this in Chapter 4" would link to Chapter 4 of the wrong book. */
function checkBookOfChapters(text: string, language?: BookLanguage) {
  const { bookAlone, chapterAlone } = patternsOf(language)
  for (const sentence of text.split(/[.!?] /)) {
    if (bookAlone.test(sentence) && chapterAlone.test(sentence)) {
      throw new Error(`which book is the chapter in? Write "Book 2, Chapter 4": ${sentence.slice(0, 60)}`)
    }
  }
}

function splitText(text: string, chapters?: ChapterNumbers): Inline[] {
  const parts = splitArabic(text)
    .flatMap((part, i): Inline[] => {
      if (i % 2) return [{ type: 'arabic', text: part }]
      return chapters ? linkMentions(part, chapters) : [part]
    })
    .filter((part) => part !== '')
  return joinStrings(parts)
}

/** Text that turned out to have no link in the middle becomes one string again. */
function joinStrings(parts: Inline[]): Inline[] {
  return parts.reduce<Inline[]>((joined, part) => {
    const last = joined.at(-1)
    if (typeof part === 'string' && typeof last === 'string') joined[joined.length - 1] = last + part
    else joined.push(part)
    return joined
  }, [])
}

const isComma = (node: Inline) => typeof node === 'object' && node.type === 'arabic' && /^[،؛]$/.test(node.text)

/** Arabic, or bold or italic text with nothing but Arabic in it. */
function isArabic(node: Inline): boolean {
  if (typeof node === 'string' || isComma(node)) return false
  return 'content' in node ? node.type !== 'chapter-link' && node.content.every(isArabic) : true
}

/**
 * Bold words cut an Arabic phrase in pieces. This puts the pieces in one node, with the spaces
 * and commas between them, so that the page can show the whole phrase from right to left.
 */
function joinPhrases(nodes: Inline[]): Inline[] {
  const result: Inline[] = []
  for (let first = 0; first < nodes.length; ) {
    let last = first
    if (isArabic(nodes[first]!)) {
      for (let i = first + 1; i < nodes.length; i++) {
        const node = nodes[i]!
        if (isArabic(node)) last = i
        else if (!isComma(node) && !(typeof node === 'string' && /^\s+$/.test(node))) break
      }
    }
    result.push(last > first ? { type: 'phrase', content: nodes.slice(first, last + 1) } : nodes[first]!)
    first = last + 1
  }
  return result
}

/** An arrow, "/", "+" or "=", or an English remark in brackets. */
const SIGN_AFTER = /^\s*(?:[→←/+=]|\((?!\s*$))/
const SIGN_BEFORE = /[→←/+=]\s*$/

/**
 * A list of Arabic words reads from right to left. But in "A → B، C → D" and in "A، B (remark)"
 * that would put D next to B, and the remark next to A. So there each word is a piece of its own,
 * and the list runs from left to right, like the English line that it stands in.
 */
function separateLists(nodes: Inline[]): Inline[] {
  return nodes.flatMap((node, i) => {
    const before = nodes[i - 1]
    const after = nodes[i + 1]
    const touchesSign =
      (typeof before === 'string' && SIGN_BEFORE.test(before)) ||
      (typeof after === 'string' && SIGN_AFTER.test(after)) ||
      isRemark(after === ' ' ? nodes[i + 2] : after)
    const isPhrase = typeof node === 'object' && node.type === 'phrase'
    return touchesSign && (isPhrase || isArabic(node)) ? separateList(node) : [node]
  })
}

/** An English translation in italics or bold. */
function isRemark(node?: Inline): boolean {
  return typeof node === 'object' && (node.type === 'em' || node.type === 'strong') && !isArabic(node)
}

function separateList(node: Inline): Inline[] {
  if (typeof node === 'string' || node.type === 'quran') return [node]
  if (node.type === 'arabic') {
    return node.text.split(/([،؛]) /).flatMap((text, i): Inline[] => {
      const piece: Inline = { type: 'arabic', text }
      return i % 2 ? [piece, ' '] : [piece]
    })
  }
  if (node.type !== 'phrase') return [{ ...node, content: node.content.flatMap(separateList) }]

  // The words between two commas stay one phrase.
  const items: Inline[][] = [[]]
  for (const part of node.content.flatMap(separateList)) {
    if (isComma(part)) items.push([part], [])
    else items.at(-1)!.push(part)
  }
  return items.flatMap((item): Inline[] => {
    const spaces = item[0] === ' ' ? item.splice(0, 1) : []
    return [...spaces, ...(item.length > 1 ? [{ type: 'phrase' as const, content: item }] : item)]
  })
}

/** Splits on `separator`, but not inside {braces}: a quote contains `|` too. */
export function splitOutsideBraces(text: string, separator: string): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') depth++
    else if (text[i] === '}') depth--
    else if (depth === 0 && text.startsWith(separator, i)) {
      parts.push(text.slice(start, i).trim())
      start = i + separator.length
      i = start - 1
    }
  }
  parts.push(text.slice(start).trim())
  return parts
}

/** The two HTML tags that the books use inside text mean the same as the Markdown marks. */
const plainMarkup = (text: string) => text.replace(/<\/?strong>/g, '**').replace(/<\/?em>/g, '*')

/** Without `chapters`, chapter numbers stay plain text. Titles need that: they are links themselves. */
export function parseInline(source: string, quran: QuranText, chapters?: ChapterNumbers): Inline[] {
  const text = plainMarkup(source)
  if (chapters) checkBookOfChapters(text, chapters.language)
  let position = 0

  function parseUntil(end: '' | '*' | '**'): Inline[] {
    const nodes: Inline[] = []
    let plain = ''
    const flush = () => {
      nodes.push(...splitText(plain, chapters))
      plain = ''
    }
    while (position < text.length) {
      if (text.startsWith('\\*', position)) {
        plain += '*'
        position += 2
      } else if (text[position] === '*') {
        const mark = text.startsWith('**', position) ? '**' : '*'
        const next = text[position + mark.length]
        // Three stars close two marks, the inner one first. Inside *…*, two stars open
        // a bold part if a word follows, as in "*that **you** teach*".
        if (end === mark || (end === '*' && (next === '*' || next === undefined || /\s/.test(next)))) {
          flush()
          position += end.length
          return separateLists(joinPhrases(nodes))
        }
        if (next === undefined || /\s/.test(next)) {
          // A star after a word, as in "masc.*", refers to a footnote. It opens nothing.
          if (mark === '*' && !end && /[^\s*]/.test(text[position - 1] ?? ' ')) {
            plain += '*'
            position += 1
            continue
          }
          throw new Error(`"${mark}" opens nothing`)
        }
        flush()
        position += mark.length
        nodes.push({ type: mark === '**' ? 'strong' : 'em', content: parseUntil(mark) })
      } else if (text[position] === '{') {
        const quote = /^\{q:(\d+):(\d+)(?:\|([^{}]+))?\}/.exec(text.slice(position))
        if (!quote) throw new Error(`unknown syntax: ${text.slice(position, position + 30)}`)
        flush()
        const [whole, surah, ayah, words] = quote
        nodes.push({ type: 'quran', ref: findQuote(quran, Number(surah), Number(ayah), words) })
        position += whole.length
      } else if (/^([<`}|\\_]|~~|\]\(|&\w+;)/.test(text.slice(position))) {
        throw new Error(`unknown syntax: ${text.slice(position, position + 30)}`)
      } else {
        plain += text[position]
        position += 1
      }
    }
    if (end) throw new Error(`"${end}" is never closed`)
    flush()
    return separateLists(joinPhrases(nodes))
  }

  return parseUntil('')
}

/** The text of a title without its formatting, used for anchors. */
export function plainText(nodes: Inline[]): string {
  return nodes
    .map((node) => {
      if (typeof node === 'string') return node
      if (node.type === 'arabic') return node.text
      return 'content' in node ? plainText(node.content) : ''
    })
    .join('')
}
