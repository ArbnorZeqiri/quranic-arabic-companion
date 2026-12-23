<script setup lang="ts">
import { useTemplateRef } from 'vue'
import SiteFooter from '@/components/SiteFooter.vue'
import SiteHeader from '@/components/SiteHeader.vue'
import { navigation } from '@/lib/navigation'

const main = useTemplateRef<HTMLElement>('main')
</script>

<template>
  <a class="skip" href="#main" @click.prevent="main?.focus()">Skip to content</a>
  <SiteHeader />
  <p class="status" role="status">{{ navigation.isSlow ? 'Loading…' : '' }}</p>

  <main id="main" ref="main" tabindex="-1">
    <div v-if="navigation.failed" class="failed wrap">
      <h1>This page couldn’t be loaded</h1>
      <p>Check your internet connection, then <a :href="navigation.failed">try again</a>.</p>
    </div>
    <RouterView v-else />
  </main>

  <SiteFooter />
</template>

<style scoped>
.skip {
  position: absolute;
  inset-inline-start: 1rem;
  inset-block-start: -3rem;
  background: var(--gold);
  color: var(--ink);
  padding: 0.5rem 0.9rem;
  z-index: 10;
}

.skip:focus {
  inset-block-start: 1rem;
}

.status:not(:empty) {
  position: fixed;
  inset-block-start: 0.75rem;
  inset-inline: 0;
  inline-size: fit-content;
  margin-inline: auto;
  padding: 0.4rem 1rem;
  border-radius: 3px;
  background: var(--gold);
  color: var(--ink);
  z-index: 5;
}

/* Fills the window, so the footer doesn't jump up while the first page loads. */
main {
  min-block-size: 70vh;
}

.failed {
  display: grid;
  gap: 1rem;
  padding-block: 4rem;
}
</style>
