<script setup lang="ts">
import { bookPath } from '@/content/pages'
</script>

<template>
  <div class="not-found wrap">
    <h1>Page not found</h1>
    <p>There is no page, book or chapter at this address.</p>
    <p>
      Go to <RouterLink :to="bookPath(1)">the contents of Book 1</RouterLink> or
      <RouterLink to="/">the home page</RouterLink>.
    </p>
  </div>
</template>

<style scoped>
.not-found {
  display: grid;
  gap: 1rem;
  min-block-size: 50vh;
  align-content: center;
}

h1 {
  font-size: var(--h2);
}
</style>
