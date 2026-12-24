import { ref } from 'vue'
import type { QuranRef } from '@/content/schema'

/**
 * Recordings of single āyāt, played from the servers of the Quran Foundation. Its terms ask us
 * to name the Foundation and the reciter and to keep no copies: see docs/ATTRIBUTIONS.md.
 */
export const RECITER = 'Mishari Rashid al-ʿAfasy'

export function recitationUrl({ surah, ayah }: QuranRef): string {
  const file = [surah, ayah].map((number) => String(number).padStart(3, '0')).join('')
  return `https://verses.quran.foundation/Alafasy/mp3/${file}.mp3`
}

export type PlayerState = 'ready' | 'loading' | 'playing' | 'paused' | 'failed'

/** Plays one recording. The browser doesn't contact the server before the first `toggle()`. */
export function createPlayer(url: string) {
  const state = ref<PlayerState>('ready')
  let audio: HTMLAudioElement | undefined

  function open(): HTMLAudioElement {
    const element = new Audio(url)
    // Every event that changes the state, so that it is also right when the pause comes from
    // the keys of a headset or because another app starts to play.
    element.addEventListener('playing', () => (state.value = 'playing'))
    element.addEventListener('waiting', () => (state.value = 'loading'))
    element.addEventListener('pause', () => (state.value = element.currentTime > 0 ? 'paused' : 'ready'))
    element.addEventListener('ended', () => (state.value = 'ready'))
    element.addEventListener('error', fail)
    return element
  }

  function fail() {
    audio = undefined // the next try starts afresh
    state.value = 'failed'
  }

  function toggle() {
    if (state.value === 'playing' || state.value === 'loading') {
      audio?.pause()
      return
    }
    state.value = 'loading'
    audio ??= open()
    audio.play().catch((error: unknown) => {
      // A pause before the first sound ends `play()` with an AbortError. Nothing is wrong then.
      if (!(error instanceof DOMException && error.name === 'AbortError')) fail()
    })
  }

  /** Ends the sound and the download. */
  function stop() {
    audio?.pause()
    audio?.removeAttribute('src')
    audio?.load()
    audio = undefined
    state.value = 'ready'
  }

  return { state, toggle, stop }
}
