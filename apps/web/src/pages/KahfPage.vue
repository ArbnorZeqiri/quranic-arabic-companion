<script setup lang="ts">
import ReviewNotice from '@/components/ReviewNotice.vue'
import { ayahAnchor, ayahPath, bookTitle, chapterPath } from '@/content/pages'
import { latinForDisplay } from '@/lib/latin'
import type { KahfPart } from '@/lib/kahf'
import { repoUrl } from '@/lib/site'

defineProps<{ parts: KahfPart[] }>()
</script>

<template>
  <div class="kahf wrap">
    <header>
      <h1>{{ latinForDisplay('Sūrat al-Kahf, āyah by āyah') }}</h1>
      <p class="lead">
        Each of the six books ends with a part of this sūrah. Choose an āyah to read a published
        translation and see what the books say about it. The first books explain more words than the
        later ones.
      </p>
    </header>

    <ReviewNotice>
      AI wrote the books’ renderings and the analyses, and no one who teaches Arabic has checked them.
      It did not write the translation. Compare anything important with a teacher or a trusted grammar
      book. Found a mistake?
      <a :href="`${repoUrl}/issues/new`">Report it on GitHub</a>.
    </ReviewNotice>

    <section
      v-for="{ book, chapter, coverage, ayat } in parts"
      :key="book.number"
      :aria-labelledby="`book-${book.number}`"
      class="accent"
      :style="{ '--book': book.accent }"
    >
      <h2 :id="`book-${book.number}`">Āyāt {{ ayat[0] }}–{{ ayat.at(-1) }}</h2>
      <p>
        <RouterLink :to="`${chapterPath(book.number, chapter)}#${ayahAnchor({ surah: 18, ayah: ayat[0]! })}`">{{ bookTitle(book) }}</RouterLink>
        explains {{ coverage }}.
      </p>
      <ul>
        <li v-for="ayah in ayat" :key="ayah">
          <RouterLink :to="ayahPath(ayah)"><span class="visually-hidden">Āyah </span>{{ ayah }}</RouterLink>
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
  font-size: clamp(1.9rem, 4.4vw, 2.9rem);
  font-variation-settings: 'opsz' 60;
  letter-spacing: -0.01em;
}

.lead {
  margin-block-start: 1rem;
  font-size: 1.15rem;
  color: var(--ink-soft);
}

h2 {
  font-size: 1.5rem;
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
