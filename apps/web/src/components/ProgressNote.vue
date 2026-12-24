<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { resetSchedule, schedule } from '@/lib/card-schedule'
import { resetStudy, study } from '@/lib/daily-goal'
import { messages } from '@/lib/language'
import { resetResults, results } from '@/lib/practice-results'
import { progress, resetProgress } from '@/lib/progress'
import { saving } from '@/lib/storage'

const t = messages.progress

const hasProgress = computed(() =>
  [
    progress.places,
    progress.read,
    results.right,
    results.wrong,
    Object.keys(schedule.cards),
    study.reached,
  ].some((list) => list.length > 0),
)
const wasReset = ref(false)
const hasNews = computed(() => !saving.works || hasProgress.value || wasReset.value)

/** What the dialog returns: the value of the button that closed it. */
const RESET = 'reset'
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const note = useTemplateRef<HTMLElement>('note')

// The `close` event comes after the dialog has closed and has given the keyboard focus back.
// Before that, nothing outside the dialog can get the focus.
async function onClose() {
  if (dialog.value?.returnValue !== RESET) return
  dialog.value.returnValue = '' // Escape doesn't change it, so the next time starts empty
  resetProgress()
  resetResults()
  resetSchedule()
  resetStudy()
  wasReset.value = true
  // The button that had the keyboard focus is gone now. The note says what happened.
  await nextTick()
  note.value?.focus()
}
</script>

<template>
  <!-- One element around everything, so that a page can pass a class. On a first visit it is hidden. -->
  <div v-show="hasNews">
    <p v-if="!saving.works">{{ t.notSaved }}</p>
    <p v-else-if="hasProgress">
      {{ t.stays }}
      <button type="button" class="link" @click="dialog?.showModal()">{{ t.reset }}</button>
    </p>
    <p v-else-if="wasReset" ref="note" tabindex="-1">{{ t.wasReset }}</p>

    <!-- `showModal()` keeps the keyboard focus inside, and Escape closes the dialog. A button in a
         form with `method="dialog"` closes it too. The first button gets the focus. -->
    <dialog ref="dialog" aria-labelledby="reset-title" @close="onClose">
      <form method="dialog">
        <h2 id="reset-title">{{ t.question }}</h2>
        <p>{{ t.warning }}</p>
        <div class="actions">
          <button>{{ t.cancel }}</button>
          <button :value="RESET">{{ t.reset }}</button>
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
