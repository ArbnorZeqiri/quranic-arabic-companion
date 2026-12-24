<script setup lang="ts">
import InlineText from '@/components/reader/InlineText.vue'
import { messages } from '@/lib/language'
import type { Choice } from '@/lib/practice'

const t = messages.drill

const { choices, chosen, checked, questionId } = defineProps<{
  choices: Choice[]
  /** For each choice the index of the chosen option. */
  chosen: (number | undefined)[]
  /** Shows what was right, and nothing can be changed any more. */
  checked: boolean
  /** The `id` of the question on the page. */
  questionId: string
}>()
const emit = defineEmits<{ choose: [choice: number, option: number] }>()

function verdict(choice: number, option: number): 'right' | 'wrong' | undefined {
  if (!checked) return
  if (option === choices[choice]!.answer) return 'right'
  if (option === chosen[choice]) return 'wrong'
}
</script>

<template>
  <div class="fields">
    <!-- `disabled` on a fieldset is enough for every control in it. A screen reader starts in the first one, so its name has the question too. -->
    <fieldset
      v-for="(choice, i) in choices"
      :key="choice.name"
      :disabled="checked"
      :aria-labelledby="i ? undefined : `${questionId} choice-name-${i}`"
    >
      <legend :id="`choice-name-${i}`" :class="{ 'visually-hidden': choices.length === 1 }">{{ choice.name }}</legend>
      <!-- `required` lets the browser say what is missing when someone checks too early. -->
      <label v-for="(option, j) in choice.options" :key="j" :class="verdict(i, j)">
        <input type="radio" :name="`choice-${i}`" required :checked="chosen[i] === j" @change="emit('choose', i, j)" />
        <InlineText :content="[option]" />
        <span v-if="verdict(i, j)" class="verdict">
          <span aria-hidden="true">{{ verdict(i, j) === 'right' ? '✓' : '✗' }}</span>
          <span class="visually-hidden">{{ verdict(i, j) === 'right' ? t.rightAnswer : t.wrongAnswer }}</span>
        </span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
.fields {
  display: grid;
  gap: 1.1rem;
}

fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  padding: 0;
  margin-block-end: 0.35rem;
  font-weight: 600;
}

label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-block-size: 2.75rem;
  padding: 0.35rem 0.95rem;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  cursor: pointer;
}

label:hover {
  border-color: var(--ink);
}

label:has(:checked) {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, var(--paper));
}

fieldset:disabled label {
  border-color: var(--paper-edge);
  background: none;
  cursor: default;
}

fieldset:disabled .right {
  border-color: var(--malachite);
  background: color-mix(in srgb, var(--malachite) 14%, var(--paper));
}

fieldset:disabled .wrong {
  border-color: var(--brick);
  background: color-mix(in srgb, var(--brick) 10%, var(--paper));
}

input {
  margin: 0;
  accent-color: var(--accent);
}

.right .verdict {
  color: var(--malachite);
}

.wrong .verdict {
  color: var(--brick);
}
</style>
