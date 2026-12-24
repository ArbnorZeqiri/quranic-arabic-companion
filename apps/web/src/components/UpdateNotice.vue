<script setup lang="ts">
import { messages } from '@/lib/language'
import { hasUpdate, update } from '@/lib/offline'
</script>

<template>
  <!-- Always on the page: a screen reader only announces a change inside a status it knows. -->
  <div role="status">
    <p v-if="hasUpdate" class="notice">
      {{ messages.frame.newVersion }}
      <button type="button" @click="update">{{ messages.frame.update }}</button>
    </p>
  </div>
</template>

<style scoped>
.notice {
  --focus: var(--gold);
  position: fixed;
  inset-block-end: 1rem;
  inset-inline: 1rem;
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1.25rem;
  inline-size: fit-content;
  margin-inline: auto;
  padding: 0.75rem 1.1rem;
  border: 1px solid var(--gold);
  border-radius: 3px;
  background: var(--night);
  color: var(--on-lapis);
}

button {
  padding: 0.35rem 0.8rem;
  border: 0;
  border-radius: 3px;
  background: var(--gold);
  color: var(--on-gold);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

@media print {
  .notice {
    display: none;
  }
}
</style>
