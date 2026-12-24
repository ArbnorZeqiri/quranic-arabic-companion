<script setup lang="ts" generic="T">
// `generic` gives the component a type parameter, like a class SearchGroup<T> in C#: the slot
// below receives the same type of item that the page passes in.
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'

import { messages } from '@/lib/language'

const { items } = defineProps<{ items: T[] }>()
defineSlots<{ title(): unknown; intro(): unknown; default(props: { item: T }): unknown }>()

const STEP = 20
const limit = ref(STEP)
// Another search starts with a short list again.
watch(() => items, () => (limit.value = STEP))
const shown = computed(() => items.slice(0, limit.value))

const list = useTemplateRef<HTMLElement>('list')
async function showMore() {
  const next = limit.value
  limit.value += STEP
  await nextTick()
  // The button may be gone now, so the keyboard focus goes to the first new result.
  list.value?.children[next]?.querySelector('a')?.focus()
}
</script>

<template>
  <section v-if="items.length">
    <h2><slot name="title" /> <span class="count">({{ items.length }})</span></h2>
    <slot name="intro" />
    <ul ref="list">
      <slot v-for="item in shown" :item="item" />
    </ul>
    <button v-if="items.length > limit" type="button" @click="showMore">
      {{ messages.searchPage.more(Math.min(STEP, items.length - limit)) }}
    </button>
  </section>
</template>

<style scoped>
h2 {
  font-size: min(1.5rem, var(--h2-most));
  line-height: 1.4;
}

.count {
  font-size: 1rem;
  font-weight: 400;
  color: var(--ink-soft);
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

/* The items come from the page, so their style reaches into the slot. */
ul > :slotted(li) {
  padding-block: 1rem;
  border-block-end: 1px solid var(--paper-edge);
}

button {
  margin-block-start: 1rem;
  padding: 0.6rem 1.1rem;
  border: 1px solid var(--ink-soft);
  border-radius: 3px;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

button:hover {
  border-color: var(--ink);
  text-decoration: underline;
}
</style>
