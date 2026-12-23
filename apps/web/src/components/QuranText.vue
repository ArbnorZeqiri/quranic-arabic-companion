<script setup lang="ts">
import { computed } from 'vue'
import type { QuranRef } from '@/content/schema'
import { forDisplay, getQuote } from '@/lib/quran'

// Not called `ref`: Vue keeps that name for itself.
const { place } = defineProps<{ place: QuranRef }>()
const text = computed(() => forDisplay(getQuote(place).join(' ')))
</script>

<template>
  <span class="quran" lang="ar" dir="rtl">{{ text }}</span>
</template>
