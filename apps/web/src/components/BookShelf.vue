<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import PdfLink from '@/components/PdfLink.vue'
import { bookPath } from '@/content/pages'
import { books } from '@/data/books'
import { messages } from '@/lib/language'

const t = messages.shelf

const active = ref(0)
const tabs = useTemplateRef<HTMLButtonElement[]>('spines')
const book = computed(() => books[active.value]!)

function choose(i: number, focus = false) {
  active.value = i
  if (focus) tabs.value?.[i]?.focus()
}

function onKey(event: KeyboardEvent, i: number) {
  const last = books.length - 1
  const moves: Record<string, number> = {
    ArrowRight: i === last ? 0 : i + 1,
    ArrowLeft: i === 0 ? last : i - 1,
    Home: 0,
    End: last,
  }
  const next = moves[event.key]
  if (next === undefined) return
  event.preventDefault()
  choose(next, true)
}
</script>

<template>
  <div class="shelf-wrap">
    <div class="shelf" role="tablist" :aria-label="t.label">
      <button
        v-for="(b, i) in books"
        :id="`spine-${b.number}`"
        :key="b.number"
        ref="spines"
        type="button"
        role="tab"
        class="spine accent"
        :class="{ 'is-active': i === active }"
        :style="{ '--book': b.colour }"
        :aria-selected="i === active"
        :aria-controls="`book-panel`"
        :tabindex="i === active ? 0 : -1"
        @click="choose(i)"
        @keydown="onKey($event, i)"
      >
        <span class="spine-number">{{ b.number }}</span>
        <span class="spine-arabic ar" lang="ar">{{ b.arabic }}</span>
        <span class="spine-title">{{ t.books[b.number].title }}</span>
      </button>
    </div>

    <div
      id="book-panel"
      class="panel accent"
      role="tabpanel"
      :aria-labelledby="`spine-${book.number}`"
      :style="{ '--book': book.colour }"
    >
      <h3>{{ messages.bookTitle(book.number, t.books[book.number].title) }}</h3>
      <p class="summary">{{ t.books[book.number].summary }}</p>
      <dl class="meta">
        <div>
          <dt>{{ t.kahf }}</dt>
          <dd>{{ t.books[book.number].kahf }}</dd>
        </div>
        <div>
          <dt>{{ t.length }}</dt>
          <dd>{{ t.pages(book.pages) }}</dd>
        </div>
      </dl>
      <div class="actions">
        <RouterLink class="btn btn-main" :to="bookPath(book.number)">
          {{ t.read(book.number) }}
        </RouterLink>
        <PdfLink :file="book.file">{{ t.download(book.number) }}</PdfLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* The shelf looks at its own width, not at that of the window. In `@container`, `rem` grows with
   the English size, so larger titles get the layout for narrow screens sooner. */
.shelf-wrap {
  container-type: inline-size;
}

.shelf {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.5rem;
  align-items: end;
  padding-block-end: 0.75rem;
  border-block-end: 6px solid light-dark(var(--ink), var(--paper-edge));
}

.spine {
  --band: color-mix(in srgb, var(--gold) 85%, white);
  position: relative;
  min-block-size: 15rem;
  /* On a dark page this lighter line shows where the spine ends. */
  border: 1px solid var(--accent);
  border-radius: 3px 3px 0 0;
  background: var(--book);
  color: #fff;
  font: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 1.6rem 0.5rem 1.4rem;
  background-image:
    linear-gradient(var(--band), var(--band)),
    linear-gradient(var(--band), var(--band));
  background-size: 100% 2px, 100% 2px;
  background-position: 0 0.7rem, 0 calc(100% - 0.7rem);
  background-repeat: no-repeat;
  transition: transform 180ms ease;
}

.spine:nth-child(2) { min-block-size: 13.5rem; }
.spine:nth-child(3) { min-block-size: 12.5rem; }
.spine:nth-child(4) { min-block-size: 13.8rem; }
.spine:nth-child(5) { min-block-size: 12rem; }
.spine:nth-child(6) { min-block-size: 13.2rem; }

.spine.is-active {
  transform: translateY(-0.6rem);
}

.spine-number {
  font-size: 1.9rem;
  font-weight: 600;
  line-height: 1;
}

.spine-arabic {
  font-size: calc(1.35rem * var(--arabic-scale));
  line-height: 1.6;
  color: var(--gold-light);
  text-align: center;
}

.spine-title {
  font-size: 0.85rem;
  line-height: 1.3;
  text-align: center;
  opacity: 0.92;
}

.panel {
  margin-block-start: 2rem;
  border-inline-start: 4px solid var(--accent);
  padding-inline-start: 1.5rem;
}

.panel h3 {
  font-size: var(--h3);
}

.summary {
  margin-block-start: 0.6rem;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 2.5rem;
  margin: 1rem 0 1.25rem;
}

.meta dt {
  font-size: var(--small);
  color: var(--ink-soft);
}

.meta dd {
  margin: 0;
  font-weight: 500;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.btn {
  padding: 0.65rem 1.1rem;
  border: 1px solid var(--accent);
  border-radius: 3px;
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.btn:hover {
  background: color-mix(in srgb, var(--accent) 8%, var(--tint-base));
}

.btn-main {
  background: var(--accent);
  color: var(--on-accent);
}

.btn-main:hover {
  background: color-mix(in srgb, var(--accent) 85%, var(--ink));
}

@container (max-width: 37rem) {
  .shelf {
    grid-template-columns: 1fr;
    border-block-end: 0;
    gap: 0.35rem;
  }
  .spine,
  .spine:nth-child(n) {
    min-block-size: 0;
    flex-direction: row;
    justify-content: flex-start;
    gap: 1rem;
    padding: 0.8rem 1rem;
    border-radius: 3px;
    background-image: none;
  }
  .spine.is-active {
    transform: none;
    border-inline-start: 8px solid var(--gold);
  }
  .spine-number {
    font-size: 1.3rem;
    padding-inline-start: 0.6rem;
  }
  .spine-arabic {
    order: 3;
    margin-inline-start: auto;
    padding-inline-end: 0.6rem;
  }
}

/* Large text on a narrow phone: the Arabic title gets a line of its own. */
@container (max-width: 15rem) {
  .shelf {
    grid-template-columns: minmax(0, 1fr);
  }
  .spine,
  .spine:nth-child(n) {
    flex-wrap: wrap;
    gap: 0.6rem 1rem;
  }
  .spine-title {
    flex: 1;
    text-align: start;
  }
  .spine-arabic {
    flex-basis: 100%;
    text-align: end; /* on the right, because this element has no `dir` of its own */
  }
}
</style>
