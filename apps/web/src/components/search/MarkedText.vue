<script setup lang="ts">
import { watchEffect } from 'vue'
import QuranText from '@/components/QuranText.vue'
import { isLoaded, loadSurahs } from '@/lib/quran'
import type { Run } from '@/lib/search'

const { runs } = defineProps<{ runs: Run[] }>()

// A result can quote any sūrah. Until its text is here, or if it can't be loaded, the result
// shows only the number of the āyah.
watchEffect(() => {
  const surahs = runs.flatMap((run) => (run.type === 'quran' ? [run.place.surah] : []))
  loadSurahs(surahs).catch(() => {})
})
</script>

<template>
  <template v-for="(run, i) in runs" :key="i">
    <template v-if="run.type === 'quran'">
      <QuranText v-if="isLoaded(run.place.surah)" class="quote" :place="run.place" :marked="run.marked" />
      <template v-else>({{ run.place.surah }}:{{ run.place.ayah }})</template>
    </template>
    <span
      v-else
      :class="{ 'ar-inline': run.type === 'arabic' }"
      :lang="run.type === 'arabic' ? 'ar' : undefined"
      :dir="run.type === 'arabic' ? 'rtl' : undefined"
      ><template v-for="(part, j) in run.parts" :key="j"
        ><mark v-if="part.marked">{{ part.text }}</mark
        ><template v-else>{{ part.text }}</template></template
      ></span
    >
  </template>
</template>

<style scoped>
.quote {
  font-size: calc(1.25em * var(--arabic-scale));
  line-height: 2;
}
</style>
