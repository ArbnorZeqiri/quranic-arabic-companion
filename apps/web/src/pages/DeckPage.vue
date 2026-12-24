<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import InlineText from '@/components/reader/InlineText.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import type { Deck } from '@/content/decks'
import { chapterPath, PRACTICE_PATH, PRACTICE_TITLE } from '@/content/pages'
import { cardsForNow, daysToNext, forgetOldCards, previewAnswer, saveAnswer, schedule, waitText } from '@/lib/card-schedule'
import { now } from '@/lib/clock'
import { goalText } from '@/lib/daily-goal'
import type { Flashcard } from '@/lib/decks'
import { Rating } from '@/lib/fsrs'
import type { BookChapter } from '@/lib/reference'
import { repoUrl } from '@/lib/site'

const { deck, taughtIn, cards } = defineProps<{ deck: Deck; taughtIn: BookChapter[]; cards: Flashcard[] }>()

const ids = computed(() => cards.map(({ id }) => id))
/** The cards to go through. The first one is on the page. */
const queue = ref<string[]>([])
const isOpen = ref(false)
const card = computed(() => cards.find(({ id }) => id === queue.value[0]))
const unseen = computed(() => ids.value.filter((id) => !schedule.cards[id]).length)

function start(more = false) {
  queue.value = cardsForNow(ids.value, Date.now(), more)
  isOpen.value = false
}
// Vue keeps this component when only the deck in the address changes, so start again then.
watch(
  () => cards,
  () => {
    forgetOldCards(deck.id, ids.value)
    start()
  },
  { immediate: true },
)
// A page that stays open overnight has cards to repeat in the morning.
watch(now, () => {
  if (!card.value) start()
})

const answers = computed(() => {
  const id = queue.value[0]
  if (!id || !isOpen.value) return []
  return Object.entries(Rating).map(([name, rating]) => ({ name, rating, wait: waitText(previewAnswer(id, rating, Date.now())) }))
})

const next = computed(() => {
  const days = daysToNext(ids.value, now.value)
  if (days === undefined) return ''
  return days === 0 ? 'later today' : days === 1 ? 'tomorrow' : `in ${days} days`
})

const today = computed(() => goalText(now.value))

const main = useTemplateRef<HTMLElement>('main')

/** The keyboard focus goes to the button that most people press next. */
async function moveFocus() {
  await nextTick()
  main.value?.querySelector<HTMLElement>('[data-next]')?.focus({ preventScroll: true })
  main.value?.scrollIntoView({ block: 'nearest' })
}

function open(event: MouseEvent) {
  // The second click of a double click on an answer lands here, on the next card.
  if (event.detail > 1) return
  isOpen.value = true
  return moveFocus()
}

function answer(rating: Rating, event?: MouseEvent) {
  // The second click of a double click on "Show the answer" lands here, before anyone has read it.
  if (event && event.detail > 1) return
  const [id, ...others] = queue.value
  if (!id || !isOpen.value) return
  const wait = saveAnswer(id, rating, Date.now())
  // A card that comes back within minutes goes to the end of this round.
  queue.value = 'minutes' in wait ? [...others, id] : others
  isOpen.value = false
  return moveFocus()
}

/** The keys 1 to 4 give an answer while the keyboard focus is on the card or its buttons. */
function onKey(event: KeyboardEvent) {
  // A key that is held down would press the button again and again, card after card.
  if (event.repeat && event.key === 'Enter') event.preventDefault()
  if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return
  const rating = Object.values(Rating).find((rating) => String(rating) === event.key)
  if (rating) answer(rating)
}

function learnMore() {
  start(true)
  return moveFocus()
}
</script>

<template>
  <div class="page wrap">
    <header>
      <p class="crumbs"><RouterLink :to="PRACTICE_PATH">{{ PRACTICE_TITLE }}</RouterLink></p>
      <h1>{{ deck.title }}</h1>
      <p class="taught">
        Explained in Book {{ taughtIn[0]?.book.number }}:
        <template v-for="({ book, chapter }, i) in taughtIn" :key="chapter.id">
          <template v-if="i">, </template><RouterLink :to="chapterPath(book.number, chapter.id)"><InlineText :content="chapter.title" /></RouterLink></template>
      </p>
    </header>

    <div ref="main" class="main">
      <!-- With a `tabindex`, a click on the text keeps the keyboard focus in here, for the keys 1 to 4. -->
      <section v-if="card" aria-labelledby="ask" tabindex="-1" @keydown="onKey">
        <p class="count">{{ queue.length }} {{ queue.length === 1 ? 'card' : 'cards' }} to go</p>
        <div class="card">
          <p id="ask" class="ask">{{ card.ask }}</p>
          <p id="front" class="front"><InlineText :content="card.front" /></p>
          <div v-if="isOpen" id="back" class="back">
            <dl>
              <div v-for="(fact, i) in card.back" :key="i">
                <dt><InlineText :content="fact.name" /></dt>
                <dd><InlineText :content="fact.value" /></dd>
              </div>
            </dl>
          </div>
        </div>

        <button v-if="!isOpen" type="button" class="btn" data-next aria-describedby="ask front" @click="open">
          Show the answer
        </button>
        <template v-else>
          <p class="how">How well did you know it?<span class="keys"> The keys 1 to 4 work too.</span></p>
          <div class="answers">
            <button
              v-for="{ name, rating, wait } in answers"
              :key="name"
              type="button"
              :data-next="rating === Rating.Good || undefined"
              :aria-describedby="rating === Rating.Good ? 'back' : undefined"
              @click="answer(rating, $event)"
            >
              <strong>{{ name }}</strong>
              <span><span class="visually-hidden">, comes back in </span>{{ wait }}</span>
            </button>
          </div>
        </template>
      </section>

      <section v-else class="done" aria-labelledby="done">
        <h2 id="done" tabindex="-1" data-next>Nothing more to repeat now</h2>
        <p v-if="next">The next card comes back {{ next }}.</p>
        <p v-if="unseen">
          {{ unseen }} {{ unseen === 1 ? 'card is' : 'cards are' }} still new to you. Ten a day is a good pace, because each new
          card comes back several times.
        </p>
        <p v-if="today" class="today">{{ today }}</p>
        <div class="actions">
          <button v-if="unseen" type="button" class="btn btn-second" @click="learnMore">Learn more now</button>
          <RouterLink class="btn" :to="PRACTICE_PATH">All drills and cards</RouterLink>
        </div>
      </section>
    </div>

    <ReviewNotice>
      AI wrote the books that the cards come from, and no one who teaches Arabic has checked them.
      Found a mistake? <a :href="`${repoUrl}/issues/new`">Report it on GitHub</a>.
    </ReviewNotice>
  </div>
</template>

<style scoped>
.page {
  --accent: var(--malachite);
  display: grid;
  grid-template-columns: minmax(0, 38rem);
  justify-content: center;
  gap: 2.25rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

.crumbs,
.taught,
.count,
.how,
.today {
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

.main {
  /* The rule for the answers below asks for the width of this element. */
  container-type: inline-size;
  scroll-margin-block: 1rem;
}

section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: start;
  gap: 1rem;
}

.card {
  display: grid;
  gap: 0.75rem;
  inline-size: 100%;
  min-block-size: 14rem;
  align-content: center;
  padding: 1.5rem 1.25rem;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  text-align: center;
}

.card > * {
  max-inline-size: none;
}

.ask {
  color: var(--ink-soft);
}

.front {
  font-size: 1.9rem;
  line-height: 1.8;
}

.back {
  padding-block-start: 1rem;
  border-block-start: 1px solid var(--paper-edge);
  text-align: start;
}

dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
  gap: 0.6rem 1.25rem;
  margin: 0;
}

dt {
  font-size: 0.8rem;
  line-height: 1.4;
  color: var(--ink-soft);
}

dd {
  margin: 0;
  font-weight: 500;
  line-height: 1.6;
}

.answers {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.6rem;
  inline-size: 100%;
}

/* Unlike a media query, a container query counts in the `rem` that the reader has chosen. */
@container (max-width: 17rem) {
  .answers {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* No keyboard on most devices without a mouse. */
@media (hover: none) {
  .keys {
    display: none;
  }
}

.answers button {
  display: grid;
  justify-items: center;
  padding: 0.6rem 0.25rem;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.answers button:hover {
  border-color: var(--ink);
}

.answers button[data-next] {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, var(--paper));
}

.answers span {
  font-size: var(--small);
  color: var(--ink-soft);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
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
</style>
