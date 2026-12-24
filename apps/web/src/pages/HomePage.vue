<script setup lang="ts">
import { computed } from 'vue'
import AyahExplorer from '@/components/AyahExplorer.vue'
import BookShelf from '@/components/BookShelf.vue'
import ContinueLink from '@/components/ContinueLink.vue'
import MessageText from '@/components/MessageText.vue'
import ProgressNote from '@/components/ProgressNote.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import { bookPath } from '@/content/pages'
import type { Book } from '@/content/schema'
import { messages } from '@/lib/language'
import { lastPlace } from '@/lib/progress'
import { latinForDisplay } from '@/lib/latin'
import { RECITER } from '@/lib/recitation'
import { repoUrl } from '@/lib/site'

/** The book that was open last, if there is one. */
const { lastBook } = defineProps<{ lastBook?: Book }>()
const last = computed(() => lastBook && lastPlace(lastBook))

const t = messages.home
</script>

<template>
  <div class="hero-ground">
    <section id="top" class="hero wrap" aria-labelledby="hero-title">
      <div class="hero-intro">
        <h1 id="hero-title">{{ t.title }}</h1>
        <p class="lead">{{ t.lead }}</p>
        <div class="actions">
          <ContinueLink v-if="lastBook && last" class="btn btn-gold" :book="lastBook" :place="last" />
          <RouterLink v-else class="btn btn-gold" :to="bookPath(1)">{{ t.readFirst }}</RouterLink>
          <RouterLink class="btn btn-line" to="#books">{{ t.seeAll }}</RouterLink>
        </div>
        <ProgressNote class="actions-note" />
        <p class="actions-note">
          <MessageText :text="t.review">
            <template #status="{ text }"><RouterLink to="#review-status">{{ text }}</RouterLink></template>
          </MessageText>
        </p>
      </div>
      <AyahExplorer />
    </section>
  </div>

  <section id="books" class="section wrap" aria-labelledby="books-title">
    <h2 id="books-title">{{ t.booksTitle }}</h2>
    <p class="section-lead">{{ t.booksLead }}</p>
    <ReviewNotice id="review-status" class="notice">
      <MessageText :text="t.notice">
        <template #corrected="{ text }"><a :href="`${repoUrl}/pull/14`">{{ text }}</a></template>
        <template #report="{ text }"><a :href="`${repoUrl}/issues/new`">{{ text }}</a></template>
      </MessageText>
    </ReviewNotice>
    <BookShelf />
  </section>

  <section id="roadmap" class="section section-rule wrap" aria-labelledby="roadmap-title">
    <h2 id="roadmap-title">{{ t.roadmapTitle }}</h2>
    <p class="section-lead">{{ t.roadmapLead }}</p>
    <ol class="phases">
      <li v-for="(stage, i) in t.stages" :key="stage.name">
        <span class="phase-step">{{ t.stage(i + 1, stage.isReady) }}</span>
        <h3>{{ stage.name }}</h3>
        <p>{{ stage.text }}</p>
      </li>
    </ol>
  </section>

  <section id="sources" class="section section-rule wrap" aria-labelledby="sources-title">
    <h2 id="sources-title">{{ t.sourcesTitle }}</h2>
    <div class="sources">
      <div>
        <h3>{{ t.quranTitle }}</h3>
        <p>
          <MessageText :text="t.quran">
            <template #quranenc="{ text }"><a href="https://quranenc.com/en/home">{{ text }}</a></template>
          </MessageText>
        </p>
        <p>
          <MessageText :text="t.quranCopy">
            <template #json="{ text }"><a href="https://github.com/risan/quran-json/tree/v3.1.2">{{ text }}</a></template>
            <template #licence="{ text }"><a href="https://creativecommons.org/licenses/by-sa/4.0/">{{ text }}</a></template>
          </MessageText>
        </p>
      </div>
      <div>
        <h3>{{ t.translationTitle }}</h3>
        <p>
          <MessageText :text="t.translation">
            <template #quranenc="{ text }"><a :href="`https://quranenc.com/en/browse/${t.translationId}`">{{ text }}</a></template>
          </MessageText>
        </p>
      </div>
      <div>
        <h3>{{ t.recitationTitle }}</h3>
        <p>
          <MessageText :text="t.recitation(latinForDisplay(RECITER))">
            <template #foundation="{ text }"><a href="https://quran.foundation">{{ text }}</a></template>
          </MessageText>
        </p>
      </div>
      <div>
        <h3>{{ t.aboutBooksTitle }}</h3>
        <p>{{ t.aboutBooks }}</p>
        <p>{{ t.aboutPhrases }}</p>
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
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
