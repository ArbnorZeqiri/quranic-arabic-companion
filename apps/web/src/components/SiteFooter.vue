<script setup lang="ts">
import { ref } from 'vue'
import QuranText from '@/components/QuranText.vue'
import { privacyPage } from '@/content/pages'
import { isSaved } from '@/lib/offline'
import { loadSurahs } from '@/lib/quran'
import { repoUrl } from '@/lib/site'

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
      <nav aria-label="About this site">
        <RouterLink to="/#roadmap">Roadmap</RouterLink>
        <RouterLink to="/#sources">Sources</RouterLink>
        <RouterLink :to="privacyPage.path">{{ privacyPage.title }}</RouterLink>
      </nav>
      <p class="verse"><QuranText v-if="isLoaded" :place="place" /></p>
      <p>
        Fonts: Amiri, Amiri Quran and Literata, under the SIL Open Font License.
        <a :href="repoUrl">Source code on GitHub</a>
      </p>
      <p v-if="isSaved">
        Every page is now saved on this device, so you can read without a connection. Only the PDFs
        need one.
      </p>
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
