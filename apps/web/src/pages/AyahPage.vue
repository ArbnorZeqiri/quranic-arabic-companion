<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BlockList from '@/components/reader/BlockList.vue'
import InlineText from '@/components/reader/InlineText.vue'
import QuranText from '@/components/QuranText.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import WordPicker from '@/components/WordPicker.vue'
import {
  ayahAnchor,
  ayahPath,
  ayahTitle,
  bookTitle,
  chapterPath,
  KAHF_AYAH_COUNT,
  KAHF_PATH,
} from '@/content/pages'
import type { AyahPageData } from '@/lib/kahf'
import { latinForDisplay } from '@/lib/latin'
import { toArabicDigits } from '@/lib/quran'
import { repoUrl } from '@/lib/site'

const { data } = defineProps<{ data: AyahPageData }>()

const isExplained = (word: number) => Boolean(data.words?.[word]?.length)
const hasCards = computed(() => data.words?.some((cards) => cards.length))

// Vue keeps this component when only the āyah in the address changes, so start again then.
const selected = ref(0)
watch(
  () => data.ayah,
  () => {
    selected.value = Math.max(data.words?.findIndex((cards) => cards.length) ?? 0, 0)
  },
  { immediate: true },
)
const cards = computed(() => data.words?.[selected.value] ?? [])

const chapterLink = computed(
  () => `${chapterPath(data.book.number, data.chapter.id)}#${ayahAnchor({ surah: 18, ayah: data.ayah })}`,
)
const others = computed(() => data.together.filter((ayah) => ayah !== data.ayah))
const reportUrl = computed(
  () => `${repoUrl}/issues/new?title=${encodeURIComponent(`Mistake in ${ayahTitle(data.ayah)}`)}`,
)
</script>

<template>
  <div class="page wrap accent" :style="{ '--book': data.book.accent }">
    <header>
      <p class="crumbs"><RouterLink :to="KAHF_PATH">All āyāt</RouterLink></p>
      <h1>{{ latinForDisplay(ayahTitle(data.ayah)) }}</h1>
    </header>

    <section class="verse" aria-label="The āyah">
      <WordPicker v-if="hasCards" v-model="selected" class="text" :ayah="data.ayah" :explained="isExplained" />
      <p v-else class="text" lang="ar" dir="rtl">
        <QuranText :place="{ surah: 18, ayah: data.ayah }" />
        <span class="quran ayah-end" aria-hidden="true">{{ '\u06DD' + toArabicDigits(data.ayah) }}</span>
      </p>
      <p class="meaning"><InlineText :content="data.meaning" /></p>
    </section>

    <section v-if="hasCards" aria-labelledby="word-title">
      <h2 id="word-title">The selected word</h2>
      <div class="cards" aria-live="polite">
        <article v-for="(card, i) in cards" :key="`${selected}-${i}`">
          <h3><InlineText :content="card.label" /></h3>
          <dl>
            <template v-if="card.root">
              <div>
                <dt>Root</dt>
                <dd><span class="ar-inline" lang="ar" dir="rtl">{{ card.root.root }}</span></dd>
              </div>
              <div v-if="card.root.family">
                <dt>Verb family</dt>
                <dd>{{ card.root.family }}</dd>
              </div>
            </template>
            <div v-for="(fact, j) in card.facts" :key="j" :class="{ note: fact.isNote }">
              <dt><InlineText :content="fact.name" /></dt>
              <dd><InlineText :content="fact.value" /></dd>
            </div>
          </dl>
        </article>
        <p v-if="!cards.length" class="none">
          The books don’t analyse this word on its own.
          <template v-if="data.blocks.length">The notes below may still mention it.</template>
          Words with a line under them have a card.
        </p>
      </div>
    </section>

    <section class="explanation" aria-labelledby="book-title">
      <h2 id="book-title">What Book {{ data.book.number }} says</h2>
      <p>
        For this part of the sūrah, <RouterLink :to="chapterLink">{{ bookTitle(data.book) }}</RouterLink>
        explains {{ data.coverage }}.
        <template v-if="others.length">
          It explains this āyah together with
          <template v-for="(ayah, i) in others" :key="ayah">
            <template v-if="i"> and </template><RouterLink :to="ayahPath(ayah)">āyah {{ ayah }}</RouterLink></template>.
        </template>
        <template v-if="data.words && !hasCards">Its table has no word from this āyah.</template>
      </p>
      <BlockList :blocks="data.blocks" />
      <details v-if="data.guide">
        <summary><InlineText :content="data.guide.title" /></summary>
        <BlockList :blocks="data.guide.blocks" />
      </details>
    </section>

    <ReviewNotice>
      AI wrote the meaning and the analysis, and no one who teaches Arabic has checked them. Compare
      anything important with a teacher or a trusted grammar book. Found a mistake?
      <a :href="reportUrl">Report it on GitHub</a>.
    </ReviewNotice>

    <nav class="pager" aria-label="Previous and next āyah">
      <RouterLink v-if="data.ayah > 1" :to="ayahPath(data.ayah - 1)" rel="prev">
        <span>Previous</span> Āyah {{ data.ayah - 1 }}
      </RouterLink>
      <RouterLink v-if="data.ayah < KAHF_AYAH_COUNT" class="next" :to="ayahPath(data.ayah + 1)" rel="next">
        <span>Next</span> Āyah {{ data.ayah + 1 }}
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  grid-template-columns: minmax(0, 46rem);
  justify-content: center;
  gap: 2.25rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
  line-height: 1.8;
}

.crumbs {
  font-size: var(--small);
  color: var(--accent);
}

h1 {
  font-size: clamp(1.7rem, 3.6vw, 2.3rem);
  letter-spacing: -0.01em;
  margin-block-start: 0.5rem;
}

h2 {
  font-size: 1.3rem;
}

.text {
  --picked: var(--accent);
  --mark: var(--accent);
  max-inline-size: none;
  font-size: calc(clamp(1.7rem, 5vw * var(--english), 2.3rem) * var(--arabic-scale));
  line-height: 2.2;
}

.ayah-end {
  color: var(--accent);
  white-space: nowrap;
}

.meaning {
  margin-block-start: 0.75rem;
  font-style: italic;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1rem;
  margin-block-start: 0.9rem;
}

.cards article {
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

.explanation {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
}

summary {
  inline-size: fit-content;
  cursor: pointer;
  font-weight: 500;
  color: var(--accent);
}

details[open] summary {
  margin-block-end: 0.75rem;
}

.pager {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.pager a {
  padding: 0.9rem 1.1rem;
  border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--paper));
  border-radius: 3px;
  font-weight: 500;
  line-height: 1.4;
  text-decoration: none;
}

.pager a:hover {
  border-color: var(--accent);
  text-decoration: underline;
}

.pager span {
  display: block;
  font-size: var(--small);
  font-weight: 400;
  color: var(--ink-soft);
}

.next {
  grid-column: 2;
  text-align: end;
}
</style>
