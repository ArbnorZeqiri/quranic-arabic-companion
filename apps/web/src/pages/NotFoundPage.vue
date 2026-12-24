<script setup lang="ts">
import MessageText from '@/components/MessageText.vue'
import { bookPath } from '@/content/pages'
import { messages } from '@/lib/language'

const t = messages.notFound
</script>

<template>
  <div class="not-found wrap">
    <h1>{{ messages.pages.notFound }}</h1>
    <p>{{ t.text }}</p>
    <p>
      <MessageText :text="t.goTo">
        <template #book="{ text }"><RouterLink :to="bookPath(1)">{{ text }}</RouterLink></template>
        <template #home="{ text }"><RouterLink to="/">{{ text }}</RouterLink></template>
      </MessageText>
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
