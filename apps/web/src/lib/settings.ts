import { fieldsOf, stored } from './storage.ts'

// `as const` keeps the exact words, so TypeScript can turn the lists into types.
export const THEMES = ['device', 'light', 'dark'] as const
export const SIZES = ['normal', 'large', 'larger', 'largest'] as const

export type Theme = (typeof THEMES)[number] // 'device' | 'light' | 'dark'
export type Size = (typeof SIZES)[number]

export interface Settings {
  theme: Theme
  arabic: Size
  english: Size
}

/** Each setting is checked by itself, so one unknown value doesn't reset the others. */
export function parseSettings(saved: unknown): Settings {
  const { theme, arabic, english } = fieldsOf(saved)
  return {
    theme: THEMES.find((known) => known === theme) ?? 'device',
    arabic: SIZES.find((known) => known === arabic) ?? 'normal',
    english: SIZES.find((known) => known === english) ?? 'normal',
  }
}

const { state, change, reload } = stored('settings', parseSettings)

export const settings = state
export const changeSettings = change
export const reloadSettings = reload

export function resetSettings() {
  change(parseSettings(undefined))
}
