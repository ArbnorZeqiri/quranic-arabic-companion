<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import MessageText from '@/components/MessageText.vue'
import type { QuranRef } from '@/content/schema'
import { messages } from '@/lib/language'
import { latinForDisplay } from '@/lib/latin'
import { isOnline } from '@/lib/offline'
import { createPlayer, RECITER, recitationUrl } from '@/lib/recitation'

/** Give it a `:key` with the āyah: another āyah needs a new player. */
const { place } = defineProps<{ place: QuranRef }>()

const { state, toggle, stop } = createPlayer(recitationUrl(place))
onBeforeUnmount(stop)

const t = messages.recitation
</script>

<template>
  <div class="recitation">
    <div class="player">
      <button type="button" @click="toggle">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path v-if="state === 'playing' || state === 'loading'" d="M3 2h4v12H3zM9 2h4v12H9z" />
          <path v-else d="M4 2l10 6-10 6z" />
        </svg>
        {{ t.labels[state] }}
      </button>
      <p class="credit">
        <MessageText :text="t.credit(latinForDisplay(RECITER))">
          <template #foundation="{ text }"><a href="https://quran.foundation">{{ text }}</a></template>
        </MessageText>
        <template v-if="!isOnline">{{ ` ${messages.frame.needsConnection}` }}</template>
      </p>
    </div>
    <!-- Always there, because a screen reader only reads out changes in a region that it knows. -->
    <p class="problem" role="status">
      <template v-if="state === 'failed'">{{ t.failed }}</template>
    </p>
  </div>
</template>

<style scoped>
.recitation {
  margin-block-start: 1rem;
  line-height: 1.6;
}

.player {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

button {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  min-inline-size: 8.5rem; /* the longest label, so that the text beside it stays in its place */
  padding: 0.55rem 1rem;
  border: 1px solid var(--accent);
  border-radius: 3px;
  background: none;
  color: var(--accent);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

button:hover {
  background: color-mix(in srgb, var(--accent) 10%, transparent);
}

svg {
  inline-size: 0.9em;
  block-size: 0.9em;
  fill: currentColor;
}

.credit {
  flex: 1 1 14rem;
  font-size: var(--small);
  color: var(--ink-soft);
}

.problem:not(:empty) {
  margin-block-start: 0.5rem;
}

@media print {
  .recitation {
    display: none;
  }
}
</style>
