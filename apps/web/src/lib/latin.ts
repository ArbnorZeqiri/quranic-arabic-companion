/**
 * The books write hamzah as ʾ and ʿayn as ʿ. Literata draws both signs with so much space
 * around them that a word falls apart, so the reader shows the narrower ’ and ‘ instead.
 * This is for display only: the content keeps the exact signs.
 */
export function latinForDisplay(text: string): string {
  return text.replace(/\u02BE/g, '\u2019').replace(/\u02BF/g, '\u2018')
}
