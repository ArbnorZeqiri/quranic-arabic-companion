<script setup lang="ts">
import MessageText from '@/components/MessageText.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import { ayahAnchor, ayahPath, chapterPath } from '@/content/pages'
import { bookTitle, messages } from '@/lib/language'
import { latinForDisplay } from '@/lib/latin'
import type { KahfPart } from '@/lib/kahf'
import { repoUrl } from '@/lib/site'

const t = messages.kahfPage

defineProps<{ parts: KahfPart[] }>()
</script>

<template>
  <div class="kahf wrap">
    <header>
      <h1>{{ latinForDisplay(messages.pages.kahf.title) }}</h1>
      <p class="lead">{{ t.lead }}</p>
    </header>

    <ReviewNotice>
      <MessageText :text="t.notice">
        <template #report="{ text }"><a :href="`${repoUrl}/issues/new`">{{ text }}</a></template>
      </MessageText>
    </ReviewNotice>

    <section
      v-for="{ book, chapter, coverage, ayat } in parts"
      :key="book.number"
      :aria-labelledby="`book-${book.number}`"
      class="accent"
      :style="{ '--book': book.accent }"
    >
      <h2 :id="`book-${book.number}`">{{ t.ayat(ayat[0]!, ayat.at(-1)!) }}</h2>
      <p>
        <MessageText :text="t.explains(coverage)">
          <template #book>
            <RouterLink :to="`${chapterPath(book.number, chapter)}#${ayahAnchor({ surah: 18, ayah: ayat[0]! })}`">{{ bookTitle(book) }}</RouterLink>
          </template>
        </MessageText>
      </p>
      <ul>
        <li v-for="ayah in ayat" :key="ayah">
          <RouterLink :to="ayahPath(ayah)"><span class="visually-hidden">{{ `${t.ayah} ` }}</span>{{ ayah }}</RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.kahf {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.5rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

h1 {
  font-size: clamp(min(1.9rem, var(--h1-most)), 4.4vw, 2.9rem);
  font-variation-settings: 'opsz' 60;
  letter-spacing: -0.01em;
}

.lead {
  margin-block-start: 1rem;
  font-size: 1.15rem;
  color: var(--ink-soft);
}

h2 {
  font-size: min(1.5rem, var(--h2-most));
}

section p {
  margin-block-start: 0.4rem;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(3rem, 1fr));
  gap: 0.5rem;
  max-inline-size: 46rem;
  margin: 1rem 0 0;
  padding: 0;
  list-style: none;
}

li a {
  display: grid;
  place-items: center;
  min-block-size: 3rem;
  border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--paper));
  border-radius: 3px;
  font-weight: 500;
  text-decoration: none;
}

li a:hover {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 8%, var(--paper));
}
</style>
