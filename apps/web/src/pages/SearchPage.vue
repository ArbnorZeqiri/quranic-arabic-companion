<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import MessageText from '@/components/MessageText.vue'
import QuranText from '@/components/QuranText.vue'
import ReviewNotice from '@/components/ReviewNotice.vue'
import SearchGroup from '@/components/search/SearchGroup.vue'
import SearchResult from '@/components/search/SearchResult.vue'
import { ayahPath } from '@/content/pages'
import { messages } from '@/lib/language'
import { toArabicDigits } from '@/lib/quran'
import {
  areQuotesLoaded,
  countWordsWithRoot,
  isArabicQuery,
  isIndexLoaded,
  isTooShort,
  joinRoot,
  loadIndex,
  loadQuotes,
  search,
} from '@/lib/search'

const t = messages.searchPage
const route = useRoute()
const router = useRouter()

/** What the address asks for. `?q=a&q=b` gives a list, and an address without `q` nothing. */
const asked = () => [route.query.q].flat()[0]?.trim() ?? ''

const text = ref(asked())
const query = computed(() => text.value.trim())
/** Set when someone writes a root letter by letter: the same letters as one word. */
const joined = computed(() => joinRoot(query.value))
/** Only a search for an Arabic word looks through the āyāt that the books quote. */
const needsQuotes = computed(() => isArabicQuery(query.value) && !joined.value)

// ---- the results

const failed = ref(false)
watch(
  query,
  async (typed) => {
    if (!typed || isTooShort(typed)) return
    failed.value = false
    try {
      await (needsQuotes.value ? loadQuotes() : loadIndex())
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
  const inRoots = roots.reduce((sum, { words, mentions }) => sum + words.length + mentions.length, 0)
  return inRoots + ayat.length + passages.length
})

const summary = computed(() => {
  if (!query.value) return ''
  if (isTooShort(query.value)) return t.tooShort
  if (!results.value) return failed.value ? '' : t.loading
  const found = t.results(total.value, query.value)
  if (!needsQuotes.value || areQuotesLoaded()) return found
  return `${found}. ${failed.value ? t.quotesFailed : t.loadingMore}`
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
// A new address cancels a click on a link that is still loading. So stop when someone leaves, not
// only when the page is gone.
onBeforeRouteLeave(() => window.clearTimeout(timer))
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
  arabic: ['كتاب', 'رحمة'],
  root: ['ك ت ب', 'ق و ل'],
}
</script>

<template>
  <div class="search wrap">
    <h1>{{ messages.pages.search.title }}</h1>

    <form role="search" @submit.prevent="submit">
      <label for="search-box">{{ t.label }}</label>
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
        <button type="submit">{{ t.button }}</button>
      </div>
    </form>

    <p v-show="summary" ref="summaryLine" class="summary" tabindex="-1">{{ summary }}</p>
    <p class="visually-hidden" role="status">{{ announced }}</p>

    <p v-if="failed && !results">
      <MessageText :text="t.failed">
        <template #again="{ text }"><a :href="router.resolve({ query: { q: query } }).href">{{ text }}</a></template>
      </MessageText>
    </p>

    <template v-if="results && total">
      <ReviewNotice>{{ t.notice }}</ReviewNotice>

      <template v-for="root in results.roots" :key="root.letters">
        <SearchGroup :items="root.words">
          <template #title>
            <MessageText :text="t.withRoot"><template #root><span lang="ar" dir="rtl">{{ root.letters }}</span></template></MessageText>
          </template>
          <template #intro>
            <p class="intro">{{ t.withRootNote(countWordsWithRoot()) }}</p>
          </template>
          <template #default="{ item }"><SearchResult :result="item" /></template>
        </SearchGroup>
        <SearchGroup :items="root.mentions">
          <template #title>
            <MessageText :text="t.mentions"><template #root><span lang="ar" dir="rtl">{{ root.letters }}</span></template></MessageText>
          </template>
          <template #default="{ item }"><SearchResult :result="item" /></template>
        </SearchGroup>
      </template>

      <p v-if="joined">
        <MessageText :text="t.byRoot">
          <template #word="{ text }">
            <RouterLink :to="{ query: { q: joined } }">
              <MessageText :text="text"><template #ar><span lang="ar" dir="rtl">{{ joined }}</span></template></MessageText>
            </RouterLink>
          </template>
        </MessageText>
      </p>

      <SearchGroup :items="results.ayat">
        <template #title>{{ t.ayat }}</template>
        <template #default="{ item }">
          <li>
            <h3><RouterLink :to="ayahPath(item.ayah)">{{ t.ayah(item.ayah) }}</RouterLink></h3>
            <p class="ayah" lang="ar" dir="rtl">
              <QuranText :place="{ surah: 18, ayah: item.ayah }" :marked="item.marked" />
              <span class="quran ayah-end" aria-hidden="true">{{ '\u06DD' + toArabicDigits(item.ayah) }}</span>
            </p>
          </li>
        </template>
      </SearchGroup>

      <SearchGroup :items="results.passages">
        <template #title>{{ isArabicQuery(query) ? t.arabicInBooks : t.textInBooks }}</template>
        <template #default="{ item }"><SearchResult :result="item" /></template>
      </SearchGroup>
    </template>

    <p v-if="results && !total && joined">
      <MessageText :text="t.noRoot">
        <template #word="{ text }">
          <RouterLink :to="{ query: { q: joined } }">
            <MessageText :text="text"><template #ar><span lang="ar" dir="rtl">{{ joined }}</span></template></MessageText>
          </RouterLink>
        </template>
      </MessageText>
    </p>

    <section v-if="!query || (results && !total)" class="tips" aria-labelledby="tips-title">
      <h2 id="tips-title">{{ query ? t.otherTips : t.tips }}</h2>
      <dl>
        <div>
          <dt>{{ t.inText }}</dt>
          <dd><MessageText :text="t.inTextTip" /></dd>
          <dd class="examples">
            <RouterLink v-for="q in t.examples" :key="q" :to="{ query: { q } }">{{ q }}</RouterLink>
          </dd>
        </div>
        <div>
          <dt>{{ t.inArabic }}</dt>
          <dd><MessageText :text="t.inArabicTip" /></dd>
          <dd class="examples">
            <RouterLink v-for="q in EXAMPLES.arabic" :key="q" lang="ar" dir="rtl" :to="{ query: { q } }">{{ q }}</RouterLink>
          </dd>
        </div>
        <div>
          <dt>{{ t.rootTitle }}</dt>
          <dd>{{ t.rootTip }}</dd>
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
  font-size: clamp(min(1.9rem, var(--h1-most)), 4.4vw, 2.9rem);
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
  overflow-wrap: anywhere; /* it repeats what was typed, which can be one very long word */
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
  font-size: calc(clamp(1.4rem, 4.5vw * var(--english), 1.7rem) * var(--arabic-scale));
  line-height: 2.2;
}

.ayah-end {
  color: var(--ink-soft);
  white-space: nowrap;
}

.tips h2 {
  font-size: min(1.5rem, var(--h2-most));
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
  font-size: calc(1.3rem * var(--arabic-scale));
}
</style>
