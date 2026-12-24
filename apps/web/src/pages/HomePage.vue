<script setup lang="ts">
import { computed } from 'vue'
import AyahExplorer from '@/components/AyahExplorer.vue'
import BookShelf from '@/components/BookShelf.vue'
import ContinueLink from '@/components/ContinueLink.vue'
import ProgressNote from '@/components/ProgressNote.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import { bookPath } from '@/content/pages'
import type { Book } from '@/content/schema'
import { latinForDisplay } from '@/lib/latin'
import { lastPlace } from '@/lib/progress'
import { RECITER } from '@/lib/recitation'
import { repoUrl } from '@/lib/site'

/** The book that was open last, if there is one. */
const { lastBook } = defineProps<{ lastBook?: Book }>()
const last = computed(() => lastBook && lastPlace(lastBook))

const phases = [
  {
    name: 'Read',
    state: 'ready now',
    text: 'All six books in a clean reader that works offline, with an āyah explorer that shows what the books say about each āyah of Sūrat al-Kahf, search that ignores vowel marks, and the reference tables a click away.',
  },
  {
    name: 'Practise',
    state: 'ready now',
    text: 'Drills built from the books: name a word’s status, find its root, weigh it on the scale فَعَلَ, fill a verb’s row. Flashcards come back when you are about to forget them, and a daily goal keeps you going.',
  },
  {
    name: 'Ask',
    state: 'planned',
    text: 'An account that keeps your progress on every device, and a tutor that answers questions about a word only from the books, with a link to the chapter it came from.',
  },
]
</script>

<template>
  <div class="hero-ground">
    <section id="top" class="hero wrap" aria-labelledby="hero-title">
      <div class="hero-intro">
        <h1 id="hero-title">Understand the grammar of the Qur’an, one word at a time.</h1>
        <p class="lead">
          Six free books take you from your first noun to the irregular verb, and each one ends in
          Sūrat al-Kahf. Try it on the āyah below: select any word to see what it is and why its
          ending looks the way it does.
        </p>
        <div class="actions">
          <ContinueLink v-if="lastBook && last" class="btn btn-gold" :book="lastBook" :place="last" />
          <RouterLink v-else class="btn btn-gold" :to="bookPath(1)">Read Book 1</RouterLink>
          <RouterLink class="btn btn-line" to="#books">See all six books</RouterLink>
        </div>
        <ProgressNote class="actions-note" />
        <p class="actions-note">
          AI wrote the books, and
          <RouterLink to="#review-status">no teacher has checked them yet</RouterLink>.
        </p>
      </div>
      <AyahExplorer />
    </section>
  </div>

  <section id="books" class="section wrap" aria-labelledby="books-title">
    <h2 id="books-title">Six books, one sūrah</h2>
    <p class="section-lead">
      The books follow a fixed path: words, then their patterns, then sentences, then the harder
      forms of each. Every book closes with a stretch of Sūrat al-Kahf read with only what that
      book has taught, so by the end of Book 6 you have read all 110 āyāt.
    </p>
    <ReviewNotice id="review-status" class="notice">
      AI wrote the books and the word analyses, and no one who teaches Arabic has checked them. They
      were also reviewed with AI, which can miss mistakes, so compare anything important with a
      teacher or a trusted grammar book. The mistakes that this review found
      <a :href="`${repoUrl}/pull/14`">are corrected</a>, but PDFs without an edition date on the cover
      still contain them. Found another mistake?
      <a :href="`${repoUrl}/issues/new`">Report it on GitHub</a>.
    </ReviewNotice>
    <BookShelf />
  </section>

  <section id="roadmap" class="section section-rule wrap" aria-labelledby="roadmap-title">
    <h2 id="roadmap-title">What the app does, and what comes next</h2>
    <p class="section-lead">The app is being built around the books in three stages.</p>
    <ol class="phases">
      <li v-for="(phase, i) in phases" :key="phase.name">
        <span class="phase-step">Stage {{ i + 1 }}, {{ phase.state }}</span>
        <h3>{{ phase.name }}</h3>
        <p>{{ phase.text }}</p>
      </li>
    </ol>
  </section>

  <section id="sources" class="section section-rule wrap" aria-labelledby="sources-title">
    <h2 id="sources-title">Where the text comes from</h2>
    <div class="sources">
      <div>
        <h3>The Qur’an</h3>
        <p>
          Every āyah on this page is shown exactly as published by the King Fahd Complex for the
          Printing of the Holy Qur’an (Madinah muṣḥaf, riwāyah of Ḥafṣ), via
          <a href="https://quranenc.com/en/home">QuranEnc.com</a>. The text is checked automatically on
          every build and is never written or edited by AI. The PDFs are made from the same text.
        </p>
        <p>
          The stored text is an unmodified copy from
          <a href="https://github.com/risan/quran-json/tree/v3.1.2">quran-json 3.1.2</a> by Risan Bagja Pradana,
          licensed under
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
        </p>
      </div>
      <div>
        <h3>The translation</h3>
        <p>
          The pages of Sūrat al-Kahf show the English translation of the Noor International Center,
          version 1.1.2, from <a href="https://quranenc.com/en/browse/english_saheeh">QuranEnc.com</a>.
          It is shown unchanged and with its footnotes.
        </p>
      </div>
      <div>
        <h3>The recitation</h3>
        <p>
          On the same pages you can listen to each āyah, recited by {{ latinForDisplay(RECITER) }}. The
          recordings come from the <a href="https://quran.foundation">Quran Foundation</a> and play from
          its server, so your browser connects to it when you press “Listen”.
        </p>
      </div>
      <div>
        <h3>The books</h3>
        <p>
          AI wrote the books. The English meanings of āyāt in them are its own plain renderings, to
          explain the grammar. They are not a published translation.
        </p>
        <p>
          In the explanations and tables, AI also wrote out many phrases from āyāt, instead of
          copying them from the checked text.
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.notice {
  margin-block-end: 2.5rem;
}

.hero-ground {
  --focus: var(--gold);
  /* overlaps the header by a pixel, so that no line shows between the two */
  margin-block-start: -1px;
  background: var(--lapis);
  color: var(--on-lapis);
  padding-block-end: clamp(3rem, 7vw, 5.5rem);
}

.hero {
  padding-block-start: clamp(2rem, 6vw, 4.5rem);
}

.hero-intro {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 1.5rem 3.5rem;
  align-items: end;
}

h1 {
  font-size: var(--h1);
  font-variation-settings: 'opsz' 72;
  letter-spacing: -0.012em;
  max-width: 15ch;
}

.lead {
  font-size: 1.12rem;
  color: #d6dfec;
}

.actions-note {
  grid-column: 1 / -1;
  margin-block: 0;
  font-size: var(--small);
  color: #a9b9d3;
}

.actions-note a {
  color: inherit;
}

.actions {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: start;
  gap: 0.75rem;
}

.btn {
  display: inline-block;
  padding: 0.7rem 1.2rem;
  border-radius: 3px;
  font-weight: 500;
  text-decoration: none;
}

.btn-gold {
  background: var(--gold);
  color: var(--on-gold);
}

.btn-gold:hover {
  background: var(--gold-light);
}

.btn-line {
  border: 1px solid var(--on-lapis-line);
  color: var(--on-lapis);
}

.btn-line:hover {
  border-color: var(--on-lapis);
}

.section {
  padding-block: clamp(3.5rem, 8vw, 6rem);
}

.section-rule {
  border-block-start: 1px solid var(--paper-edge);
}

.section h2 {
  font-size: var(--h2);
  font-variation-settings: 'opsz' 48;
}

.section-lead {
  margin-block: 0.9rem 2.5rem;
  color: var(--ink-soft);
}

.phases {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 2rem 3rem;
}

.phases li {
  border-block-start: 2px solid var(--ink);
  padding-block-start: 1rem;
}

.phase-step {
  font-size: var(--small);
  color: var(--malachite);
  font-weight: 600;
}

.phases h3 {
  font-size: var(--h3);
  margin-block: 0.2rem 0.5rem;
}

.sources {
  margin-block-start: 1.5rem;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: 2rem 3.5rem;
}

.sources h3 {
  font-size: var(--h3);
  margin-block-end: 0.5rem;
}

.sources p + p {
  margin-block-start: 0.75rem;
}

@media (max-width: 48rem) {
  .hero-intro {
    grid-template-columns: 1fr;
  }
}
</style>
