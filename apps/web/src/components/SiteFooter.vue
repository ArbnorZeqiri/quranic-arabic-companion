<script setup lang="ts">
import { ref } from 'vue'
import QuranText from '@/components/QuranText.vue'
import { PRIVACY_PATH } from '@/content/pages'
import { messages } from '@/lib/language'
import { isSaved } from '@/lib/offline'
import { loadSurahs } from '@/lib/quran'
import { repoUrl } from '@/lib/site'

const t = messages.frame

/** "And say: My Lord, increase me in knowledge." */
const place = { surah: 20, ayah: 114, words: [13, 16] as [number, number] }

// The page doesn't wait for this line. If it can't be loaded, the footer stays without it.
const isLoaded = ref(false)
loadSurahs([place.surah]).then(
  () => (isLoaded.value = true),
  () => {},
)
</script>

<template>
  <footer class="site-footer">
    <div class="wrap inner">
      <nav :aria-label="t.aboutMenu">
        <RouterLink to="/#roadmap">{{ t.roadmap }}</RouterLink>
        <RouterLink to="/#sources">{{ t.sources }}</RouterLink>
        <RouterLink :to="PRIVACY_PATH">{{ messages.pages.privacy.title }}</RouterLink>
      </nav>
      <p class="verse"><QuranText v-if="isLoaded" :place="place" /></p>
      <p>
        {{ t.fonts }}
        <a :href="repoUrl">{{ t.code }}</a>
      </p>
      <p v-if="isSaved">{{ t.saved }}</p>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  --focus: var(--gold);
  background: var(--night);
  color: #b9c4d4;
  padding-block: 2.5rem;
  font-size: var(--small);
}

.inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 2rem;
}

nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
}

.verse {
  /* keeps its height while the text loads, so nothing jumps */
  min-block-size: 2em;
  font-size: calc(1.6rem * var(--arabic-scale));
  line-height: 2;
  color: var(--gold-light);
}
</style>
