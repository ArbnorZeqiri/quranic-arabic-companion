<script setup lang="ts">
import { PRACTICE_PATH, privacyPage } from '@/content/pages'
import { repoUrl } from '@/lib/site'
</script>

<!-- Every sentence here must be true. If the app saves something new or contacts another server,
     change this page and its date. `test/privacy.test.ts` notices most such changes. -->
<template>
  <div class="privacy wrap">
    <header>
      <h1>{{ privacyPage.title }}</h1>
      <p>This app has no accounts, no cookies, no advertisements and no tracking.</p>
      <p class="date">Last changed on <time datetime="2026-12-24">24 December 2026</time></p>
    </header>

    <section aria-labelledby="device">
      <h2 id="device">What stays on your device</h2>
      <p>The app saves these things in your browser and doesn’t send them to anyone:</p>
      <ul>
        <li>your place in each book, and the chapters you have marked as read</li>
        <li>
          which drill questions you got right or wrong, how well you know each flashcard, when you first
          and last saw it, and when it comes back
        </li>
        <li>
          your daily goal, when you last studied and for how long on that day, and the days on which you
          reached the goal
        </li>
        <li>your text sizes, and your choice of light or dark</li>
        <li>a copy of the app, so that you can read without a connection</li>
      </ul>
      <p>
        When you have made progress, the <RouterLink :to="PRACTICE_PATH">Practise page</RouterLink> has a
        button “Reset progress”. It deletes your places and the marks of the chapters you have read, your
        results in the drills and flashcards, and your study days. It keeps your daily goal, your settings
        and the copy of the app. To remove everything, delete the data of this site in the settings of
        your browser.
      </p>
      <p>Your browser’s own history and cache can also keep your searches and the recordings you played.</p>
    </section>

    <section aria-labelledby="others">
      <h2 id="others">What others can see</h2>
      <ul>
        <li>
          <strong>GitHub</strong> hosts this site. Your browser contacts GitHub when you open the site,
          and when you come back to it, to look for a new version. GitHub can see which page you open, and
          <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection">records your IP address</a>
          for security. See
          <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>.
        </li>
        <li>
          <strong>Your searches</strong> run on your device. But the words are part of the page’s
          address. So GitHub receives them when your browser loads that address, for example when you
          reload a search or open a link to one.
        </li>
        <li>
          <strong>The Quran Foundation</strong> has the recordings of the recitation. Your browser
          contacts its server only when you press “Listen” on the page of an āyah. The server can then
          see your IP address, the kind of browser you use, which āyah you play, and that you came from
          this site. See
          <a href="https://quran.com/en/privacy">the Foundation’s privacy policy</a>.
        </li>
        <li><strong>Other websites</strong> that this app links to have their own rules.</li>
      </ul>
    </section>

    <section aria-labelledby="questions">
      <h2 id="questions">Questions</h2>
      <p>
        <a :href="`${repoUrl}/issues/new`">Ask on GitHub</a>. You need an account there, and everyone
        can read what you write, so leave out anything personal.
      </p>
    </section>
  </div>
</template>

<style scoped>
.privacy {
  display: grid;
  grid-template-columns: minmax(0, var(--measure));
  justify-content: center;
  gap: 2.25rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

header,
section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
}

h1 {
  font-size: clamp(2rem, 4.8vw, 3.2rem);
  font-variation-settings: 'opsz' 72;
  letter-spacing: -0.01em;
}

h2 {
  font-size: 1.5rem;
}

.date {
  font-size: var(--small);
  color: var(--ink-soft);
}

ul {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding-inline-start: 1.25rem;
}
</style>
