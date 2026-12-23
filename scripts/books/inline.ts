// Parses running text: **bold**, *italic*, {q:…} quotes, and Arabic inside English.
import type { Inline } from '../../apps/web/src/content/schema.ts'
import { findQuote, type QuranText } from './quran.ts'

const ARABIC_CHARACTER = '[\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF]'
/**
 * Arabic words with only spaces or "…" between them. A phrase must stay in one piece:
 * two pieces next to each other would be shown in left-to-right order.
 */
const ARABIC_RUN = new RegExp(`(…?${ARABIC_CHARACTER}+(?:(?: *… *| +)${ARABIC_CHARACTER}+)*…?)`)

function splitArabic(text: string): Inline[] {
  // split() with a capture group keeps the matches: they land at the odd positions.
  return text
    .split(ARABIC_RUN)
    .map((part, i): Inline => (i % 2 ? { type: 'arabic', text: part } : part))
    .filter((part) => part !== '')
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

export function parseInline(source: string, quran: QuranText): Inline[] {
  const text = plainMarkup(source)
  let position = 0

  function parseUntil(end: '' | '*' | '**'): Inline[] {
    const nodes: Inline[] = []
    let plain = ''
    const flush = () => {
      nodes.push(...splitArabic(plain))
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
          return nodes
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
    return nodes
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
