import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

const template = join(import.meta.dirname, 'service-worker.js')
const hash = (content: string | Buffer) => createHash('sha256').update(content).digest('base64')

/** Everything the app needs. The PDFs are too big, and one HTML file is enough for all pages. */
export function filesToSave(folder: string): Record<string, string> {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1).replaceAll('\\', '/'))
    .filter((path) => path === 'index.html' || !/\.(html|pdf)$|^sw\.js$/.test(path))
    .sort()
  return Object.fromEntries(files.map((path) => [path, `sha256-${hash(readFileSync(join(folder, path)))}`]))
}

export function serviceWorker(files: Record<string, string>): string {
  const list = JSON.stringify(files)
  // A function as the replacement, because `$` has a special meaning in a string.
  return readFileSync(template, 'utf8')
    .replace('__FILES__', () => list)
    .replace('__VERSION__', () => JSON.stringify(hash(list)))
}

/** Writes sw.js after everything else, with the list of files that it saves on the device. */
export function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    // After the other plugins, so that the list has every file.
    writeBundle: {
      order: 'post',
      sequential: true,
      handler({ dir }) {
        if (dir) writeFileSync(join(dir, 'sw.js'), serviceWorker(filesToSave(dir)))
      },
    },
  }
}
