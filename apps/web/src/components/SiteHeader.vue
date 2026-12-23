<script setup lang="ts">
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
    </div>
  </header>
</template>

<style scoped>
.site-header {
  --focus: var(--gold);
  background: var(--lapis);
}

.inner {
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
</style>
