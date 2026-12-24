<script setup lang="ts">
import InlineText from '@/components/reader/InlineText.vue'
import type { WordCard } from '@/lib/kahf'
import { messages } from '@/lib/language'

/** What the books say about one word, or about one part of it. */
const { card } = defineProps<{ card: WordCard }>()
</script>

<template>
  <article>
    <h3><InlineText :content="card.label" /></h3>
    <dl>
      <template v-if="card.root">
        <div>
          <dt>{{ messages.words.root }}</dt>
          <dd><span class="ar-inline" lang="ar" dir="rtl">{{ card.root.root }}</span></dd>
        </div>
        <div v-if="card.root.family">
          <dt>{{ messages.words.family }}</dt>
          <dd>{{ card.root.family }}</dd>
        </div>
      </template>
      <div v-for="(fact, i) in card.facts" :key="i" :class="{ note: fact.isNote }">
        <dt><InlineText :content="fact.name" /></dt>
        <dd><InlineText :content="fact.value" /></dd>
      </div>
    </dl>
  </article>
</template>

<style scoped>
article {
  padding: 1rem 1.25rem 1.25rem;
  border-block-start: 3px solid var(--accent);
  background: color-mix(in srgb, var(--accent) 8%, var(--paper));
}

h3 {
  font-size: 1.5rem;
  font-weight: 400;
  line-height: 1.7;
}

dl {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
  gap: 0.6rem 1.25rem;
  margin: 0.5rem 0 0;
}

dt {
  font-size: 0.8rem;
  line-height: 1.4;
  color: var(--ink-soft);
}

dd {
  margin: 0;
  font-weight: 500;
  line-height: 1.6;
}

.note {
  grid-column: 1 / -1;
}

.note dd {
  font-weight: 400;
}
</style>
