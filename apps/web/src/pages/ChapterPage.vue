<script setup lang="ts">
import { computed } from 'vue'
import BlockList from '@/components/reader/BlockList.vue'
import InlineText from '@/components/reader/InlineText.vue'
import MessageText from '@/components/MessageText.vue'
import ProgressNote from '@/components/ProgressNote.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import { bookPath, chapterPath } from '@/content/pages'
import type { Book, Chapter } from '@/content/schema'
import { findBook } from '@/lib/books'
import { bookTitle, chapterLabel, chapterTitle, messages } from '@/lib/language'
import { isRead, markAsRead } from '@/lib/progress'
import { useReadingPlace } from '@/lib/reading-place'
import { repoUrl } from '@/lib/site'

const t = messages.chapterPage

const { book, chapter } = defineProps<{ book: Book; chapter: Chapter }>()

useReadingPlace(() => chapter)

// A computed with a setter, so that `v-model` can read and change it like a plain `ref`.
const read = computed({
  get: () => isRead(book.number, chapter.id),
  set: (value) => markAsRead(book.number, chapter.id, value),
})

const index = computed(() => book.chapters.findIndex((c) => c.id === chapter.id))
const previous = computed(() => book.chapters[index.value - 1])
const next = computed(() => book.chapters[index.value + 1])
const nextBook = computed(() => findBook(book.number + 1))
const reportUrl = computed(
  () => `${repoUrl}/issues/new?title=${encodeURIComponent(messages.mistakeIn(chapterTitle(book, chapter)))}`,
)
</script>

<template>
  <div class="chapter wrap accent" :style="{ '--book': book.accent }">
    <header>
      <p class="crumbs">
        <RouterLink :to="bookPath(book.number)">{{ bookTitle(book) }}</RouterLink>
        <span v-if="chapterLabel(chapter.id)">{{ chapterLabel(chapter.id) }}</span>
      </p>
      <h1><InlineText :content="chapter.title" /></h1>
    </header>

    <nav v-if="chapter.sections.length" class="sections" aria-labelledby="sections-title">
      <p id="sections-title">{{ t.sections }}</p>
      <ul>
        <li v-for="section in chapter.sections" :key="section.id">
          <RouterLink :to="`#${section.id}`"><InlineText :content="section.title" /></RouterLink>
        </li>
      </ul>
    </nav>

    <article>
      <ReviewNotice>
        <MessageText :text="t.notice">
          <template #report="{ text }"><a :href="reportUrl">{{ text }}</a></template>
        </MessageText>
        </ReviewNotice>
      <BlockList :blocks="chapter.opening" />
      <section v-for="section in chapter.sections" :key="section.id" :aria-labelledby="section.id">
        <h2 :id="section.id"><InlineText :content="section.title" /></h2>
        <BlockList :blocks="section.blocks" />
      </section>
    </article>

    <div class="done">
      <label><input v-model="read" type="checkbox" /> {{ t.done }}</label>
      <ProgressNote class="note" />
    </div>

    <nav class="pager" :aria-label="t.pager">
      <RouterLink v-if="previous" :to="chapterPath(book.number, previous.id)" rel="prev">
        <span>{{ t.previous }}</span>
        <InlineText :content="previous.title" />
      </RouterLink>
      <RouterLink v-if="next" class="next" :to="chapterPath(book.number, next.id)" rel="next">
        <span>{{ t.next }}</span>
        <InlineText :content="next.title" />
      </RouterLink>
      <RouterLink v-else-if="nextBook" class="next" :to="bookPath(nextBook.number)">
        <span>{{ t.nextBook }}</span>
        {{ bookTitle(nextBook) }}
      </RouterLink>
      <RouterLink v-else class="next" :to="bookPath(book.number)">
        <span>{{ t.end }}</span>
        {{ t.contentsOf(bookTitle(book)) }}
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.chapter {
  display: grid;
  grid-template-columns: 14rem minmax(0, 46rem);
  grid-template-areas:
    '. header'
    'sections article'
    '. done'
    '. pager';
  gap: 2rem clamp(2rem, 5vw, 4.5rem);
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

header {
  grid-area: header;
}

.crumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1.25rem;
  font-size: var(--small);
  color: var(--ink-soft);
}

.crumbs a {
  color: var(--accent);
}

h1 {
  font-size: clamp(min(1.9rem, var(--h1-most)), 4.4vw, 2.9rem);
  font-variation-settings: 'opsz' 60;
  letter-spacing: -0.01em;
  margin-block-start: 0.75rem;
}

.sections {
  grid-area: sections;
  align-self: start;
  position: sticky;
  inset-block-start: 1.5rem;
  max-block-size: calc(100vh - 3rem);
  overflow-y: auto;
  font-size: var(--small);
  line-height: 1.45;
}

.sections p {
  font-weight: 600;
}

.sections ul {
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;
}

.sections a {
  display: block;
  padding-block: 0.35rem;
  color: var(--ink-soft);
  text-decoration: none;
}

.sections a:hover {
  color: var(--accent);
  text-decoration: underline;
}

article {
  grid-area: article;
}

/* `gap` sets the space between blocks in one place, so no block needs a margin. */
article,
article section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
}

/* more than on other pages, so the vowel marks of wrapped Arabic lines don't touch */
article {
  line-height: 1.8;
}

article section {
  margin-block-start: 1.75rem;
}

h2 {
  font-size: min(1.7rem, var(--h2-most));
  line-height: 1.3;
}

.done {
  grid-area: done;
  margin-block-start: 2rem;
}

.done label {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  inline-size: fit-content;
  padding: 0.65rem 1.1rem;
  border: 1px solid var(--accent);
  border-radius: 3px;
  font-weight: 500;
  cursor: pointer;
}

.done input {
  flex: none;
  inline-size: 1.25rem;
  block-size: 1.25rem;
  margin: 0;
  accent-color: var(--accent);
}

.note {
  margin-block-start: 0.6rem;
  color: var(--ink-soft);
}

.pager {
  grid-area: pager;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 1rem;
}

.pager a {
  padding: 0.9rem 1.1rem;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  font-weight: 500;
  line-height: 1.6;
  text-decoration: none;
  text-wrap: balance;
}

.pager a:hover {
  border-color: var(--accent);
  text-decoration: underline;
}

.pager span:first-child {
  display: block;
  font-size: var(--small);
  font-weight: 400;
  color: var(--ink-soft);
}

.next {
  text-align: end;
}

@media (max-width: 60rem) {
  .chapter {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'header' 'sections' 'article' 'done' 'pager';
  }

  .sections {
    position: static;
    max-block-size: none;
    inline-size: 100%;
    max-inline-size: var(--measure);
    padding-block: 0.9rem;
    border-block: 1px solid var(--paper-edge);
  }
}
</style>
