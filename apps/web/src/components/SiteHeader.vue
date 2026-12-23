<script setup lang="ts">
import ReadingSettings from '@/components/ReadingSettings.vue'
import { KAHF_PATH, REFERENCE_PATH, searchPage } from '@/content/pages'
</script>

<template>
  <header class="site-header">
    <div class="wrap inner">
      <RouterLink class="wordmark" to="/">Qur’anic Arabic Companion</RouterLink>
      <nav aria-label="Main">
        <RouterLink to="/#books">Books</RouterLink>
        <RouterLink :to="KAHF_PATH">Al-Kahf</RouterLink>
        <RouterLink :to="REFERENCE_PATH">Reference</RouterLink>
        <RouterLink :to="searchPage.path">Search</RouterLink>
      </nav>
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
  gap: 0.7em 1.9em;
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

nav a {
  text-decoration: none;
  color: var(--on-lapis-soft);
}

nav a:hover {
  color: var(--on-lapis);
  text-decoration: underline;
}

/* On a phone the name has the first row to itself, and the links share the second one with the
   settings. A width of 0 that can grow lets the links wrap before the settings do. */
@media (max-width: 40rem) {
  .wordmark {
    flex-basis: 100%;
  }

  nav {
    flex: 1 1 0;
  }
}
</style>
