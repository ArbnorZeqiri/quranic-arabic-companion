<script setup lang="ts">
import MessageText from '@/components/MessageText.vue'
import type { TranslatedAyah, Translation } from '@/content/schema'
import { messages } from '@/lib/language'

/**
 * A published translation of one āyah. Its publisher allows it to be shown only unchanged and
 * complete, so every letter, bracket and footnote number is shown as it is in the source.
 * That is why the text doesn't go through `latinForDisplay()`.
 */
defineProps<{
  ayah: TranslatedAyah
  source: Pick<Translation, 'publisher' | 'version' | 'url'>
}>()

const t = messages.translation

// The sign for "may Allah's blessing and peace be upon him" is one Arabic character. Literata
// doesn't have it. The brackets in the pattern make `split` keep the sign as a piece of its own.
const BLESSING = '\uFDFA'
const pieces = (text: string) => text.split(new RegExp(`(${BLESSING})`)).filter(Boolean)
</script>

<template>
  <div class="translation">
    <!-- No spaces between the pieces: a footnote mark stands directly after its word. -->
    <p class="translated"
      ><template v-for="(part, i) in ayah.text" :key="i"
        ><template v-if="typeof part === 'string'"
          ><template v-for="(piece, j) in pieces(part)" :key="j"
            ><span v-if="piece === BLESSING" class="ar-inline" lang="ar" dir="rtl">{{ piece }}</span
            ><template v-else>{{ piece }}</template></template
          ></template
        ><sup v-else :id="`mark-${part.note}`"
          ><RouterLink :to="{ hash: `#note-${part.note}` }" :aria-label="t.footnote(part.note)">[{{ part.note }}]</RouterLink></sup
        ></template
      ></p
    >
    <ul v-if="ayah.notes.length" class="notes" role="list" :aria-label="t.footnotes">
      <li v-for="note in ayah.notes" :id="`note-${note.number}`" :key="note.number">
        <RouterLink :to="{ hash: `#mark-${note.number}` }" :aria-label="t.back(note.number)">[{{ note.number }}]</RouterLink>
        {{ note.text }}
      </li>
    </ul>
    <p class="source">
      <MessageText :text="t.source(source.publisher, source.version)">
        <template #quranenc="{ text }"><a :href="source.url">{{ text }}</a></template>
      </MessageText>
    </p>
  </div>
</template>

<style scoped>
.translation {
  display: grid;
  gap: 0.6rem;
  margin-block-start: 0.75rem;
}

/* Footnote marks and the Arabic sign must not push the lines apart. */
sup,
.ar-inline {
  line-height: 0;
}

sup {
  font-size: 0.75em;
}

sup a,
.notes a {
  color: var(--accent);
}

.notes {
  display: grid;
  gap: 0.35rem;
  max-inline-size: var(--measure);
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--small);
  line-height: 1.6;
}

/* A footnote can have more than one line in the source. */
.notes li {
  white-space: pre-line;
}

.source {
  font-size: var(--small);
  line-height: 1.6;
  color: var(--ink-soft);
}
</style>
