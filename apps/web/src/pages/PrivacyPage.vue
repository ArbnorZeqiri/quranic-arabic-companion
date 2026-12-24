<script setup lang="ts">
import MessageText from '@/components/MessageText.vue'
import { PRACTICE_PATH } from '@/content/pages'
import { messages } from '@/lib/language'
import { repoUrl } from '@/lib/site'

const t = messages.privacyPage

/** The day of the last change to the text, which stands in src/messages/. */
const CHANGED = '2026-12-24'
// UTC, because a date without a time means midnight there. West of it, it would be the day before.
const changed = new Date(CHANGED).toLocaleDateString(messages.locale, { dateStyle: 'long', timeZone: 'UTC' })
</script>

<template>
  <div class="privacy wrap">
    <header>
      <h1>{{ messages.pages.privacy.title }}</h1>
      <p>{{ t.lead }}</p>
      <p class="date">
        {{ t.changed }} <time :datetime="CHANGED">{{ changed }}</time>
      </p>
    </header>

    <section aria-labelledby="device">
      <h2 id="device">{{ t.device }}</h2>
      <p>{{ t.deviceLead }}</p>
      <ul>
        <li v-for="item in t.saved" :key="item">{{ item }}</li>
      </ul>
      <p>
        <MessageText :text="t.reset">
          <template #practice="{ text }"><RouterLink :to="PRACTICE_PATH">{{ text }}</RouterLink></template>
        </MessageText>
      </p>
      <p>{{ t.history }}</p>
    </section>

    <section aria-labelledby="others">
      <h2 id="others">{{ t.others }}</h2>
      <ul>
        <li>
          <MessageText :text="t.github">
            <template #name="{ text }"><strong>{{ text }}</strong></template>
            <template #address="{ text }"><a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection">{{ text }}</a></template>
            <template #statement="{ text }"><a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">{{ text }}</a></template>
          </MessageText>
        </li>
        <li v-for="message in [t.searches, t.foundation, t.websites]" :key="message">
          <MessageText :text="message">
            <template #name="{ text }"><strong>{{ text }}</strong></template>
            <template #policy="{ text }"><a href="https://quran.com/en/privacy">{{ text }}</a></template>
          </MessageText>
        </li>
      </ul>
    </section>

    <section aria-labelledby="questions">
      <h2 id="questions">{{ t.questions }}</h2>
      <p>
        <MessageText :text="t.ask">
          <template #issue="{ text }"><a :href="`${repoUrl}/issues/new`">{{ text }}</a></template>
        </MessageText>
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
