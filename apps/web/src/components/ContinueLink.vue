<script setup lang="ts">
import InlineText from '@/components/reader/InlineText.vue'
import type { Book } from '@/content/schema'
import { chapterLabel, messages } from '@/lib/language'
import type { LastPlace } from '@/lib/progress'
import { continuePath } from '@/lib/reading-place'

defineProps<{ book: Book; place: LastPlace }>()
</script>

<template>
  <RouterLink :to="continuePath(book.number, place.chapter.id)">
    {{ messages.progress.continue }}
    {{ [messages.book(book.number), chapterLabel(place.chapter.id)].filter(Boolean).join(', ') }}
    <span><InlineText :content="place.chapter.title" /></span>
    <span v-if="place.section">{{ messages.progress.section }} <InlineText :content="place.section.title" /></span>
  </RouterLink>
</template>

<style scoped>
span {
  display: block;
  font-size: var(--small);
  font-weight: 400;
}

/* The Arabic in a title is a span too, inside the one for the line. */
span :deep(span) {
  display: inline;
}
</style>
