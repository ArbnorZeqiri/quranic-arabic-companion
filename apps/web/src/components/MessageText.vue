<script setup lang="ts">
import { computed } from 'vue'

/**
 * A message with something inside it that isn't plain text, such as "Go to <home>the home page</home>.".
 * The slot with the name of the tag draws that part, and gets the text between the tags.
 */
const { text } = defineProps<{ text: string }>()
const slots = defineSlots<Record<string, (props: { text: string }) => unknown>>()

// `split` also returns what the groups in the pattern match. So the list repeats: plain text, name
// of the tag, text inside the tag, plain text, and so on. `\1` is the same name again.
const pieces = computed(() => {
  const parts = text.split(/<(\w+)>(.*?)<\/\1>/)
  // A misspelled tag in a translation would otherwise lose its link, and nobody would notice.
  const unknown = parts.find((name, i) => i % 3 === 1 && !['em', 'ar'].includes(name) && !slots[name])
  if (unknown) throw new Error(`No slot for <${unknown}> in "${text}"`)
  return parts
})
</script>

<template>
  <template v-for="(piece, i) in pieces" :key="i">
    <template v-if="i % 3 === 0">{{ piece }}</template>
    <slot v-else-if="i % 3 === 1" :name="piece" :text="pieces[i + 1]!">
      <!-- Two tags that look the same everywhere, so the pages don't need a slot for them. -->
      <span v-if="piece === 'ar'" class="ar-inline" lang="ar" dir="rtl">{{ pieces[i + 1] }}</span>
      <em v-else>{{ pieces[i + 1] }}</em>
    </slot>
  </template>
</template>
