<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'
import ChoiceFields from '@/components/practice/ChoiceFields.vue'
import InlineText from '@/components/reader/InlineText.vue'
import QuranText from '@/components/QuranText.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import WordFacts from '@/components/WordFacts.vue'
import { ayahPath, chapterPath, PRACTICE_PATH, PRACTICE_TITLE } from '@/content/pages'
import type { Drill } from '@/content/practice'
import { latinForDisplay } from '@/lib/latin'
import { pickRound, type Question } from '@/lib/practice'
import { lastResult, saveResult } from '@/lib/practice-results'
import { toArabicDigits } from '@/lib/quran'
import type { BookChapter } from '@/lib/reference'
import { repoUrl } from '@/lib/site'

const { drill, taughtIn, questions } = defineProps<{
  drill: Drill
  taughtIn: BookChapter[]
  questions: Question[]
}>()

const round = shallowRef<Question[]>([])
/** How each answer of this round went. The next question is the one after the last answer. */
const outcomes = ref<boolean[]>([])
const position = ref(0)
const chosen = ref<(number | undefined)[]>([])

const question = computed(() => round.value[position.value])
const isChecked = computed(() => outcomes.value.length > position.value)
const isRight = computed(() => outcomes.value[position.value])
const missed = computed(() => round.value.filter((_, i) => !outcomes.value[i]))

function show(index: number) {
  position.value = index
  chosen.value = question.value?.choices.map(() => undefined) ?? []
}

function start() {
  round.value = pickRound(questions, (id) => lastResult(drill.id, id))
  outcomes.value = []
  show(0)
}
// Vue keeps this component when only the drill in the address changes, so start again then.
watch(() => questions, start, { immediate: true })

const form = useTemplateRef<HTMLFormElement>('form')
const next = useTemplateRef<HTMLButtonElement>('next')
const result = useTemplateRef<HTMLElement>('result')

async function check() {
  if (!question.value || isChecked.value) return
  const right = question.value.choices.every(({ answer }, i) => chosen.value[i] === answer)
  outcomes.value.push(right)
  saveResult(drill.id, question.value.id, right)
  // "Next word" takes the place of "Check", so it also takes the keyboard focus.
  await nextTick()
  next.value?.focus()
}

function goOn() {
  show(position.value + 1)
  return moveFocus()
}

function again() {
  start()
  return moveFocus()
}

/** Shows the top of the new word or of the result, and puts the keyboard focus there. */
async function moveFocus() {
  await nextTick()
  const target = form.value?.querySelector('input') ?? result.value
  target?.focus({ preventScroll: true })
  ;(form.value ?? result.value)?.scrollIntoView()
}
</script>

<template>
  <div class="page wrap">
    <header>
      <p class="crumbs"><RouterLink :to="PRACTICE_PATH">{{ PRACTICE_TITLE }}</RouterLink></p>
      <h1>{{ latinForDisplay(drill.title) }}</h1>
      <p class="taught">
        Explained in Book {{ taughtIn[0]?.book.number }}:
        <template v-for="({ book, chapter }, i) in taughtIn" :key="chapter.id">
          <template v-if="i">, </template><RouterLink :to="chapterPath(book.number, chapter.id)"><InlineText :content="chapter.title" /></RouterLink></template>
      </p>
    </header>

    <!-- A new `key` makes a new form for each word, so nothing of the last one stays behind. -->
    <form v-if="question" :key="question.id" ref="form" @submit.prevent="check">
      <p class="count">Word {{ position + 1 }} of {{ round.length }}</p>
      <p class="text" lang="ar" dir="rtl">
        <QuranText :place="{ surah: 18, ayah: question.ayah }" :marked="question.words" />
        <span class="quran ayah-end" aria-hidden="true">{{ '\u06DD' + toArabicDigits(question.ayah) }}</span>
      </p>
      <h2>{{ drill.ask }} <InlineText :content="question.word" />{{ drill.ask.startsWith('What') ? '?' : '' }}</h2>
      <ChoiceFields
        :choices="question.choices"
        :chosen="chosen"
        :checked="isChecked"
        @choose="(choice, option) => (chosen[choice] = option)"
      />

      <div class="bar">
        <button v-if="isChecked" ref="next" type="button" class="btn" @click="goOn">
          {{ position + 1 < round.length ? 'Next word' : 'See your result' }}
        </button>
        <button v-else class="btn">Check</button>
        <!-- A screen reader reads out what appears in an element with this role. -->
        <p class="outcome" role="status" :class="{ right: isRight }">
          <template v-if="isChecked">{{ isRight ? 'Right.' : 'Not quite.' }}</template>
        </p>
      </div>
      <template v-if="isChecked">
        <WordFacts :card="question.card" />
        <p><RouterLink :to="ayahPath(question.ayah)">What the book says about āyah {{ question.ayah }}</RouterLink></p>
      </template>
    </form>

    <section v-else class="result" aria-labelledby="result-title">
      <h2 id="result-title" ref="result" tabindex="-1">
        {{ round.length - missed.length }} of {{ round.length }} right
      </h2>
      <template v-if="missed.length">
        <p>These words come back in the next rounds:</p>
        <ul>
          <li v-for="word in missed" :key="word.id">
            <InlineText :content="word.word" />
            <RouterLink :to="ayahPath(word.ayah)">āyah {{ word.ayah }}</RouterLink>
          </li>
        </ul>
      </template>
      <div class="actions">
        <button type="button" class="btn" @click="again">Another round</button>
        <RouterLink class="btn btn-second" :to="PRACTICE_PATH">All drills</RouterLink>
      </div>
    </section>

    <ReviewNotice>
      AI wrote the book that the answers come from, and no one who teaches Arabic has checked it.
      Found a mistake? <a :href="`${repoUrl}/issues/new`">Report it on GitHub</a>.
    </ReviewNotice>
  </div>
</template>

<style scoped>
.page {
  --accent: var(--malachite);
  display: grid;
  grid-template-columns: minmax(0, 46rem);
  justify-content: center;
  gap: 2.25rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

.crumbs,
.taught,
.count {
  font-size: var(--small);
  color: var(--ink-soft);
}

h1 {
  font-size: clamp(1.7rem, 3.6vw, 2.3rem);
  letter-spacing: -0.01em;
  margin-block: 0.5rem;
}

h2 {
  font-size: 1.4rem;
}

form,
.result {
  scroll-margin-block-start: 1rem;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
}

.text {
  max-inline-size: none;
  font-size: calc(clamp(1.5rem, 4.4vw * var(--english), 2rem) * var(--arabic-scale));
  line-height: 2.2;
}

.ayah-end {
  color: var(--accent);
  white-space: nowrap;
}

.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1.25rem;
  margin-block-start: 0.5rem;
}

.outcome {
  font-weight: 600;
  color: var(--brick);
}

.outcome.right {
  color: var(--malachite);
}

.btn {
  padding: 0.65rem 1.3rem;
  border: 1px solid var(--accent);
  border-radius: 3px;
  background: var(--accent);
  color: var(--on-accent);
  font: inherit;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
}

.btn:hover {
  background: color-mix(in srgb, var(--accent) 85%, var(--ink));
}

.btn-second {
  background: none;
  color: var(--accent);
}

.btn-second:hover {
  background: color-mix(in srgb, var(--accent) 8%, var(--tint-base));
}

.result ul {
  display: grid;
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.result li {
  display: flex;
  align-items: baseline;
  gap: 1rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-block-start: 0.5rem;
}
</style>
