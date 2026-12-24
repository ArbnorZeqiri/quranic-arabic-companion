import type { Language } from '../content/schema.ts'
import { titlesIn } from '../content/titles.ts'
import { en, type Messages } from '../messages/en.ts'

// The tests run this file in plain Node too, which has no `import.meta.env` and no `location`.
const BASE = import.meta.env?.BASE_URL ?? '/'

/** Where the pages of a language start: `/` for English and `/sq/` for Albanian. */
export function baseOf(language: Language): string {
  return language === 'en' ? BASE : `${BASE}${language}/`
}

/**
 * The language of this page. It is part of the address, so it can't change while the page is open:
 * the link to the other language loads the app again.
 */
const { location } = globalThis as { location?: { pathname: string } }
export const language: Language = `${location?.pathname}/`.startsWith(baseOf('sq')) ? 'sq' : 'en'
export const otherLanguage: Language = language === 'en' ? 'sq' : 'en'

/**
 * The app's own text in the language of this page. `await` outside a function makes every file that
 * imports this one wait, so the text is there before any page needs it. English is always in the
 * first download, and Albanian is only loaded when a page needs it.
 *
 * Only this file and books.ts may wait like that, because main.ts has both before the app starts. In
 * a file that a page loads later, Safari before version 27 can hand out values that aren't there yet
 * (WebKit bug 242740).
 */
export const messages: Messages = language === 'sq' ? (await import('../messages/sq.ts')).sq : en

export const { bookTitle, chapterLabel, chapterTitle, deckTitle, drillTitle, topicTitle } = titlesIn(messages)
