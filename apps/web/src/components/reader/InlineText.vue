<script setup lang="ts">
import QuranText from '@/components/QuranText.vue'
import { bookPath, chapterPath } from '@/content/pages'
import type { Inline } from '@/content/schema'
import { latinForDisplay } from '@/lib/latin'

// Strong text, emphasised text, phrases and links hold more text, so this component also uses itself.
// Vue allows that by file name, without an import.
defineProps<{
  content: Inline[]
  /** The pieces of a phrase get no direction of their own, or their letters would not join. */
  inPhrase?: boolean
}>()

/** Three or four single letters, as in ك ت ب. They stay on one line. */
const isRoot = (text: string) => /^\S \S \S( \S)?$/.test(text)
</script>

<template>
  <template v-for="(node, i) in content" :key="i">
    <template v-if="typeof node === 'string'">{{ latinForDisplay(node) }}</template>
    <template v-else-if="node.type === 'arabic' && inPhrase">{{ node.text }}</template>
    <span v-else-if="node.type === 'arabic'" class="ar-inline" :class="{ root: isRoot(node.text) }" lang="ar" dir="rtl">{{ node.text }}</span>
    <QuranText v-else-if="node.type === 'quran'" class="quran-inline" :place="node.ref" />
    <RouterLink v-else-if="node.type === 'chapter-link'" :to="node.chapter ? chapterPath(node.book, node.chapter) : bookPath(node.book)">
      <InlineText :content="node.content" />
    </RouterLink>
    <span v-else-if="node.type === 'phrase'" class="ar-inline" lang="ar" dir="rtl"><InlineText :content="node.content" in-phrase /></span>
    <strong v-else-if="node.type === 'strong'"><InlineText :content="node.content" :in-phrase="inPhrase" /></strong>
    <em v-else><InlineText :content="node.content" :in-phrase="inPhrase" /></em>
  </template>
</template>

<style scoped>
.root {
  white-space: nowrap;
}

.quran-inline {
  font-size: calc(1.25em * var(--arabic-scale));
  line-height: 2;
  font-weight: 400;
  color: var(--accent);
}
</style>
