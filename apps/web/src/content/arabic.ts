const ARABIC_CHARACTER = '[\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF]'
/**
 * Arabic words with only spaces or "…" between them. A phrase must stay in one piece:
 * two pieces next to each other would be shown in left-to-right order.
 */
const ARABIC_RUN = new RegExp(`(…?${ARABIC_CHARACTER}+(?:(?: *… *| +)${ARABIC_CHARACTER}+)*…?)`)

/**
 * Divides text into Latin and Arabic parts, in turn: the Arabic is at the odd positions.
 * split() with a capture group keeps the matches, so nothing is lost.
 */
export function splitArabic(text: string): string[] {
  return text.split(ARABIC_RUN)
}
