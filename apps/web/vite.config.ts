import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

/**
 * Bundles only the number and text of each āyah. The sūrah files also hold a
 * transliteration that the app doesn't use and that has its own terms (see
 * docs/ATTRIBUTIONS.md). The stored files are never changed.
 */
function quranTextOnly(): Plugin {
  return {
    name: 'quran-text-only',
    enforce: 'pre', // run while the file is still JSON, before Vite makes it a module
    transform(code, file) {
      if (!/\/content\/quran\/[^/]+\.json$/.test(file)) return
      const surah = JSON.parse(code) as { verses: { id: number; text: string }[] }
      const verses = surah.verses.map(({ id, text }) => ({ id, text }))
      return { code: JSON.stringify({ ...surah, verses }), map: null }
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
