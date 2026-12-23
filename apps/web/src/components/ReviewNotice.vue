<template>
  <p class="notice"><strong>Written by AI, not checked by a teacher yet.</strong> <slot /></p>
</template>

<style scoped>
.notice {
  max-inline-size: var(--measure);
  scroll-margin-block-start: 1rem;
  padding: 0.9rem 1.1rem;
  border-inline-start: 3px solid var(--gold);
  background: var(--paper-edge);
}
</style>
