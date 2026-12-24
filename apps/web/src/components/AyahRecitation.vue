<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import type { QuranRef } from '@/content/schema'
import { latinForDisplay } from '@/lib/latin'
import { isOnline } from '@/lib/offline'
import { createPlayer, RECITER, recitationUrl, type PlayerState } from '@/lib/recitation'

/** Give it a `:key` with the āyah: another āyah needs a new player. */
const { place } = defineProps<{ place: QuranRef }>()

const { state, toggle, stop } = createPlayer(recitationUrl(place))
onBeforeUnmount(stop)

const LABELS: Record<PlayerState, string> = {
  ready: 'Listen',
  loading: 'Loading…',
  playing: 'Pause',
  paused: 'Continue',
  failed: 'Try again',
}
</script>

<template>
  <div class="recitation">
    <div class="player">
      <button type="button" @click="toggle">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path v-if="state === 'playing' || state === 'loading'" d="M3 2h4v12H3zM9 2h4v12H9z" />
          <path v-else d="M4 2l10 6-10 6z" />
        </svg>
        {{ LABELS[state] }}
      </button>
      <p class="credit">
        Recitation: {{ latinForDisplay(RECITER) }}, played from the server of the
        <a href="https://quran.foundation">Quran Foundation</a><template v-if="!isOnline"> (needs a connection)</template>
      </p>
    </div>
    <!-- Always there, because a screen reader only reads out changes in a region that it knows. -->
    <p class="problem" role="status">
      <template v-if="state === 'failed'">The recording didn’t load. Check your connection, and try again.</template>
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
