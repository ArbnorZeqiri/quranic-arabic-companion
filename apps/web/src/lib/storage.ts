import { reactive } from 'vue'

/**
 * Keeps things in this browser, with `localStorage`. Nothing is sent anywhere.
 *
 * The browser may block the storage, it may be full, and it may hold something that an older
 * version of the app wrote. None of that may stop the app, so no function here throws, and
 * everything that is read goes through a `parse` function that accepts any value.
 */

/** Tells the pages whether the browser saves anything, so that they can say so. */
export const saving = reactive({ works: true })

// All sites on the same domain share one storage, and GitHub Pages puts every project of an
// account on one domain. So the names start with the name of this app.
export const PREFIX = 'quranic-arabic-companion:'

export function load(name: string): unknown {
  let text = null
  try {
    text = localStorage.getItem(PREFIX + name)
  } catch {
    saving.works = false
  }
  try {
    return JSON.parse(text ?? 'null')
  } catch {
    return null
  }
}

/** Returns whether it worked. */
export function save(name: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(value))
    saving.works = true
  } catch {
    // The change itself still counts until the page is closed.
    saving.works = false
  }
  return saving.works
}

/** A reactive object that is still there on the next visit. */
export function stored<T extends object>(name: string, parse: (saved: unknown) => T) {
  const state = reactive(parse(load(name)))
  // Not the same as `saving.works`: in a full storage, a small value may fit and a big one not.
  let isSaved = true
  return {
    state,
    change(part: Partial<T>) {
      Object.assign(state, part)
      isSaved = save(name, state)
    },
    /** Takes over what another tab has saved. What couldn't be saved here is only in the memory. */
    reload() {
      if (isSaved) Object.assign(state, parse(load(name)))
    },
  }
}

/** The fields of a saved object, or none at all if it isn't an object. */
export function fieldsOf(saved: unknown): Record<string, unknown> {
  return typeof saved === 'object' && saved !== null ? { ...saved } : {}
}
