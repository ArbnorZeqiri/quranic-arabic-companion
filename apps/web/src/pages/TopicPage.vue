<script setup lang="ts">
import { computed, ref } from 'vue'
import BlockList from '@/components/reader/BlockList.vue'
import InlineText from '@/components/reader/InlineText.vue'
import MessageText from '@/components/MessageText.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import { chapterPath, REFERENCE_PATH } from '@/content/pages'
import { glossary, type Topic } from '@/content/reference'
import type { Block } from '@/content/schema'
import { filterRows } from '@/lib/filter'
import { bookTitle, chapterLabel, messages, topicTitle } from '@/lib/language'
import type { ReferenceTable } from '@/lib/reference'
import { repoUrl } from '@/lib/site'

const t = messages.topicPage

const { topic, tables } = defineProps<{ topic: Topic; tables: ReferenceTable[] }>()

const reportUrl = computed(
  () => `${repoUrl}/issues/new?title=${encodeURIComponent(messages.mistakeIn(topicTitle(topic)))}`,
)

// Only the glossary has a box to filter its rows. A table without a match is left out.
const hasFilter = computed(() => topic.id === glossary.id)
const query = ref('')
const shown = computed(() =>
  tables
    .map((table) => ({
      ...table,
      blocks: hasFilter.value ? filterRows(table.section.blocks, query.value) : table.section.blocks,
    }))
    .filter((table) => table.blocks.length > 0),
)

const total = computed(() => countRows(tables.flatMap((table) => table.section.blocks)))
const found = computed(() => countRows(shown.value.flatMap((table) => table.blocks)))

function countRows(blocks: Block[]): number {
  return blocks.reduce((sum, block) => sum + (block.type === 'table' ? block.rows.length : 0), 0)
}
</script>

<template>
  <div class="topic wrap">
    <header>
      <p class="crumbs"><RouterLink :to="REFERENCE_PATH">{{ messages.pages.reference.title }}</RouterLink></p>
      <h1>{{ messages.topics[topic.id] }}</h1>
    </header>

    <ReviewNotice>
      <MessageText :text="t.notice">
        <template #report="{ text }"><a :href="reportUrl">{{ text }}</a></template>
      </MessageText>
    </ReviewNotice>

    <div v-if="hasFilter" class="filter">
      <label for="filter">{{ t.find }}</label>
      <!-- Not `v-model`: on many phone keyboards it only updates when a word is finished. -->
      <input
        id="filter"
        type="search"
        :value="query"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        aria-describedby="filter-hint"
        @input="query = ($event.target as HTMLInputElement).value"
      />
      <p id="filter-hint">{{ t.findHint }}</p>
      <p role="status">{{ found === 0 ? t.noMatch : t.matches(found, total) }}</p>
    </div>

    <section
      v-for="{ book, chapter, section, taughtIn, blocks } in shown"
      :key="`${book.number}-${section.id}`"
      :aria-labelledby="section.id"
      class="accent"
      :style="{ '--book': book.accent }"
    >
      <div>
        <h2 :id="section.id"><InlineText :content="section.title" /></h2>
        <p class="source">
          {{ t.from }}
          <RouterLink :to="`${chapterPath(book.number, chapter.id)}#${section.id}`">
            {{ bookTitle(book) }}, {{ messages.partNames[chapter.id] ?? chapter.id }}</RouterLink>
        </p>
      </div>

      <BlockList :blocks="blocks" />

      <div v-if="taughtIn.length > 0" class="taught">
        <p :id="`${section.id}-taught`">{{ t.explainedIn }}</p>
        <ul :aria-labelledby="`${section.id}-taught`">
          <li v-for="place in taughtIn" :key="chapterPath(place.book.number, place.chapter.id)">
            <RouterLink :to="chapterPath(place.book.number, place.chapter.id)">
              {{ messages.bookPlace(place.book.number, chapterLabel(place.chapter.id)!) }}:
              <InlineText :content="place.chapter.title" />
            </RouterLink>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<style scoped>
.topic {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

.crumbs {
  font-size: var(--small);
}

h1 {
  font-size: clamp(min(1.9rem, var(--h1-most)), 4.4vw, 2.9rem);
  font-variation-settings: 'opsz' 60;
  letter-spacing: -0.01em;
  margin-block-start: 0.9rem;
}

.filter {
  display: grid;
  gap: 0.35rem;
  max-inline-size: var(--measure);
}

.filter label {
  font-weight: 600;
}

.filter input {
  inline-size: 100%;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--ink-soft);
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: inherit;
}

.filter p {
  font-size: var(--small);
  color: var(--ink-soft);
}

section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  /* as wide as in the chapters, but a table with many columns may fill the page */
  inline-size: fit-content;
  min-inline-size: min(100%, 46rem);
  max-inline-size: 100%;
  gap: 1.25rem;
  margin-block-start: 1rem;
  /* as in the chapters, so the vowel marks of wrapped Arabic lines don't touch */
  line-height: 1.8;
}

h2 {
  font-size: min(1.7rem, var(--h2-most));
  /* room for the vowel marks of an Arabic word in the title */
  line-height: 1.5;
}

.source,
.taught {
  font-size: var(--small);
  color: var(--ink-soft);
}

.source a,
.taught a {
  color: var(--accent);
}

.taught ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.taught li {
  padding-block: 0.15rem;
}
</style>
