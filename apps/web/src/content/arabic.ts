/** Every Arabic character except "،" and "؛". */
const ARABIC_WORD = '[\\u0600-\\u060B\\u060D-\\u061A\\u061C-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF]+'
/**
 * Arabic words with only spaces, commas or "…" between them. A phrase must stay in one piece:
 * two pieces next to each other would be shown in left-to-right order. For the same reason a
 * comma before or after a phrase is a piece of its own: it belongs to the English around it.
 */
const ARABIC_RUN = new RegExp(`([،؛]|…?${ARABIC_WORD}(?:[ …،؛]+${ARABIC_WORD})*…?)`)

/**
 * Divides text into Latin and Arabic parts, in turn: the Arabic is at the odd positions.
 * split() with a capture group keeps the matches, so nothing is lost.
 */
export function splitArabic(text: string): string[] {
  return text.split(ARABIC_RUN)
}
