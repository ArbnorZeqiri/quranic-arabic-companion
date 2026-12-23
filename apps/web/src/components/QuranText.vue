<script setup lang="ts">
import { computed } from 'vue'
import type { QuranRef } from '@/content/schema'
import { forDisplay, getQuote } from '@/lib/quran'

// Not called `ref`: Vue keeps that name for itself.
const { place, marked } = defineProps<{
  place: QuranRef
  /** Index of each word of the quote to mark, for search results. */
  marked?: number[]
}>()
const text = computed(() => forDisplay(getQuote(place).join(' ')))
const words = computed(() => (marked?.length ? getQuote(place).map(forDisplay) : undefined))
</script>

<template>
  <span v-if="!words" class="quran" lang="ar" dir="rtl">{{ text }}</span>
  <!-- Whole words only: a mark inside a word could break the joining of its letters. -->
  <span v-else class="quran" lang="ar" dir="rtl"
    ><template v-for="(word, i) in words" :key="i"
      >{{ i ? ' ' : '' }}<mark v-if="marked?.includes(i)">{{ word }}</mark
      ><template v-else>{{ word }}</template></template
    ></span
  >
</template>
