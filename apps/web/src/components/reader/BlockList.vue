<script setup lang="ts">
import { RouterLink } from 'vue-router'
import DataTable from './DataTable.vue'
import InlineText from './InlineText.vue'
import QuranText from '@/components/QuranText.vue'
import { ayahAnchor, ayahPath } from '@/content/pages'
import type { Block, Inline } from '@/content/schema'
import { getSurahName, toArabicDigits } from '@/lib/quran'

// Every kind of block in the schema has a branch below. In each branch TypeScript knows
// which kind it is, so `block.rows` is an error where there are no rows. A box holds more
// blocks, so this component also uses itself.
defineProps<{ blocks: Block[] }>()

/** One Arabic line is a formula with English words in it, which reads from left to right. */
const hasEnglish = (line: Inline[]) => line.some((node) => typeof node === 'string' && /[a-z]/i.test(node))
</script>

<template>
  <template v-for="(block, i) in blocks" :key="i">
    <p v-if="block.type === 'paragraph'" :class="{ lead: block.lead }">
      <InlineText :content="block.content" />
    </p>

    <component :is="`h${block.level}`" v-else-if="block.type === 'heading'" :id="block.id">
      <InlineText :content="block.content" />
    </component>

    <component
      :is="block.start === undefined ? 'ul' : 'ol'"
      v-else-if="block.type === 'list'"
      :start="block.start"
    >
      <li v-for="(item, j) in block.items" :key="j"><InlineText :content="item" /></li>
    </component>

    <DataTable v-else-if="block.type === 'table'" :header="block.header" :rows="block.rows" />

    <ul v-else-if="block.type === 'examples'" class="examples">
      <li v-for="(row, j) in block.rows" :key="j" :class="{ 'no-translit': !row.transliteration }">
        <span class="example-arabic" lang="ar" dir="rtl"><InlineText :content="row.arabic" /></span>
        <span v-if="row.transliteration" class="translit"><InlineText :content="row.transliteration" /></span>
        <span><InlineText :content="row.english" /></span>
      </li>
    </ul>

    <div v-else-if="block.type === 'arabic-line'" class="arabic-line">
      <p class="big-arabic" v-bind="hasEnglish(block.arabic) ? {} : { lang: 'ar', dir: 'rtl' }"><InlineText :content="block.arabic" /></p>
      <p v-if="block.english"><InlineText :content="block.english" /></p>
    </div>

    <figure v-else-if="block.type === 'ayah'" :id="ayahAnchor(block.ref)" class="ayah">
      <p class="ayah-text" lang="ar" dir="rtl">
        <QuranText :place="block.ref" />
        <span v-if="!block.ref.words" class="quran ayah-end" aria-hidden="true">{{ '\u06DD' + toArabicDigits(block.ref.ayah) }}</span>
      </p>
      <figcaption>
        <p class="meaning"><InlineText :content="block.meaning" /></p>
        <p class="place">
          <component :is="block.ref.surah === 18 ? RouterLink : 'span'" :to="ayahPath(block.ref.ayah)">
            {{ getSurahName(block.ref.surah) }} {{ block.ref.surah }}:{{ block.ref.ayah }}</component>
        </p>
      </figcaption>
    </figure>

    <div v-else class="box" :class="`box-${block.kind}`">
      <p class="box-title"><InlineText :content="block.title" /></p>
      <BlockList :blocks="block.blocks" />
    </div>
  </template>
</template>

<style scoped>
.lead {
  font-size: 1.15rem;
  color: var(--ink-soft);
}

h3 {
  font-size: var(--h3);
  line-height: 1.3;
  margin-block-start: 1rem;
}

h4 {
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.3;
  margin-block: 0.5rem 0;
}

ul,
ol {
  margin: 0;
  padding-inline-start: 1.4rem;
  max-inline-size: var(--measure);
}

li + li {
  margin-block-start: 0.4rem;
}

li::marker {
  color: var(--accent);
}

.examples {
  list-style: none;
  padding: 0;
  max-inline-size: none;
  border-block-start: 1px solid var(--paper-edge);
}

.examples li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 0.25rem 1.5rem;
  align-items: baseline;
  margin: 0;
  padding-block: 0.55rem;
  border-block-end: 1px solid var(--paper-edge);
}

.examples .no-translit {
  grid-template-columns: minmax(0, 1fr) minmax(0, 2.4fr);
}

.example-arabic {
  font-size: 1.15rem;
}

.translit {
  font-style: italic;
  color: var(--ink-soft);
}

.arabic-line {
  text-align: center;
  max-inline-size: var(--measure);
}

.arabic-line p {
  margin-inline: auto;
}

.arabic-line p + p {
  margin-block-start: 0.4rem;
}

.big-arabic {
  font-size: 1.5rem;
  line-height: 2;
}

.ayah {
  margin: 1.5rem 0 0;
}

.ayah-text {
  max-inline-size: none;
  /* `vw` doesn't grow with the English size as `rem` does, so it is multiplied here */
  font-size: calc(clamp(1.6rem, 5vw * var(--english), 2rem) * var(--arabic-scale));
  line-height: 2.2;
}

.ayah-end {
  color: var(--accent);
  white-space: nowrap;
}

.meaning {
  font-style: italic;
}

.place {
  font-size: var(--small);
  color: var(--ink-soft);
}

.box {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
  max-inline-size: calc(var(--measure) + 2.5rem);
  padding: 1.1rem 1.25rem 1.25rem;
  border-inline-start: 4px solid var(--accent);
  --surface: color-mix(in srgb, var(--accent) 8%, var(--tint-base));
  background: var(--surface);
}

.box-title {
  font-weight: 600;
  color: var(--accent);
}

.box-note,
.box-tip {
  border-inline-start-color: var(--malachite);
  --surface: color-mix(in srgb, var(--malachite) 9%, var(--tint-base));
}

.box-warn {
  border-inline-start-color: var(--brick);
  --surface: color-mix(in srgb, var(--brick) 8%, var(--tint-base));
}

.box-warn > .box-title {
  color: var(--brick);
}

.box-quran {
  border-inline-start-color: var(--gold);
  --surface: color-mix(in srgb, var(--gold) 14%, var(--tint-base));
}

@media (max-width: 40rem) {
  .examples li,
  .examples .no-translit {
    grid-template-columns: minmax(0, 1fr);
  }

  /* a full-width Arabic line above its transliteration and meaning */
  .example-arabic {
    display: block;
  }
}
</style>
