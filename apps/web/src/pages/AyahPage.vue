<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AyahRecitation from '@/components/AyahRecitation.vue'
import BlockList from '@/components/reader/BlockList.vue'
import InlineText from '@/components/reader/InlineText.vue'
import MessageText from '@/components/MessageText.vue'
import QuranText from '@/components/QuranText.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import TranslationText from '@/components/TranslationText.vue'
import WordFacts from '@/components/WordFacts.vue'
import WordPicker from '@/components/WordPicker.vue'
import {
  ayahAnchor,
  ayahPath,
  chapterPath,
  KAHF_AYAH_COUNT,
  KAHF_PATH,
} from '@/content/pages'
import type { AyahPageData } from '@/lib/kahf'
import { bookTitle, messages } from '@/lib/language'
import { latinForDisplay } from '@/lib/latin'
import { toArabicDigits } from '@/lib/quran'
import { repoUrl } from '@/lib/site'

const t = messages.ayahPage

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
  () => `${repoUrl}/issues/new?title=${encodeURIComponent(messages.mistakeIn(messages.ayahTitle(data.ayah)))}`,
)
</script>

<template>
  <div class="page wrap accent" :style="{ '--book': data.book.accent }">
    <header>
      <p class="crumbs"><RouterLink :to="KAHF_PATH">{{ t.all }}</RouterLink></p>
      <h1>{{ latinForDisplay(messages.ayahTitle(data.ayah)) }}</h1>
    </header>

    <section class="verse" :aria-label="t.ayah">
      <WordPicker v-if="hasCards" v-model="selected" class="text" :ayah="data.ayah" :explained="isExplained" />
      <p v-else class="text" lang="ar" dir="rtl">
        <QuranText :place="{ surah: 18, ayah: data.ayah }" />
        <span class="quran ayah-end" aria-hidden="true">{{ '\u06DD' + toArabicDigits(data.ayah) }}</span>
      </p>
      <AyahRecitation :key="data.ayah" :place="{ surah: 18, ayah: data.ayah }" />
      <TranslationText :ayah="data.translation" :source="data.translationSource" />
    </section>

    <section v-if="hasCards" aria-labelledby="word-title">
      <h2 id="word-title">{{ t.word }}</h2>
      <div class="cards" aria-live="polite">
        <WordFacts v-for="(card, i) in cards" :key="`${selected}-${i}`" :card="card" />
        <p v-if="!cards.length" class="none">
          {{ t.noCard }}
          <template v-if="data.blocks.length">{{ t.noCardNotes }}</template>
          {{ t.noCardHint }}
        </p>
      </div>
    </section>

    <section class="explanation" aria-labelledby="book-title">
      <h2 id="book-title">{{ t.whatBookSays(data.book.number) }}</h2>
      <p>
        <MessageText :text="t.explains(data.coverage)">
          <template #book><RouterLink :to="chapterLink">{{ bookTitle(data.book) }}</RouterLink></template>
        </MessageText>
        {{ ' ' }}
        <MessageText v-if="others.length" :text="t.together">
          <template #others>
            <template v-for="(ayah, i) in others" :key="ayah">
              <template v-if="i">{{ ` ${t.and} ` }}</template><RouterLink :to="ayahPath(ayah)">{{ t.other(ayah) }}</RouterLink></template>
          </template>
        </MessageText>
        <template v-if="data.words && !hasCards">{{ ` ${t.noWord}` }}</template>
      </p>
      <p>{{ t.rendering }} <span class="meaning"><InlineText :content="data.meaning" /></span></p>
      <BlockList :blocks="data.blocks" />
      <details v-if="data.guide">
        <summary><InlineText :content="data.guide.title" /></summary>
        <BlockList :blocks="data.guide.blocks" />
      </details>
    </section>

    <ReviewNotice>
      <MessageText :text="t.notice">
        <template #report="{ text }"><a :href="reportUrl">{{ text }}</a></template>
        <template #quranenc="{ text }"><a href="https://quranenc.com/en/home/contact_us">{{ text }}</a></template>
      </MessageText>
    </ReviewNotice>

    <nav class="pager" :aria-label="t.pager">
      <RouterLink v-if="data.ayah > 1" :to="ayahPath(data.ayah - 1)" rel="prev">
        <span>{{ t.previous }}</span> {{ t.neighbour(data.ayah - 1) }}
      </RouterLink>
      <RouterLink v-if="data.ayah < KAHF_AYAH_COUNT" class="next" :to="ayahPath(data.ayah + 1)" rel="next">
        <span>{{ t.next }}</span> {{ t.neighbour(data.ayah + 1) }}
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
  font-size: clamp(min(1.7rem, var(--h1-most)), 3.6vw, 2.3rem);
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
  font-style: italic;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1rem;
  margin-block-start: 0.9rem;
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
  /* Two columns, or one when half the width is less than 7.5rem: with large text on a narrow phone.
     A column asks for a little less than half, so two always fit beside the gap, and never three. */
  grid-template-columns: repeat(auto-fill, minmax(max(min(100%, 7.5rem), 50% - 1rem), 1fr));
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
  grid-column-end: -1; /* the last column, also when there is only one */
  text-align: end;
}
</style>
