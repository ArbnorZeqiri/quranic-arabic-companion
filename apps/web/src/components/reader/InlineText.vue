<script setup lang="ts">
import QuranText from '@/components/QuranText.vue'
import { chapterPath } from '@/content/pages'
import type { Inline } from '@/content/schema'
import { latinForDisplay } from '@/lib/latin'

// Strong text, emphasised text and links hold more text, so this component also uses itself.
// Vue allows that by file name, without an import.
defineProps<{ content: Inline[] }>()

/** Three or four single letters, as in ك ت ب. They stay on one line. */
const isRoot = (text: string) => /^\S \S \S( \S)?$/.test(text)
</script>

<template>
  <template v-for="(node, i) in content" :key="i">
    <template v-if="typeof node === 'string'">{{ latinForDisplay(node) }}</template>
    <span v-else-if="node.type === 'arabic'" class="ar-inline" :class="{ root: isRoot(node.text) }" lang="ar" dir="rtl">{{ node.text }}</span>
    <QuranText v-else-if="node.type === 'quran'" class="quran-inline" :place="node.ref" />
    <RouterLink v-else-if="node.type === 'chapter-link'" :to="chapterPath(node.book, node.chapter)">
      <InlineText :content="node.content" />
    </RouterLink>
    <strong v-else-if="node.type === 'strong'"><InlineText :content="node.content" /></strong>
    <em v-else><InlineText :content="node.content" /></em>
  </template>
</template>

<style scoped>
.root {
  white-space: nowrap;
}

.quran-inline {
  font-size: 1.25em;
  line-height: 1;
  font-weight: 400;
  color: var(--accent);
}
</style>
