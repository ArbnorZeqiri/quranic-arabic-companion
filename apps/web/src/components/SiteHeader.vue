<script setup lang="ts">
import { useRoute } from 'vue-router'
import ReadingSettings from '@/components/ReadingSettings.vue'
import { KAHF_PATH, PRACTICE_PATH, REFERENCE_PATH, SEARCH_PATH } from '@/content/pages'
import { baseOf, messages, otherLanguage } from '@/lib/language'
import { save } from '@/lib/storage'

const t = messages.frame
const route = useRoute()
</script>

<template>
  <header class="site-header">
    <div class="wrap inner">
      <RouterLink class="wordmark" to="/">{{ messages.siteName }}</RouterLink>
      <nav :aria-label="t.mainMenu">
        <RouterLink to="/#books">{{ t.books }}</RouterLink>
        <RouterLink :to="KAHF_PATH">{{ t.kahf }}</RouterLink>
        <RouterLink :to="PRACTICE_PATH">{{ t.practice }}</RouterLink>
        <RouterLink :to="REFERENCE_PATH">{{ t.reference }}</RouterLink>
        <RouterLink :to="SEARCH_PATH">{{ t.search }}</RouterLink>
      </nav>
      <!-- A plain link and not a RouterLink, because the app starts again in the other language. -->
      <a
        class="language"
        :href="baseOf(otherLanguage) + route.fullPath.slice(1)"
        :lang="otherLanguage"
        :hreflang="otherLanguage"
        @click="save('language', otherLanguage)"
        @click.middle="save('language', otherLanguage)"
        >{{ t.otherLanguage }}</a
      >
      <ReadingSettings />
    </div>
  </header>
</template>

<style scoped>
.site-header {
  --focus: var(--gold);
  background: var(--lapis);
  /* The header keeps its size when the English text grows, and everything in it is in `em`. So the
     settings stay where they are while the reader tries them. */
  font-size: calc(var(--text) / var(--english));
}

.inner {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.7em 1.4em;
  padding-block: 1.2em;
}

.wordmark {
  font-weight: 600;
  font-size: 1.04em;
  margin-inline-end: auto;
  text-decoration: none;
  color: var(--on-lapis);
}

nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3em 1.4em;
}

nav a,
.language {
  text-decoration: none;
  color: var(--on-lapis-soft);
}

nav a:hover,
.language:hover {
  color: var(--on-lapis);
  text-decoration: underline;
}

/* On a phone the settings stand next to the name, and the links have the second row. A width of
   0 that can grow lets the name wrap before the settings do. */
@media (max-width: 40rem) {
  .wordmark {
    flex: 1 1 0;
  }

  /* A little smaller, so that the five links fit in one row on most phones. */
  nav {
    order: 1;
    flex-basis: 100%;
    justify-content: space-between;
    gap: 0.3em 0.7em;
    font-size: 0.92em;
  }
}
</style>
