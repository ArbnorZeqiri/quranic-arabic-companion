<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { forDisplay, getWords, toArabicDigits } from '@/lib/quran'

// The words of an āyah of al-Kahf as buttons. `v-model` holds the index of the selected word.
const { ayah, explained } = defineProps<{
  ayah: number
  /** Marks these words when only some of them have an explanation. Without it, all have one. */
  explained?: (word: number) => boolean
}>()
const selected = defineModel<number>({ required: true })

const words = computed(() => getWords(18, ayah))
// Marking every word would only be noise.
const marks = computed(() => (explained && !words.value.every((_, i) => explained(i)) ? explained : undefined))

const buttons = useTemplateRef<HTMLButtonElement[]>('buttons')

// The āyah runs right to left, so ArrowLeft moves to the next word.
function onKey(event: KeyboardEvent, index: number) {
  const last = words.value.length - 1
  const moves: Record<string, number> = {
    ArrowLeft: Math.min(index + 1, last),
    ArrowRight: Math.max(index - 1, 0),
    Home: 0,
    End: last,
  }
  const next = moves[event.key]
  if (next === undefined) return
  event.preventDefault()
  selected.value = next
  buttons.value?.[next]?.focus()
}
</script>

<template>
  <div
    class="words quran"
    lang="ar"
    dir="rtl"
    role="toolbar"
    :aria-label="`Words of Sūrat al-Kahf, āyah ${ayah}. Use the arrow keys to move between words.`"
  >
    <!-- The space after each button lets the line break there. -->
    <template v-for="(word, i) in words" :key="i">
      <button
        ref="buttons"
        type="button"
        class="word"
        :class="{ 'is-selected': i === selected, 'is-explained': marks?.(i), 'is-plain': marks && !marks(i) }"
        :aria-pressed="i === selected"
        :tabindex="i === selected ? 0 : -1"
        @click="selected = i"
        @keydown="onKey($event, i)"
      >{{ forDisplay(word) }}</button>{{ ' ' }}
    </template>
    <span class="ayah-end" aria-hidden="true">{{ '\u06DD' + toArabicDigits(ayah) }}</span>
  </div>
</template>

<style scoped>
/* `--picked` is the colour of the selected word and `--mark` that of the line under it. The
   component that uses the picker sets both, because it knows the background. */
.words {
  line-height: 2.1;
  text-align: start;
  word-spacing: 0.08em;
}

.word {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  padding: 0 0.12em;
  margin: 0;
  cursor: pointer;
  border-radius: 0.25em;
  background-image: linear-gradient(var(--mark), var(--mark));
  background-repeat: no-repeat;
  background-position: 50% 92%;
  background-size: 0% 2px;
  transition: color 160ms ease, background-size 200ms ease;
}

/* A thin line under the words with an explanation, so the difference isn't only a colour. */
.word.is-explained {
  background-size: 80% 1px;
}

.word.is-plain {
  color: var(--ink-soft);
}

.word:hover,
.word.is-selected {
  color: var(--picked);
}

.word.is-selected {
  background-size: 80% 2px;
}

.ayah-end {
  color: var(--mark);
  padding-inline-start: 0.2em;
  white-space: nowrap;
}
</style>
