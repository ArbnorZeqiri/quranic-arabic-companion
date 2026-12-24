import { titlesIn } from '../content/titles.ts'
import { en, type Messages } from '../messages/en.ts'

/** The app's own text in the language of this page. */
export const messages: Messages = en

export const { bookTitle, chapterLabel, chapterTitle, deckTitle, drillTitle, topicTitle } = titlesIn(messages)
