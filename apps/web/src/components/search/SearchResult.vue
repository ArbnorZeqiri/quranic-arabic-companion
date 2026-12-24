<script setup lang="ts">
import { computed } from 'vue'
import MarkedText from './MarkedText.vue'
import InlineText from '@/components/reader/InlineText.vue'
import { ayahPath, bookPath, chapterPath } from '@/content/pages'
import { findBook } from '@/lib/books'
import { bookTitle, chapterLabel, messages } from '@/lib/language'
import type { PassageResult } from '@/lib/search'

const { result } = defineProps<{ result: PassageResult }>()

const shown = computed(() => result.show())
const link = computed(() => {
  const { book, chapter, anchor } = result.passage
  if (!chapter) return bookPath(book)
  return chapterPath(book, chapter) + (anchor ? `#${anchor}` : '')
})

const book = computed(() => findBook(result.passage.book)!)
const chapter = computed(() => book.value.chapters.find(({ id }) => id === result.passage.chapter))
const section = computed(() => chapter.value?.sections.find(({ id }) => id === result.passage.section))
/** The heading that is already the title of this result, so it isn't shown twice. */
const heading = computed(() => (result.isWord ? undefined : (result.passage.anchor ?? result.passage.chapter)))
// "Introduction" is enough: the title only says it again.
const showsChapterTitle = computed(() => ![heading.value, 'introduction'].includes(chapter.value?.id))
</script>

<template>
  <li>
    <h3>
      <RouterLink :to="link"><MarkedText :runs="shown.title" /></RouterLink>
    </h3>
    <p class="place">
      <span>{{ bookTitle(book) }}</span>
      <span v-if="chapter">
        {{ chapterLabel(chapter.id) }}<template v-if="showsChapterTitle"
          ><template v-if="chapterLabel(chapter.id)">: </template><InlineText :content="chapter.title"
        /></template>
      </span>
      <span v-if="section && section.id !== heading"><InlineText :content="section.title" /></span>
    </p>
    <p v-if="shown.excerpt.length" class="excerpt"><MarkedText :runs="shown.excerpt" /></p>
    <p v-if="result.passage.ayah" class="more">
      <RouterLink :to="ayahPath(result.passage.ayah)">{{ messages.searchPage.goToAyah(result.passage.ayah) }}</RouterLink>
    </p>
  </li>
</template>

<style scoped>
h3 {
  font-size: 1.15rem;
  /* room for the vowel marks of an Arabic title */
  line-height: 1.5;
}

/* below the vowel marks of an Arabic title, not through them */
h3 a {
  text-underline-offset: 0.5em;
  text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
}

h3 a:hover {
  text-decoration-color: currentColor;
}

.place {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1.25rem;
  font-size: var(--small);
  color: var(--ink-soft);
}

.excerpt {
  margin-block-start: 0.35rem;
  line-height: 1.8;
}

.more {
  margin-block-start: 0.25rem;
  font-size: var(--small);
}
</style>
