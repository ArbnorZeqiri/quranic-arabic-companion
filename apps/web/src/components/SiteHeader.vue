<script setup lang="ts">
import { REFERENCE_PATH } from '@/content/pages'
</script>

<template>
  <header class="site-header">
    <div class="wrap inner">
      <RouterLink class="wordmark" to="/">Qur’anic Arabic Companion</RouterLink>
      <nav aria-label="Main">
        <RouterLink to="/#books">Books</RouterLink>
        <RouterLink :to="REFERENCE_PATH">Reference</RouterLink>
        <RouterLink to="/#roadmap">Roadmap</RouterLink>
        <RouterLink to="/#sources">Sources</RouterLink>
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
