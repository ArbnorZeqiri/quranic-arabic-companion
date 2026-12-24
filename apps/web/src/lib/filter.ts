import { plainText } from '../content/pages.ts'
import type { Block } from '../content/schema.ts'

/**
 * Lower case and without the signs on the letters, so that "Muḍāf" equals "mudaf" and
 * an Arabic word equals the same word without its vowels.
 */
export function plainLetters(text: string): string {
  // NFD splits a letter from its signs: ḍ becomes d and a dot. \p{M} matches such signs, also the
  // Arabic vowels, and \p{Lm} the letters ʾ and ʿ.
  return text.normalize('NFD').replace(/[\p{M}\p{Lm}'’‘]/gu, '').toLowerCase()
}

/** Plain Latin letters for the Arabic ones. Letters that are not here, such as ʿayn, add nothing. */
const LATIN: Record<string, string> = {
  ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'h', خ: 'kh', د: 'd', ذ: 'dh', ر: 'r', ز: 'z', س: 's',
  ش: 'sh', ص: 's', ض: 'd', ط: 't', ظ: 'z', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm',
  ن: 'n', ه: 'h', ة: 'h', و: 'w', ي: 'y', آ: 'a',
  '\u064E': 'a', '\u0650': 'i', '\u064F': 'u', // fatḥah, kasrah, ḍammah
  '\u064B': 'an', '\u064D': 'in', '\u064C': 'un', // the same with tanwīn
}

/**
 * Spells Arabic with full vowels in plain Latin letters. The books' glossary has no Latin
 * spelling of the terms, so this is how "mudaf" finds one. It is only for comparing and is
 * never shown.
 */
export function inLatinLetters(arabic: string): string {
  return arabic
    .replace(/(\p{Lo})(\p{M}?)\u0651/gu, '$1$1$2') // shaddah: the letter twice
    .replace(/\u0650ي(?!\p{M})/gu, '\u0650') // kasrah and yāʾ: a long ī, here i
    .replace(/\u064Fو(?!\p{M})/gu, '\u064F') // ḍammah and wāw: a long ū, here u
    .replace(/(^|\s)ا(?=ل)/g, '$1a') // the article
    .replace(/(^|\s)ا(?!\p{M})/gu, '$1i') // another alif without a vowel sign, as in ism
    .replace(/[\p{Script=Arabic}\p{M}]/gu, (sign) => LATIN[sign] ?? '')
}

/** Keeps the table rows that contain every word of the query, in Arabic, Latin or English. */
export function filterRows(blocks: Block[], query: string): Block[] {
  const words = plainLetters(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return blocks

  return blocks.flatMap((block) => {
    if (block.type !== 'table') return []
    const matches = block.rows.map((row) => {
      const text = row.map(plainText).join(' ')
      const searched = plainLetters(`${text} ${inLatinLetters(text)}`)
      return words.every((word) => searched.includes(word))
    })
    if (!matches.includes(true)) return []
    const matching = <T>(rows: T[]) => rows.filter((_, i) => matches[i])
    // The rows of a translated table and the English ones belong together.
    const source = block.source && { ...block.source, rows: matching(block.source.rows) }
    return [{ ...block, rows: matching(block.rows), ...(source && { source }) }]
  })
}
