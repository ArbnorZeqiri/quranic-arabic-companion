<script setup lang="ts">
import { computed } from 'vue'
import PdfLink from '@/components/PdfLink.vue'
import InlineText from '@/components/reader/InlineText.vue'
import ContinueLink from '@/components/ContinueLink.vue'
import ProgressNote from '@/components/ProgressNote.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import { chapterLabel, chapterPath } from '@/content/pages'
import type { Book } from '@/content/schema'
import { latinForDisplay } from '@/lib/latin'
import { isRead, lastPlace } from '@/lib/progress'
import { repoUrl } from '@/lib/site'

const { book } = defineProps<{ book: Book }>()

const first = computed(() => book.chapters[0])
const last = computed(() => lastPlace(book))
</script>

<template>
  <div class="book wrap accent" :style="{ '--book': book.accent }">
    <header>
      <p class="number">Book {{ book.number }}</p>
      <h1>{{ latinForDisplay(book.title) }}</h1>
      <p class="arabic-title" lang="ar" dir="rtl">{{ book.arabicTitle }}</p>
      <p>{{ latinForDisplay(book.subtitle) }}</p>
      <div class="actions">
        <ContinueLink v-if="last" class="btn btn-main" :book="book" :place="last" />
        <RouterLink
          v-if="first"
          class="btn"
          :class="last ? 'btn-second' : 'btn-main'"
          :to="chapterPath(book.number, first.id)"
        >
          {{ last ? 'Start from the beginning' : 'Start reading' }}
        </RouterLink>
        <PdfLink class="btn-second" :file="book.pdf">Download the PDF</PdfLink>
      </div>
      <ProgressNote class="progress" />
    </header>

    <ReviewNotice>
      AI wrote this book, and no one who teaches Arabic has checked it. Compare anything important with
      a teacher or a trusted grammar book. Did you download the PDF before? If its cover shows no
      edition date, it contains
      <a :href="`${repoUrl}/pull/14`">mistakes that are corrected now</a>.
    </ReviewNotice>

    <section aria-labelledby="contents">
      <h2 id="contents">Contents</h2>
      <ol>
        <li v-for="chapter in book.chapters" :key="chapter.id">
          <span class="label">{{ chapterLabel(chapter.id) }}</span>
          <RouterLink :to="chapterPath(book.number, chapter.id)">
            <InlineText :content="chapter.title" />
          </RouterLink>
          <span v-if="isRead(book.number, chapter.id)" class="read"><span aria-hidden="true">✓</span> Read</span>
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.book {
  display: grid;
  gap: 2.5rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

.number {
  font-size: var(--small);
  color: var(--ink-soft);
}

h1 {
  font-size: clamp(2rem, 4.8vw, 3.2rem);
  font-variation-settings: 'opsz' 72;
  letter-spacing: -0.01em;
  margin-block-start: 0.3rem;
}

.arabic-title {
  inline-size: fit-content;
  margin-block: 0.4rem 0.2rem;
  font-size: calc(1.9rem * var(--arabic-scale));
  color: var(--accent);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: start;
  gap: 0.75rem;
  margin-block-start: 1.5rem;
}

.progress {
  margin-block-start: 0.75rem;
  color: var(--ink-soft);
}

.btn {
  padding: 0.65rem 1.1rem;
  border: 1px solid var(--accent);
  border-radius: 3px;
  font-weight: 500;
  text-decoration: none;
}

.btn-main {
  background: var(--accent);
  color: var(--on-accent);
}

.btn-main:hover {
  background: color-mix(in srgb, var(--accent) 85%, var(--ink));
}

.btn-second {
  color: var(--accent);
}

.btn-second:hover {
  background: color-mix(in srgb, var(--accent) 8%, var(--tint-base));
}

h2 {
  font-size: 1.7rem;
}

ol {
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  max-inline-size: 46rem;
}

li {
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr) auto;
  gap: 0.1rem 1rem;
  align-items: baseline;
  padding-block: 0.7rem;
  border-block-end: 1px solid var(--paper-edge);
}

.label {
  font-size: var(--small);
  color: var(--ink-soft);
}

li a {
  font-weight: 500;
}

.read {
  font-size: var(--small);
  font-weight: 600;
  color: var(--malachite);
}

@media (max-width: 40rem) {
  li {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .label {
    grid-column: 1 / -1;
  }

  .label:empty {
    display: none;
  }
}
</style>
