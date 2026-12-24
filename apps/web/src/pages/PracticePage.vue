<script setup lang="ts">
import DailyGoal from '@/components/practice/DailyGoal.vue'
import ProgressNote from '@/components/ProgressNote.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import { decks } from '@/content/decks'
import { deckPath, drillPath } from '@/content/pages'
import { drills } from '@/content/practice'
import type { ChapterPlace } from '@/content/reference'
import { countDue, countStarted } from '@/lib/card-schedule'
import { now } from '@/lib/clock'
import { chapterLabel, messages } from '@/lib/language'
import { latinForDisplay } from '@/lib/latin'
import { closeFinishedRounds, countRight } from '@/lib/practice-results'
import { byBook, findChapter } from '@/lib/reference'

const t = messages.practicePage
closeFinishedRounds()

/** "Book 1, Chapters 2, 3, 4 and 5" or "Book 2, Chapter 1; Book 6, Chapter 1" */
function source(taughtIn: ChapterPlace[]): string {
  const list = new Intl.ListFormat(messages.locale)
  return byBook(taughtIn.map(findChapter))
    .map(({ book, chapters }) => {
      const ids = chapters.map(({ id }) => id)
      const label = ids.length > 1 ? messages.chapters(list.format(ids)) : chapterLabel(ids[0]!)!
      return messages.bookPlace(book.number, label)
    })
    .join('; ')
}

/** "3 to repeat" or "12 started", or nothing for a deck that is new. */
function status(deck: string): string {
  const due = countDue(deck, now.value)
  const started = countStarted(deck)
  return due ? ` · ${t.toRepeat(due)}` : started ? ` · ${t.started(started)}` : ''
}
</script>

<template>
  <div class="practice wrap">
    <header>
      <h1>{{ messages.pages.practice.title }}</h1>
      <p>{{ t.lead }}</p>
      <ProgressNote class="progress" />
    </header>

    <DailyGoal />

    <section class="list" aria-labelledby="drills">
      <h2 id="drills">{{ t.drills }}</h2>
      <p>{{ t.drillsLead }}</p>
      <ul>
        <li v-for="drill in drills" :key="drill.id">
          <RouterLink :to="drillPath(drill)">
            <strong>{{ latinForDisplay(messages.drills[drill.id].title) }}</strong>
            <span>{{ messages.drills[drill.id].description }}</span>
            <span class="source">
              {{ t.from(source(drill.taughtIn)) }}<template v-if="countRight(drill.id)"> · {{ t.right(countRight(drill.id)) }}</template>
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <section class="list" aria-labelledby="cards">
      <h2 id="cards">{{ t.cards }}</h2>
      <p>{{ t.cardsLead }}</p>
      <ul>
        <li v-for="deck in decks" :key="deck.id">
          <RouterLink :to="deckPath(deck)">
            <strong>{{ messages.decks[deck.id].title }}</strong>
            <span>{{ latinForDisplay(messages.decks[deck.id].description) }}</span>
            <span class="source">{{ t.from(source(deck.taughtIn)) }}{{ status(deck.id) }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <ReviewNotice>{{ t.notice }}</ReviewNotice>
  </div>
</template>

<style scoped>
.practice {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.5rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

h1 {
  font-size: clamp(2rem, 4.8vw, 3.2rem);
  font-variation-settings: 'opsz' 72;
  letter-spacing: -0.01em;
  margin-block-end: 0.9rem;
}

.progress {
  margin-block-start: 0.75rem;
  color: var(--ink-soft);
}

.list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
}

.list h2 {
  font-size: 1.5rem;
}

/* As many columns as fit, each at least 20rem wide, or the whole width on a narrow screen. */
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
  gap: 1rem;
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;
}

li a {
  display: grid;
  align-content: start;
  gap: 0.25rem;
  block-size: 100%;
  padding: 1rem 1.2rem 1.1rem;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  text-decoration: none;
}

li a:hover {
  border-color: var(--ink);
}

li a:hover strong {
  text-decoration: underline;
}

strong {
  font-size: var(--h3);
  font-weight: 600;
  line-height: 1.3;
}

.source {
  font-size: var(--small);
  color: var(--ink-soft);
}
</style>
