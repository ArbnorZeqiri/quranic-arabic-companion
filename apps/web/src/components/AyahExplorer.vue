<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { forDisplay, getWords, toArabicDigits } from '@/lib/quran'
import { kahf1, kahf1Meaning } from '@/data/kahf-1'

const AYAH = 1
const words = getWords(18, AYAH)
const selected = ref(0)
const buttons = useTemplateRef<HTMLButtonElement[]>('wordButtons')

const analysis = computed(() => kahf1.find((w) => w.token === selected.value))

function select(index: number, focus = false) {
  selected.value = index
  if (focus) buttons.value?.[index]?.focus()
}

// The āyah runs right to left, so ArrowLeft moves to the next word.
function onKey(event: KeyboardEvent, index: number) {
  const last = words.length - 1
  const moves: Record<string, number> = {
    ArrowLeft: Math.min(index + 1, last),
    ArrowRight: Math.max(index - 1, 0),
    Home: 0,
    End: last,
  }
  const next = moves[event.key]
  if (next === undefined) return
  event.preventDefault()
  select(next, true)
}

const facts = [
  ['status', 'Status'],
  ['number', 'Number'],
  ['gender', 'Gender'],
  ['type', 'Type'],
  ['root', 'Root'],
] as const

function kindLabel(kind: string, pronoun?: boolean) {
  if (pronoun) return 'ism (pronoun)'
  return kind
}
</script>

<template>
  <section class="explorer" aria-labelledby="explorer-title">
    <h2 id="explorer-title" class="visually-hidden">Āyah explorer: Sūrat al-Kahf, āyah 1</h2>

    <div
      class="ayah quran"
      lang="ar"
      dir="rtl"
      role="toolbar"
      aria-label="Words of Sūrat al-Kahf, āyah 1. Use the arrow keys to move between words."
    >
      <button
        v-for="(word, i) in words"
        :key="i"
        ref="wordButtons"
        type="button"
        class="word"
        :class="{ 'is-selected': i === selected }"
        :aria-pressed="i === selected"
        :tabindex="i === selected ? 0 : -1"
        @click="select(i)"
        @keydown="onKey($event, i)"
      >{{ forDisplay(word) }}</button>
      <span class="ayah-end" aria-hidden="true">{{ '\u06DD' + toArabicDigits(AYAH) }}</span>
    </div>

    <p class="meaning">{{ kahf1Meaning }}</p>
    <p class="ref">
      Sūrat al-Kahf 18:1. Select a word to see how it works. AI wrote the
      meaning and the analysis, and
      <RouterLink to="#review-status">no teacher has checked them yet</RouterLink>.
    </p>

    <div v-if="analysis" class="card" aria-live="polite">
      <article v-for="(part, p) in analysis.parts" :key="p" class="part">
        <header class="part-head">
          <span class="part-arabic ar" lang="ar" dir="rtl">{{ part.label }}</span>
          <span class="part-gloss">{{ part.gloss }}</span>
        </header>
        <dl class="facts">
          <div>
            <dt>Kind</dt>
            <dd>{{ kindLabel(part.kind, part.pronoun) }}</dd>
          </div>
          <template v-for="[key, label] in facts" :key="key">
            <div v-if="part[key]">
              <dt>{{ label }}</dt>
              <dd :class="{ ar: key === 'root' }" :lang="key === 'root' ? 'ar' : undefined">{{ part[key] }}</dd>
            </div>
          </template>
        </dl>
        <p class="role">{{ part.role }}</p>
      </article>
    </div>
  </section>
</template>

<style scoped>
.explorer {
  margin-block-start: clamp(2.5rem, 6vw, 4.5rem);
}

.ayah {
  /* `vw` doesn't grow with the English size as `rem` does, so it is multiplied here */
  font-size: calc(clamp(1.9rem, 4.6vw * var(--english), 3.3rem) * var(--arabic-scale));
  line-height: 2.1;
  color: var(--on-lapis);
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
  background-image: linear-gradient(var(--gold), var(--gold));
  background-repeat: no-repeat;
  background-position: 50% 92%;
  background-size: 0% 2px;
  transition: color 160ms ease, background-size 200ms ease;
}

.word:hover {
  color: var(--gold-light);
}

.word.is-selected {
  color: var(--gold-light);
  background-size: 80% 2px;
}

.ayah-end {
  color: var(--gold);
  padding-inline-start: 0.2em;
}

.meaning {
  margin-block-start: 1rem;
  font-style: italic;
  font-size: 1.15rem;
  color: var(--on-lapis);
  max-width: 44rem;
}

.ref {
  margin-block-start: 0.35rem;
  font-size: var(--small);
  color: #a9b9d3;
}

.card {
  margin-block-start: 2rem;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: 1px;
  background: var(--lapis-line);
  border-block-start: 2px solid var(--gold);
}

.part {
  background: var(--lapis-deep);
  padding: 1.25rem 1.5rem 1.5rem;
  color: var(--on-lapis);
}

.part-head {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  flex-wrap: wrap;
}

.part-arabic {
  font-size: calc(2.2rem * var(--arabic-scale));
  line-height: 1.5;
  color: var(--gold-light);
}

.part-gloss {
  font-style: italic;
  color: var(--on-lapis-soft);
}

.facts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: 0.6rem 1.25rem;
  margin: 0.75rem 0 0;
}

.facts div {
  border-inline-start: 1px solid var(--lapis-line);
  padding-inline-start: 0.7rem;
}

.facts dt {
  font-size: 0.8rem;
  color: #9fb0cc;
}

.facts dd {
  margin: 0;
  font-weight: 500;
}

.facts dd.ar {
  font-size: calc(1.25rem * var(--arabic-scale));
  line-height: 1.5;
}

.role {
  margin-block-start: 0.9rem;
  color: #dbe3ef;
}
</style>
