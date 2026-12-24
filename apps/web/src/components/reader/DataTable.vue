<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import InlineText from './InlineText.vue'
import type { Inline } from '@/content/schema'
import { messages } from '@/lib/language'

defineProps<{ header: Inline[][]; rows: Inline[][][] }>()

// A table that is wider than the screen scrolls in its own frame. Only then can the frame
// get the keyboard focus, so that the arrow keys scroll it.
const frame = useTemplateRef<HTMLElement>('frame')
const table = useTemplateRef<HTMLElement>('table')
const isWide = ref(false)
let observer: ResizeObserver | undefined

onMounted(() => {
  observer = new ResizeObserver(() => {
    if (frame.value) isWide.value = frame.value.scrollWidth > frame.value.clientWidth
  })
  if (frame.value) observer.observe(frame.value)
  if (table.value) observer.observe(table.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div
    ref="frame"
    class="frame"
    :class="{ 'is-wide': isWide }"
    :role="isWide ? 'region' : undefined"
    :aria-label="isWide ? messages.frame.wideTable : undefined"
    :tabindex="isWide ? 0 : undefined"
  >
    <table ref="table" :class="{ wide: header.length > 4 }">
      <thead>
        <tr>
          <component :is="cell.length ? 'th' : 'td'" v-for="(cell, i) in header" :key="i" :scope="cell.length ? 'col' : undefined">
            <InlineText :content="cell" />
          </component>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, i) in rows" :key="i">
          <td v-for="(cell, j) in row" :key="j"><InlineText :content="cell" /></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.frame.is-wide {
  overflow-x: auto;
}

/* The column headings stay in view while a long table scrolls past. "Sticky" works inside the
   nearest frame that scrolls. A wide table has its own, so there they move with the page. */
thead :is(th, td) {
  position: sticky;
  inset-block-start: 0;
  /* The line below is a background too, because the border of a row doesn't move with its cells. */
  background: linear-gradient(var(--accent) 0 0) bottom / 100% 2px no-repeat var(--surface);
}

table {
  border-collapse: collapse;
  min-inline-size: 100%;
  font-size: 0.95rem;
  line-height: 1.9;
}

th,
td {
  padding-block: 0.5rem;
  padding-inline: 0 1.1rem;
  text-align: start;
  vertical-align: baseline;
}

th:last-child,
td:last-child {
  padding-inline-end: 0;
}

/* In a table with many columns the first one, usually the word itself, stays in view while the
   rest scrolls. The last one, usually a note, keeps enough room for a sentence. */
.wide :is(th, td):first-child {
  position: sticky;
  inset-inline-start: 0;
  z-index: 1;
  background-color: var(--surface);
}

.wide :is(th, td):last-child {
  min-inline-size: 12rem;
}

tbody tr {
  border-block-end: 1px solid var(--paper-edge);
}

th {
  font-weight: 600;
  line-height: 1.35;
}
</style>
