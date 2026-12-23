<script setup lang="ts">
import AyahExplorer from '@/components/AyahExplorer.vue'
import BookShelf from '@/components/BookShelf.vue'

const base = import.meta.env.BASE_URL
const repoUrl = import.meta.env.VITE_REPO_URL ?? 'https://github.com/'

const phases = [
  {
    name: 'Read',
    text: 'All six books in a clean reader that works offline, with an āyah explorer that shows what the books say about each āyah of Sūrat al-Kahf, search that ignores vowel marks, and the reference tables a click away.',
  },
  {
    name: 'Practise',
    text: 'Drills built from the books: name a word’s status, find its root, weigh it on the scale فَعَلَ, recite a verb family’s row. Flashcards that come back when you are about to forget them.',
  },
  {
    name: 'Ask',
    text: 'An account that keeps your progress on every device, and a tutor that answers questions about a word only from the books, with a link to the chapter it came from.',
  },
]
</script>

<template>
  <a class="skip" href="#main">Skip to content</a>

  <div class="hero-ground">
    <header class="site-header wrap">
      <a class="wordmark" href="#top">Qur’anic Arabic Companion</a>
      <nav aria-label="Main">
        <a href="#books">Books</a>
        <a href="#roadmap">Roadmap</a>
        <a href="#sources">Sources</a>
      </nav>
    </header>

    <main id="main">
      <section id="top" class="hero wrap" aria-labelledby="hero-title">
        <div class="hero-intro">
          <h1 id="hero-title">Understand the grammar of the Qur’an, one word at a time.</h1>
          <p class="lead">
            Six free books take you from your first noun to the irregular verb, and each one ends in
            Sūrat al-Kahf. Try it on the āyah below: select any word to see what it is and why its
            ending looks the way it does.
          </p>
          <div class="actions">
            <a class="btn btn-gold" :href="`${base}books/Book-1-Foundations.pdf`" download>Download Book 1</a>
            <a class="btn btn-line" href="#books">See all six books</a>
          </div>
          <p class="actions-note">
            AI wrote the books, and
            <a href="#review-status">no teacher has checked them yet</a>.
          </p>
        </div>
        <AyahExplorer />
      </section>
    </main>
  </div>

  <section id="books" class="section wrap" aria-labelledby="books-title">
    <h2 id="books-title">Six books, one sūrah</h2>
    <p class="section-lead">
      The books follow a fixed path: words, then their patterns, then sentences, then the harder
      forms of each. Every book closes with a stretch of Sūrat al-Kahf read with only what that
      book has taught, so by the end of Book 6 you have read all 110 āyāt.
    </p>
    <p id="review-status" class="notice">
      <strong>Written by AI, not checked by a teacher yet.</strong> AI wrote the books and the word
      analyses, and no one who teaches Arabic has checked them. They were also reviewed with AI,
      which can miss mistakes, so compare anything important with a teacher or a trusted grammar
      book. The PDFs still contain the mistakes that this review found: see <a :href="`${repoUrl}/pull/14`">what was corrected</a>.
      Found another mistake?
      <a :href="`${repoUrl}/issues/new`">Report it on GitHub</a>.
    </p>
    <BookShelf />
  </section>

  <section id="roadmap" class="section section-rule wrap" aria-labelledby="roadmap-title">
    <h2 id="roadmap-title">What the app will do</h2>
    <p class="section-lead">The books come first. The app is being built around them in three stages.</p>
    <ol class="phases">
      <li v-for="(phase, i) in phases" :key="phase.name">
        <span class="phase-step">Stage {{ i + 1 }}</span>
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
          every build and is never written or edited by AI. This check doesn’t cover the PDFs.
        </p>
        <p>
          The stored text is an unmodified copy from
          <a href="https://github.com/risan/quran-json/tree/v3.1.2">quran-json 3.1.2</a> by Risan Bagja Pradana,
          licensed under
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
        </p>
      </div>
      <div>
        <h3>The books</h3>
        <p>
          AI wrote the books. The English meanings of āyāt in them are its own plain renderings, to
          explain the grammar. They are not a published translation.
        </p>
        <p>
          In the explanations and tables, AI also wrote out many phrases from āyāt itself instead of
          copying them from the checked text. In Book 4’s PDF, a word from 18:50 on page 16 is missing
          the letter fa.
        </p>
      </div>
    </div>
  </section>

  <footer class="site-footer">
    <div class="wrap footer-inner">
      <p class="ar footer-ar" lang="ar" dir="rtl">رَبِّ زِدْنِي عِلْمًا</p>
      <p>
        Fonts: Amiri, Amiri Quran and Literata, under the SIL Open Font License.
        <a :href="repoUrl">Source code on GitHub</a>
      </p>
    </div>
  </footer>
</template>

<style scoped>
.notice {
  max-inline-size: var(--measure);
  margin-block: 0 2.5rem;
  scroll-margin-block-start: 1rem;
  padding: 0.9rem 1.1rem;
  border-inline-start: 3px solid var(--gold);
  background: var(--paper-edge);
}

.skip {
  position: absolute;
  inset-inline-start: 1rem;
  top: -3rem;
  background: var(--gold);
  color: var(--ink);
  padding: 0.5rem 0.9rem;
  z-index: 10;
}
.skip:focus {
  top: 1rem;
}

.hero-ground {
  background: var(--lapis);
  color: var(--paper);
  padding-block-end: clamp(3rem, 7vw, 5.5rem);
}

.site-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem 2rem;
  padding-block: 1.5rem;
}

.wordmark {
  font-weight: 600;
  font-size: 1.1rem;
  text-decoration: none;
  color: var(--paper);
}

nav {
  display: flex;
  gap: 1.5rem;
}

nav a {
  text-decoration: none;
  color: #c3cfe2;
}

nav a:hover {
  color: var(--paper);
  text-decoration: underline;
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
  color: var(--ink);
}

.btn-gold:hover {
  background: var(--gold-light);
}

.btn-line {
  border: 1px solid #6f87b0;
  color: var(--paper);
}

.btn-line:hover {
  border-color: var(--paper);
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

.site-footer {
  background: var(--ink);
  color: #b9c4d4;
  padding-block: 2.5rem;
  font-size: var(--small);
}

.footer-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 2rem;
}

.footer-ar {
  font-size: 1.6rem;
  color: var(--gold-light);
}

@media (max-width: 48rem) {
  .hero-intro {
    grid-template-columns: 1fr;
  }
}
</style>
