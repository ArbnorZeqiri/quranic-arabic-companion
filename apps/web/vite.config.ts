import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

/** The fields to bundle. Keep in step with `SurahFile` in src/lib/quran.ts. */
interface BundledSurah {
  id: number
  name: string
  transliteration: string // the sūrah's name in Latin letters
  total_verses: number
  verses: { id: number; text: string }[]
}

/**
 * Bundles only the fields listed above. The sūrah files also hold a
 * transliteration of every āyah that the app doesn't use and that has its own
 * terms (see docs/ATTRIBUTIONS.md). The stored files are never changed.
 */
function quranTextOnly(): Plugin {
  let filtered = false
  return {
    name: 'quran-text-only',
    enforce: 'pre', // run while the file is still JSON, before Vite makes it a module
    transform(code, file) {
      // `(\?|$)` also catches imports ending in `?raw` or `?url`. Vite has already
      // turned those into JavaScript, so JSON.parse throws and the build stops.
      if (!/\/content\/quran\/[^/]+\.json(\?|$)/.test(file)) return
      const { id, name, transliteration, total_verses, verses } = JSON.parse(code) as BundledSurah
      const surah: BundledSurah = {
        id,
        name,
        transliteration,
        total_verses,
        verses: verses.map(({ id, text }) => ({ id, text })),
      }
      filtered = true
      return { code: JSON.stringify(surah), map: null }
    },
    // Vite calls this only for a build, not in the dev server.
    generateBundle() {
      if (!filtered) this.error('No file from content/quran/ was filtered. Check the pattern above.')
    },
  }
}

// BASE_PATH is set by the GitHub Pages workflow (e.g. "/quranic-arabic-companion/").
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [quranTextOnly(), vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@content': fileURLToPath(new URL('../../content', import.meta.url)),
    },
  },
  server: {
    fs: {
      // allow importing the verified Quran text from /content
      allow: ['../..'],
    },
  },
})
