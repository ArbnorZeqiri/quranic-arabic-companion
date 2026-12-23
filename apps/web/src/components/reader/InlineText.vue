<script setup lang="ts">
import QuranText from '@/components/QuranText.vue'
import type { Inline } from '@/content/schema'
import { latinForDisplay } from '@/lib/latin'

// Strong and emphasised text can hold more text, so this component also uses itself.
// Vue allows that by file name, without an import.
defineProps<{ content: Inline[] }>()
</script>

<template>
  <template v-for="(node, i) in content" :key="i">
    <template v-if="typeof node === 'string'">{{ latinForDisplay(node) }}</template>
    <span v-else-if="node.type === 'arabic'" class="ar-inline" lang="ar" dir="rtl">{{ node.text }}</span>
    <QuranText v-else-if="node.type === 'quran'" class="quran-inline" :place="node.ref" />
    <strong v-else-if="node.type === 'strong'"><InlineText :content="node.content" /></strong>
    <em v-else><InlineText :content="node.content" /></em>
  </template>
</template>

<style scoped>
.quran-inline {
  font-size: calc(1.25em * var(--arabic-scale));
  line-height: var(--arabic-line);
  font-weight: 400;
  color: var(--accent);
}
</style>
