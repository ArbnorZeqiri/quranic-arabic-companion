<script setup lang="ts">
import { computed, nextTick, reactive, ref, useTemplateRef, watch } from 'vue'
import ChoiceFields from '@/components/practice/ChoiceFields.vue'
import PlaceFields from '@/components/practice/PlaceFields.vue'
import InlineText from '@/components/reader/InlineText.vue'
import MessageText from '@/components/MessageText.vue'
import QuranText from '@/components/QuranText.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import WordFacts from '@/components/WordFacts.vue'
import { chapterPath, PRACTICE_PATH } from '@/content/pages'
import type { Drill } from '@/content/practice'
import { now } from '@/lib/clock'
import { goalText } from '@/lib/daily-goal'
import { messages } from '@/lib/language'
import { latinForDisplay } from '@/lib/latin'
import { checkPlaces, pickRound, type Question } from '@/lib/practice'
import { lastResult, openRounds, saveResult, type Round } from '@/lib/practice-results'
import { toArabicDigits } from '@/lib/quran'
import { byBook, type BookChapter } from '@/lib/reference'
import { repoUrl } from '@/lib/site'

const t = messages.drill

const { drill, taughtIn, questions } = defineProps<{
  drill: Drill
  taughtIn: BookChapter[]
  questions: Question[]
}>()

const texts = computed(() => messages.drills[drill.id])
const round = ref(newRound())
/** Whether someone pressed "Check" too early. */
const isIncomplete = ref(false)
const question = computed(() => round.value.questions[round.value.position])
const isChecked = computed(() => round.value.outcomes.length > round.value.position)
const isRight = computed(() => round.value.outcomes[round.value.position])
const missed = computed(() => round.value.questions.filter((_, i) => !round.value.outcomes[i]))
const today = computed(() => goalText(now.value))

function newRound(): Round<Question> {
  const picked = pickRound(questions, (id) => lastResult(drill.id, id))
  return reactive({ questions: picked, position: 0, outcomes: [], chosen: [], tiles: [] })
}

function start() {
  round.value = newRound()
  openRounds.set(drill.id, round.value)
}

function goToOpenRound() {
  isIncomplete.value = false
  const open = openRounds.get(drill.id) as Round<Question> | undefined
  if (open) round.value = open
  else start()
}
// Vue keeps this component when only the drill in the address changes, so look again then.
watch(() => questions, goToOpenRound, { immediate: true })

const form = useTemplateRef<HTMLFormElement>('form')
const next = useTemplateRef<HTMLButtonElement>('next')
const result = useTemplateRef<HTMLElement>('result')

async function check() {
  if (!question.value || isChecked.value) return
  const { choices, places } = question.value
  const { chosen, tiles, outcomes } = round.value
  // The browser itself asks for a missing choice, but it doesn't know the places.
  isIncomplete.value = places?.labels.some((_, place) => tiles[place] === undefined) ?? false
  if (isIncomplete.value) return
  const right =
    choices.every(({ answer }, i) => chosen[i] === answer) &&
    (!places || checkPlaces(places, tiles).right.every(Boolean))
  outcomes.push(right)
  saveResult(drill.id, question.value.id, right)
  // "Next question" takes the place of "Check", so it also takes the keyboard focus.
  await nextTick()
  next.value?.focus()
}

function goOn(event: MouseEvent) {
  // The second click of a double click on "Check" lands here, before anyone has seen the answer.
  if (event.detail > 1) return
  round.value.position++
  round.value.chosen = []
  round.value.tiles = []
  return moveFocus()
}

function again() {
  start()
  return moveFocus()
}

function place(index: number, tile: number | undefined) {
  round.value.tiles[index] = tile
  isIncomplete.value = false
}

/** Shows the top of the new question or of the result, and puts the keyboard focus there. */
async function moveFocus() {
  await nextTick()
  const target = form.value?.querySelector<HTMLElement>('input, button') ?? result.value
  target?.focus({ preventScroll: true })
  ;(form.value ?? result.value)?.scrollIntoView()
}
</script>

<template>
  <div class="page wrap">
    <header>
      <p class="crumbs"><RouterLink :to="PRACTICE_PATH">{{ messages.pages.practice.title }}</RouterLink></p>
      <h1>{{ latinForDisplay(texts.title) }}</h1>
      <p class="taught">
        {{ t.explainedIn }}
        <template v-for="({ book, chapters }, i) in byBook(taughtIn)" :key="book.number">
          <template v-if="i">; </template>{{ t.inBook(book.number) }}
          <template v-for="(chapter, j) in chapters" :key="chapter.id">
            <template v-if="j">, </template><RouterLink :to="chapterPath(book.number, chapter.id)"><InlineText :content="chapter.title" /></RouterLink></template></template>
      </p>
    </header>

    <!-- A new `key` makes a new form for each question, so nothing of the last one stays behind. -->
    <form v-if="question" :key="question.id" ref="form" @submit.prevent="check">
      <p class="count">{{ t.question(round.position + 1, round.questions.length) }}</p>
      <p v-if="question.verse" class="text" lang="ar" dir="rtl">
        <QuranText :place="{ surah: 18, ayah: question.verse.ayah }" :marked="question.verse.words" />
        <span class="quran ayah-end" aria-hidden="true">{{ '\u06DD' + toArabicDigits(question.verse.ayah) }}</span>
      </p>
      <h2 id="question">{{ texts.before }}<InlineText :content="question.word" />{{ texts.after }}</h2>
      <p v-if="question.hint"><InlineText :content="question.hint" /></p>
      <ChoiceFields
        v-if="question.choices.length"
        :choices="question.choices"
        :chosen="round.chosen"
        :checked="isChecked"
        question-id="question"
        @choose="(choice, option) => (round.chosen[choice] = option)"
      />
      <PlaceFields v-if="question.places" :places="question.places" :chosen="round.tiles" :checked="isChecked" question-id="question" @choose="place" />

      <div class="bar">
        <button v-if="isChecked" ref="next" type="button" class="btn" @click="goOn">
          {{ round.position + 1 < round.questions.length ? t.next : t.seeResult }}
        </button>
        <button v-else class="btn">{{ t.check }}</button>
        <!-- A screen reader reads out what appears in an element with this role. -->
        <p class="outcome" role="status" :class="{ right: isRight }">
          <template v-if="isChecked">{{ isRight ? t.right : t.wrong }}</template>
          <template v-else-if="isIncomplete">{{ t.incomplete }}</template>
        </p>
      </div>
      <template v-if="isChecked">
        <WordFacts v-if="question.card" :card="question.card" />
        <p v-if="question.card?.footnote"><InlineText :content="question.card.footnote" /></p>
        <p v-if="question.note"><InlineText :content="question.note" /></p>
        <p><RouterLink :to="question.source.path"><InlineText :content="question.source.title" /></RouterLink></p>
      </template>
    </form>

    <section v-else class="result" aria-labelledby="result-title">
      <h2 id="result-title" ref="result" tabindex="-1">
        {{ t.result(round.questions.length - missed.length, round.questions.length) }}
      </h2>
      <template v-if="missed.length">
        <p>{{ t.missed }}</p>
        <ul>
          <li v-for="{ id, word, source } in missed" :key="id">
            <InlineText :content="word" />
            <RouterLink :to="source.path">{{ source.short }}</RouterLink>
          </li>
        </ul>
      </template>
      <p v-if="today" class="today">{{ today }}</p>
      <div class="actions">
        <button type="button" class="btn" @click="again">{{ t.again }}</button>
        <RouterLink class="btn btn-second" :to="PRACTICE_PATH">{{ t.all }}</RouterLink>
      </div>
    </section>

    <ReviewNotice>
      <MessageText :text="t.notice">
        <template #report="{ text }"><a :href="`${repoUrl}/issues/new`">{{ text }}</a></template>
      </MessageText>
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
.count,
.today {
  font-size: var(--small);
  color: var(--ink-soft);
}

h1 {
  font-size: clamp(min(1.7rem, var(--h1-most)), 3.6vw, 2.3rem);
  letter-spacing: -0.01em;
  margin-block: 0.5rem;
}

h2 {
  font-size: min(1.4rem, var(--h2-most));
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
