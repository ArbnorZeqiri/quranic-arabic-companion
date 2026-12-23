<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QuranText from '@/components/QuranText.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import SearchGroup from '@/components/search/SearchGroup.vue'
import SearchResult from '@/components/search/SearchResult.vue'
import { ayahPath } from '@/content/pages'
import { toArabicDigits } from '@/lib/quran'
import {
  areQuotesLoaded,
  countWordsWithRoot,
  isArabicQuery,
  isIndexLoaded,
  isTooShort,
  loadIndex,
  loadQuotes,
  search,
} from '@/lib/search'

const route = useRoute()
const router = useRouter()

/** What the address asks for. `?q=a&q=b` gives a list, and an address without `q` nothing. */
const asked = () => [route.query.q].flat()[0]?.trim() ?? ''

const text = ref(asked())
const query = computed(() => text.value.trim())

// ---- the results

const failed = ref(false)
watch(
  query,
  async (typed) => {
    if (!typed || isTooShort(typed)) return
    failed.value = false
    try {
      await (isArabicQuery(typed) ? loadQuotes() : loadIndex())
    } catch {
      failed.value = true
    }
  },
  { immediate: true },
)

const results = computed(() => {
  if (!query.value || isTooShort(query.value) || !isIndexLoaded()) return
  return search(query.value)
})
const total = computed(() => {
  if (!results.value) return 0
  const { roots, ayat, passages } = results.value
  return roots.reduce((sum, root) => sum + root.results.length, 0) + ayat.length + passages.length
})

const summary = computed(() => {
  if (!query.value) return ''
  if (isTooShort(query.value)) return 'Type at least two letters.'
  if (!results.value) return failed.value ? '' : 'Loading…'
  const found = total.value === 1 ? '1 result' : `${total.value || 'No'} results`
  const isPartial = isArabicQuery(query.value) && !areQuotesLoaded()
  if (!isPartial) return found
  return failed.value
    ? `${found}. The āyāt that the books quote couldn’t be loaded, so some may be missing.`
    : `${found}. Loading more…`
})

// ---- the address follows the text, once the typing pauses

const PAUSE = 300
let timer: number | undefined
/** The query that this page last put in the address, or read from it. */
let saved = query.value
/** The summary for screen readers, which would otherwise read it after every letter. */
const announced = ref('')

function onInput(event: Event) {
  text.value = (event.target as HTMLInputElement).value
  window.clearTimeout(timer)
  timer = window.setTimeout(save, PAUSE)
}

function save() {
  window.clearTimeout(timer)
  if (query.value === saved) return
  saved = query.value
  // `replace`, so "back" leaves the search instead of going through every pause in the typing.
  router.replace({ query: saved ? { q: saved } : {} })
}

watch([summary, () => route.query.q], () => {
  if (query.value === saved) announced.value = summary.value
})
onBeforeUnmount(() => window.clearTimeout(timer))

const summaryLine = useTemplateRef<HTMLElement>('summaryLine')
async function goToResults() {
  await nextTick()
  // This also closes the keyboard of a phone, which covers half of the results.
  summaryLine.value?.focus()
}

function submit() {
  save()
  if (query.value) goToResults()
}

// The address changed from outside: "back", "forward", or a link to an example.
watch(asked, (q) => {
  if (q === saved) return
  saved = q
  text.value = q
  if (q) goToResults()
})

const EXAMPLES = {
  latin: ['mudaf', 'irab', 'verbal noun'],
  arabic: ['كتاب', 'رحمة'],
  root: ['ك ت ب', 'ق و ل'],
}
</script>

<template>
  <div class="search wrap">
    <h1>Search</h1>

    <form role="search" @submit.prevent="submit">
      <label for="search-box">Search the six books and Sūrat al-Kahf</label>
      <div class="box">
        <!-- Not `v-model`: on many phones that waits until a whole word is typed. -->
        <input
          id="search-box"
          type="search"
          name="q"
          dir="auto"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          enterkeyhint="search"
          :autofocus="!text"
          :value="text"
          @input="onInput"
        />
        <button type="submit">Search</button>
      </div>
    </form>

    <p v-show="summary" ref="summaryLine" class="summary" tabindex="-1">{{ summary }}</p>
    <p class="visually-hidden" role="status">{{ announced }}</p>

    <p v-if="failed && !results">
      The search couldn’t be loaded. Check your internet connection, then
      <a :href="router.resolve({ query: { q: query } }).href">try again</a>.
    </p>

    <template v-if="results && total">
      <ReviewNotice>
        This is about the books. The āyāt come from the published Qur’an text.
      </ReviewNotice>

      <SearchGroup v-for="root in results.roots" :key="root.letters" :items="root.results">
        <template #title>Root <span lang="ar" dir="rtl">{{ root.letters }}</span></template>
        <template #intro>
          <p class="intro">
            Words that the books give this root, and places that mention it. The books name the root of
            only {{ countWordsWithRoot() }} words, so other words can have this root too.
          </p>
        </template>
        <template #default="{ item }"><SearchResult :result="item" /></template>
      </SearchGroup>

      <SearchGroup :items="results.ayat">
        <template #title>Āyāt of Sūrat al-Kahf</template>
        <template #default="{ item }">
          <li>
            <h3><RouterLink :to="ayahPath(item.ayah)">Al-Kahf 18:{{ item.ayah }}</RouterLink></h3>
            <p class="ayah" lang="ar" dir="rtl">
              <QuranText :place="{ surah: 18, ayah: item.ayah }" :marked="item.marked" />
              <span class="quran ayah-end" aria-hidden="true">{{ '\u06DD' + toArabicDigits(item.ayah) }}</span>
            </p>
          </li>
        </template>
      </SearchGroup>

      <SearchGroup :items="results.passages">
        <template #title>{{ isArabicQuery(query) ? 'Arabic in the books' : 'English in the books' }}</template>
        <template #default="{ item }"><SearchResult :result="item" /></template>
      </SearchGroup>
    </template>

    <section v-if="!query || (results && !total)" class="tips" aria-labelledby="tips-title">
      <h2 id="tips-title">{{ query ? 'Try it another way' : 'Three ways to search' }}</h2>
      <dl>
        <div>
          <dt>In English</dt>
          <dd>
            Words from the explanations, or an Arabic term in Latin letters. Capitals and the signs on
            letters don’t matter: “irab” finds <i>i‘rāb</i>. Try fewer words, or only the start of one.
          </dd>
          <dd class="examples">
            <RouterLink v-for="q in EXAMPLES.latin" :key="q" :to="{ query: { q } }">{{ q }}</RouterLink>
          </dd>
        </div>
        <div>
          <dt>In Arabic</dt>
          <dd>
            With or without vowel marks. The forms of alif count as one letter, and so do
            <span class="ar-inline" lang="ar">ى</span> and <span class="ar-inline" lang="ar">ي</span>, and
            <span class="ar-inline" lang="ar">ة</span> and <span class="ar-inline" lang="ar">ه</span>. Āyāt of other
            sūrahs are found only if a book quotes them.
          </dd>
          <dd class="examples">
            <RouterLink v-for="q in EXAMPLES.arabic" :key="q" lang="ar" dir="rtl" :to="{ query: { q } }">{{ q }}</RouterLink>
          </dd>
        </div>
        <div>
          <dt>By root</dt>
          <dd>
            Type the three or four root letters, with or without spaces. This finds only words whose root
            the books name, so try the word itself too.
          </dd>
          <dd class="examples">
            <RouterLink v-for="q in EXAMPLES.root" :key="q" lang="ar" dir="rtl" :to="{ query: { q } }">{{ q }}</RouterLink>
          </dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
.search {
  display: grid;
  grid-template-columns: minmax(0, 46rem);
  gap: 1.5rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

h1 {
  font-size: clamp(1.9rem, 4.4vw, 2.9rem);
  font-variation-settings: 'opsz' 60;
  letter-spacing: -0.01em;
}

label {
  color: var(--ink-soft);
}

.box {
  display: flex;
  gap: 0.6rem;
  margin-block-start: 0.4rem;
}

input,
.box button {
  border: 1px solid var(--ink-soft);
  border-radius: 3px;
  font: inherit;
}

input {
  flex: 1;
  /* without this, an input is never narrower than about 20 letters */
  min-inline-size: 0;
  padding: 0.55rem 0.8rem;
  background: transparent;
  color: inherit;
  /* Amiri draws the Arabic letters, because Literata has none */
  font-family: 'Literata', 'Amiri', serif;
  font-size: 1.2rem;
}

.box button {
  padding: 0.55rem 1.1rem;
  background: var(--ink);
  color: var(--paper);
  font-weight: 500;
  cursor: pointer;
}

.box button:hover {
  background: var(--ink-soft);
}

.summary {
  font-weight: 500;
}

.intro {
  margin-block-start: 0.4rem;
  font-size: var(--small);
  color: var(--ink-soft);
}

h3 {
  font-size: 1.15rem;
  line-height: 1.5;
}

.ayah {
  max-inline-size: none;
  margin-block-start: 0.3rem;
  font-size: clamp(1.4rem, 4.5vw, 1.7rem);
  line-height: 2.2;
}

.ayah-end {
  color: var(--ink-soft);
  white-space: nowrap;
}

.tips h2 {
  font-size: 1.5rem;
}

.tips dl {
  display: grid;
  gap: 1.5rem;
  margin: 1rem 0 0;
}

.tips dt {
  font-weight: 600;
}

.tips dd {
  margin: 0;
  max-inline-size: var(--measure);
}

.examples {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  margin-block-start: 0.35rem;
}

.examples a {
  font-weight: 500;
}

.examples a:lang(ar) {
  font-size: 1.3rem;
}
</style>
