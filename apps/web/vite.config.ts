import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { offline } from './offline/plugin.ts'
import { topics } from './src/content/reference.ts'
import type { Book } from './src/content/schema.ts'
import { titlesIn } from './src/content/titles.ts'
import { en } from './src/messages/en.ts'
import { sq } from './src/messages/sq.ts'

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

/**
 * GitHub Pages only serves files that exist, but the app has one HTML file for every address.
 * So the build writes a copy of it for each page, with that page's own title
 * and description for search results and shared links. Any other address gets 404.html,
 * which opens the app too, and the app then says that the page doesn't exist.
 */
function htmlPerPage(): Plugin {
  return {
    name: 'html-per-page',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) return
      const home = readFileSync(join(dir, 'index.html'), 'utf8')
      const write = (folder: string, language: string, title: string, description: string) => {
        let html = replaceOnce(home, /<html lang="en">/, `<html lang="${language}">`)
        html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
        html = replaceOnce(html, /(<meta name="description" content=")[^"]*/, `$1${escapeHtml(description)}`)
        mkdirSync(join(dir, folder), { recursive: true })
        writeFileSync(join(dir, folder, 'index.html'), html)
      }
      for (const [language, start, messages] of [['en', '', en], ['sq', 'sq', sq]] as const) {
        const list = new URL(`./src/content/generated/${language}/books.json`, import.meta.url)
        const books = JSON.parse(readFileSync(list, 'utf8')) as Book[]
        write(start, language, messages.siteName, messages.siteDescription)
        for (const page of titlesIn(messages).allPages(books, topics)) {
          write(join(start, page.path), language, `${page.title} · ${messages.siteName}`, page.description)
        }
      }
      writeFileSync(join(dir, '404.html'), home)
    },
  }
}

function replaceOnce(text: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(text)) throw new Error(`index.html has no match for ${pattern}`)
  return text.replace(pattern, replacement)
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
}

// BASE_PATH is set by the GitHub Pages workflow (e.g. "/quranic-arabic-companion/").
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [quranTextOnly(), vue(), htmlPerPage(), offline()],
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
