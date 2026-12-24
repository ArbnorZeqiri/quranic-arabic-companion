<script setup lang="ts">
import { computed, ref } from 'vue'
import InlineText from '@/components/reader/InlineText.vue'
import { plainText } from '@/content/pages'
import { messages } from '@/lib/language'
import { checkPlaces, type Places } from '@/lib/practice'

const t = messages.drill

/** Places to fill by choosing tiles: the letters of a root, or the forms of a verb. */
const { places, chosen, checked, questionId } = defineProps<{
  places: Places
  /** For each place the index of its tile. */
  chosen: (number | undefined)[]
  checked: boolean
  /** The `id` of the question on the page. A screen reader reads it with the first place. */
  questionId: string
}>()
const emit = defineEmits<{ choose: [place: number, tile: number | undefined] }>()

/** The next tile goes to the place that was pressed last, or else to the first empty one. */
const pressed = ref<number>()
const target = computed(() => {
  const isEmpty = (place: number) => chosen[place] === undefined
  if (pressed.value !== undefined && isEmpty(pressed.value)) return pressed.value
  const first = places.labels.findIndex((_, place) => isEmpty(place))
  return first < 0 ? undefined : first
})

const isUsed = (tile: number) => !places.reuse && chosen.includes(tile)
const outcome = computed(() => (checked ? checkPlaces(places, chosen) : undefined))
/** The right tile for a place, in the same words as the tile itself. */
const solutionOf = (place: number) => places.tiles.find((tile) => plainText(tile) === outcome.value?.solution[place]) ?? []
const announcement = ref('')

function pressPlace(place: number) {
  if (chosen[place] !== undefined) emit('choose', place, undefined)
  pressed.value = place
  announcement.value = t.isEmpty(places.labels[place]!)
}

function pressTile(tile: number) {
  const place = target.value
  if (place === undefined || isUsed(tile)) return
  emit('choose', place, tile)
  pressed.value = undefined
  announcement.value = `${places.labels[place]}: ${plainText(places.tiles[tile]!)}`
}
</script>

<template>
  <!-- `disabled` on a fieldset is enough for every button in it. -->
  <fieldset class="fields" :class="places.reuse ? 'letters' : 'forms'" :disabled="checked" :aria-labelledby="questionId">
    <!-- Letters stand from right to left, like the root itself. -->
    <ol class="places" :dir="places.reuse ? 'rtl' : undefined">
      <li v-for="(label, i) in places.labels" :key="label">
        <span class="label" :class="{ 'visually-hidden': places.reuse }" dir="ltr">{{ label }}</span>
        <button
          type="button"
          class="place"
          :class="{ target: !checked && target === i, right: outcome?.right[i], wrong: outcome && !outcome.right[i] }"
          @click="pressPlace(i)"
        >
          <span class="visually-hidden">{{ label }}: </span>
          <InlineText v-if="chosen[i] !== undefined" :content="places.tiles[chosen[i]]!" />
          <span class="visually-hidden">{{ chosen[i] === undefined ? t.empty : checked ? '' : `, ${t.takeOut}` }}</span>
          <span v-if="outcome" class="verdict">
            <span aria-hidden="true">{{ outcome.right[i] ? '✓' : '✗' }}</span>
            <span class="visually-hidden">{{ outcome.right[i] ? t.rightPlace : t.wrongPlace }}</span>
          </span>
        </button>
        <span v-if="outcome && !outcome.right[i]" class="solution">
          <span class="visually-hidden">{{ `${t.solution} ` }}</span>
          <InlineText :content="solutionOf(i)" />
        </span>
      </li>
    </ol>
    <!-- The tiles go away after the check, because then only the places matter. -->
    <ul v-if="!checked" class="tiles" :dir="places.reuse ? 'rtl' : undefined">
      <li v-for="(tile, i) in places.tiles" :key="i">
        <!-- A used tile isn't `disabled`: the keyboard focus would jump away from it. -->
        <button type="button" class="tile" :aria-disabled="isUsed(i) || target === undefined" @click="pressTile(i)">
          <InlineText :content="tile" />
        </button>
      </li>
    </ul>
    <p class="visually-hidden" role="status">{{ announcement }}</p>
  </fieldset>
</template>

<style scoped>
.fields {
  display: grid;
  gap: 1.5rem;
  margin: 0;
  padding: 0;
  border: 0;
}

.places,
.tiles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

button {
  min-block-size: 3rem;
  padding: 0.2rem 0.95rem;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

button:hover {
  border-color: var(--ink);
}

.tile[aria-disabled='true'] {
  border-color: var(--paper-edge);
  opacity: 0.4;
  cursor: default;
}

.letters .place,
.letters .tile {
  min-inline-size: 3.25rem;
  font-size: 1.2em;
}

.place {
  border-style: dashed;
}

.place:has(.ar-inline) {
  border-style: solid;
}

.place.target {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, var(--paper));
}

.place.right {
  border: 1px solid var(--malachite);
  background: color-mix(in srgb, var(--malachite) 14%, var(--paper));
}

.place.wrong {
  border: 1px solid var(--brick);
  background: color-mix(in srgb, var(--brick) 10%, var(--paper));
}

.fields:disabled .place {
  cursor: default;
}

.verdict {
  margin-inline-start: 0.5rem;
}

.right .verdict {
  color: var(--malachite);
}

.wrong .verdict {
  color: var(--brick);
}

.letters .places {
  align-items: start;
}

.letters li {
  display: grid;
  justify-items: center;
}

.solution {
  color: var(--malachite);
}

.letters .solution {
  font-size: 1.2em;
}

/* One form under the other, with its name in front. */
.forms .places {
  display: grid;
}

.forms .places li {
  display: grid;
  grid-template-columns: 7rem minmax(0, auto) minmax(0, 1fr);
  align-items: center;
  gap: 0.25rem 0.75rem;
}

.forms .place {
  min-inline-size: 9rem;
  /* Keeps a place that gets the keyboard focus out from under the tiles below. */
  scroll-margin-block-end: 14rem;
}

/* The places fill a phone, so the tiles stay at the bottom of the screen until the reader gets there. */
@media (min-height: 40rem) {
  .forms .tiles {
    position: sticky;
    inset-block-end: 0;
    padding-block: 0.75rem;
    border-block-start: 1px solid var(--paper-edge);
    background: var(--paper);
  }
}

.forms .label {
  font-weight: 600;
}

/* `rem` grows with the text size, but the screen doesn't. (In a media query it never grows.) So this
   layout also has to fit the largest text. */
@media (max-width: 40rem) {
  .forms .places li {
    grid-template-columns: 36% minmax(0, 1fr);
  }

  .forms .label {
    font-size: min(1rem, 5.2vw); /* the longest word still fits its column */
  }

  .forms .place {
    min-inline-size: 0;
  }

  .forms .solution {
    grid-column: 2;
    justify-self: center;
  }
}
</style>
