<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { progress, resetProgress } from '@/lib/progress'
import { saving } from '@/lib/storage'

const hasProgress = computed(() => progress.places.length > 0 || progress.read.length > 0)
const wasReset = ref(false)
const hasNews = computed(() => !saving.works || hasProgress.value || wasReset.value)

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const note = useTemplateRef<HTMLElement>('note')

async function reset() {
  resetProgress()
  wasReset.value = true
  // The button that had the keyboard focus is gone now. The note says what happened.
  await nextTick()
  note.value?.focus()
}
</script>

<template>
  <!-- One element around everything, so that a page can pass a class. On a first visit it is hidden. -->
  <div v-show="hasNews">
    <p v-if="!saving.works">
      Your progress isn’t saved, because this browser doesn’t let the app store it.
    </p>
    <p v-else-if="hasProgress">
      Your progress stays on this device.
      <button type="button" class="link" @click="dialog?.showModal()">Reset progress</button>
    </p>
    <p v-else-if="wasReset" ref="note" tabindex="-1">Your progress has been reset.</p>

    <!-- `showModal()` keeps the keyboard focus inside, and Escape closes the dialog. A button in a
         form with `method="dialog"` closes it too. The first button gets the focus. -->
    <dialog ref="dialog" aria-labelledby="reset-title">
      <form method="dialog">
        <h2 id="reset-title">Reset your progress?</h2>
        <p>
          This removes your place and the marks of the chapters you have read, in all six books. You
          can’t undo it.
        </p>
        <div class="actions">
          <button>Cancel</button>
          <button @click="reset">Reset progress</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<style scoped>
p {
  font-size: var(--small);
}

button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}

.link {
  padding: 0;
  border: 0;
  background: none;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}

dialog {
  --focus: var(--ink);
  max-inline-size: min(30rem, 100vw - 2 * var(--gutter));
  padding: 1.5rem;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  background: var(--paper);
  color: var(--ink);
  font-size: var(--text);
}

dialog::backdrop {
  background: rgb(0 0 0 / 0.5);
}

h2 {
  font-size: var(--h3);
}

dialog p {
  margin-block-start: 0.75rem;
  font-size: inherit;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-block-start: 1.25rem;
}

.actions button {
  padding: 0.55rem 1rem;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  background: none;
  font-weight: 500;
}

.actions button:hover {
  border-color: var(--ink);
}
</style>
