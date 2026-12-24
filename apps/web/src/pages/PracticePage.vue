<script setup lang="ts">
import DailyGoal from '@/components/practice/DailyGoal.vue'
import ProgressNote from '@/components/ProgressNote.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import { decks } from '@/content/decks'
import { chapterLabel, deckPath, drillPath, PRACTICE_TITLE } from '@/content/pages'
import { drills } from '@/content/practice'
import type { ChapterPlace } from '@/content/reference'
import { countDue, countStarted } from '@/lib/card-schedule'
import { now } from '@/lib/clock'
import { latinForDisplay } from '@/lib/latin'
import { closeFinishedRounds, countRight } from '@/lib/practice-results'
import { byBook, findChapter } from '@/lib/reference'

closeFinishedRounds()

/** "Book 1, Chapters 2, 3, 4 and 5" or "Book 2, Chapter 1; Book 6, Chapter 1" */
function source(taughtIn: ChapterPlace[]): string {
  const list = new Intl.ListFormat('en-GB')
  return byBook(taughtIn.map(findChapter))
    .map(({ book, chapters }) => {
      const ids = chapters.map(({ id }) => id)
      const label = ids.length > 1 ? `Chapters ${list.format(ids)}` : chapterLabel(ids[0]!)
      return `Book ${book.number}, ${label}`
    })
    .join('; ')
}

/** "3 to repeat" or "12 started", or nothing for a deck that is new. */
function status(deck: string): string {
  const due = countDue(deck, now.value)
  const started = countStarted(deck)
  return due ? ` · ${due} to repeat` : started ? ` · ${started} started` : ''
}
</script>

<template>
  <div class="practice wrap">
    <header>
      <h1>{{ PRACTICE_TITLE }}</h1>
      <p>
        Short drills and flashcards, made from the tables of the six books. What you got wrong comes
        back later.
      </p>
      <ProgressNote class="progress" />
    </header>

    <DailyGoal />

    <section class="list" aria-labelledby="drills">
      <h2 id="drills">Drills</h2>
      <p>Ten questions at a time, most of them on the words of Sūrat al-Kahf.</p>
      <ul>
        <li v-for="drill in drills" :key="drill.id">
          <RouterLink :to="drillPath(drill)">
            <strong>{{ latinForDisplay(drill.title) }}</strong>
            <span>{{ drill.description }}</span>
            <span class="source">
              From {{ source(drill.taughtIn) }}<template v-if="countRight(drill.id)"> · {{ countRight(drill.id) }} right so far</template>
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <section class="list" aria-labelledby="cards">
      <h2 id="cards">Flashcards</h2>
      <p>
        Say the answer to yourself, look, and tell the app how well you knew it. It shows a card again
        just before you are likely to forget it.
      </p>
      <ul>
        <li v-for="deck in decks" :key="deck.id">
          <RouterLink :to="deckPath(deck)">
            <strong>{{ deck.title }}</strong>
            <span>{{ latinForDisplay(deck.description) }}</span>
            <span class="source">From {{ source(deck.taughtIn) }}{{ status(deck.id) }}</span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <ReviewNotice>
      AI wrote the books that the answers come from, and no one who teaches Arabic has checked them.
      Compare anything important with a teacher or a trusted grammar book.
    </ReviewNotice>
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
