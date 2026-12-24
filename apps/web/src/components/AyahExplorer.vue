<script setup lang="ts">
import { computed, ref } from 'vue'
import MessageText from '@/components/MessageText.vue'
import WordPicker from '@/components/WordPicker.vue'
import { KAHF_PATH } from '@/content/pages'
import { kahf1, kahf1Meaning } from '@/data/kahf-1'
import { kahf1MeaningSq, kahf1Sq } from '@/data/kahf-1-sq'
import { language, messages } from '@/lib/language'

const t = messages.words
const { columns } = messages

const selected = ref(0)
const [words, meaning] = language === 'sq' ? [kahf1Sq, kahf1MeaningSq] : [kahf1, kahf1Meaning]
const analysis = computed(() => words.find((w) => w.token === selected.value))

const facts = [
  ['status', columns.Status],
  ['number', columns.Number],
  ['gender', columns.Gender],
  ['type', columns.Type],
  ['root', t.root],
] as const

function kindLabel(kind: string, pronoun?: boolean) {
  if (pronoun) return t.pronoun
  return kind
}
</script>

<template>
  <section class="explorer" aria-labelledby="explorer-title">
    <h2 id="explorer-title" class="visually-hidden">{{ t.explorer }}</h2>

    <WordPicker v-model="selected" class="ayah" :ayah="1" />

    <p class="meaning">{{ meaning }}</p>
    <p class="ref">
      <MessageText :text="t.explorerNote">
        <template #status="{ text }"><RouterLink to="#review-status">{{ text }}</RouterLink></template>
      </MessageText>
    </p>

    <div v-if="analysis" class="card" aria-live="polite">
      <article v-for="(part, p) in analysis.parts" :key="p" class="part">
        <header class="part-head">
          <span class="part-arabic ar" lang="ar" dir="rtl">{{ part.label }}</span>
          <span class="part-gloss">{{ part.gloss }}</span>
        </header>
        <dl class="facts">
          <div>
            <dt>{{ columns.Kind }}</dt>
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

    <p class="more"><RouterLink :to="KAHF_PATH">{{ t.exploreAll }}</RouterLink></p>
  </section>
</template>

<style scoped>
.explorer {
  margin-block-start: clamp(2.5rem, 6vw, 4.5rem);
}

.ayah {
  --picked: var(--gold-light);
  --mark: var(--gold);
  /* `vw` doesn't grow with the English size as `rem` does, so it is multiplied here */
  font-size: calc(clamp(1.9rem, 4.6vw * var(--english), 3.3rem) * var(--arabic-scale));
  color: var(--on-lapis);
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

.more {
  margin-block-start: 1.5rem;
  color: var(--paper);
}
</style>
