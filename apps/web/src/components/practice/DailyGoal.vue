<script setup lang="ts">
import { computed } from 'vue'
import { now } from '@/lib/clock'
import { goalText, GOALS, lastWeek, minutesToday, setGoal, study, type Goal } from '@/lib/daily-goal'
import { startOfDay } from '@/lib/days'

const minutes = computed(() => minutesToday(now.value))
const week = computed(() =>
  lastWeek(now.value).map(({ day, isReached }, i, { length }) => {
    const date = new Date(startOfDay(day))
    const name = (weekday: 'narrow' | 'long') => date.toLocaleDateString('en', { weekday })
    const isToday = i === length - 1
    const state = isReached ? 'goal reached' : isToday ? 'goal not reached yet' : 'goal not reached'
    return { day, isReached, isToday, letter: name('narrow'), text: `${isToday ? 'Today' : name('long')}: ${state}` }
  }),
)

const goalName = (goal: Goal) => (goal ? `${goal} minutes` : 'No goal')
</script>

<template>
  <section class="goal" aria-labelledby="goal">
    <h2 id="goal">Your day</h2>
    <template v-if="study.goal">
      <p>{{ goalText(now) }}</p>
      <!-- The sentence above says the same, so a screen reader can skip the bar. -->
      <progress :value="Math.min(minutes, study.goal)" :max="study.goal" aria-hidden="true"></progress>
      <ol>
        <li v-for="{ day, isReached, isToday, letter, text } in week" :key="day" :class="{ reached: isReached, today: isToday }">
          <span aria-hidden="true">{{ letter }}<span class="mark">{{ isReached ? '✓' : '·' }}</span></span>
          <span class="visually-hidden">{{ text }}</span>
        </li>
      </ol>
    </template>

    <fieldset>
      <legend>Daily goal</legend>
      <label v-for="goal in GOALS" :key="goal">
        <input type="radio" name="goal" :checked="study.goal === goal" @change="setGoal(goal, Date.now())" />
        {{ goalName(goal) }}
      </label>
    </fieldset>
    <p class="hint">
      Drills, flashcards, chapters, āyāt and reference tables all count. The time stops when you do nothing for three
      minutes, and a day ends at four in the morning.
    </p>
  </section>
</template>

<style scoped>
.goal {
  --accent: var(--malachite);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
  max-inline-size: 38rem;
  padding: 1.1rem 1.25rem 1.25rem;
  border-block-start: 3px solid var(--accent);
  background: color-mix(in srgb, var(--accent) 8%, var(--paper));
}

h2 {
  font-size: 1.25rem;
}

/* `appearance: none` turns off the browser's own look, and the two pseudo-elements are the bar
   in Chrome and Safari. Firefox has one of its own, so it needs a rule of its own. */
progress {
  appearance: none;
  inline-size: 100%;
  block-size: 0.6rem;
  border: 1px solid var(--control-line);
  border-radius: 1rem;
  background: var(--paper);
  overflow: hidden;
}

progress::-webkit-progress-bar {
  background: none;
}

progress::-webkit-progress-value {
  background: var(--accent);
}

progress::-moz-progress-bar {
  background: var(--accent);
}

ol {
  display: flex;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  flex: 0 1 2.6rem;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  font-size: var(--small);
  line-height: 1.4;
  text-align: center;
  padding-block: 0.2rem;
}

.mark {
  display: block;
  font-weight: 600;
}

/* A line below, not a colour, because the colour already says whether the goal was reached. */
.today {
  border-block-end-width: 4px;
}

.reached {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 18%, var(--paper));
}

fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.1rem;
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  padding: 0;
  font-weight: 600;
}

label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-block-size: 2.25rem;
  cursor: pointer;
}

input {
  margin: 0;
  accent-color: var(--accent);
}

.hint {
  font-size: var(--small);
  color: var(--ink-soft);
}
</style>
