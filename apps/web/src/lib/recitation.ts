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
    // An element that was given up can still send events. They say nothing about the next one.
    const on = (event: string, change: () => void) =>
      element.addEventListener(event, () => {
        if (element === audio) change()
      })
    // Every event that changes the state, so that it is also right when the pause comes from
    // the keys of a headset or because another app starts to play.
    on('playing', () => (state.value = 'playing'))
    on('waiting', () => (state.value = 'loading'))
    on('pause', () => (state.value = element.currentTime > 0 ? 'paused' : 'ready'))
    on('ended', () => (state.value = 'ready'))
    on('error', fail)
    return element
  }

  function fail() {
    stop() // the next try starts afresh
    state.value = 'failed'
  }

  function toggle() {
    if (state.value === 'playing' || state.value === 'loading') {
      // Before the first sound there is nothing to continue, so the download ends too.
      if (audio?.currentTime) audio.pause()
      else stop()
      return
    }
    state.value = 'loading'
    const element = (audio ??= open())
    element.play().catch((error: unknown) => {
      // A pause before the first sound ends `play()` with an AbortError. Nothing is wrong then.
      const isPause = error instanceof DOMException && error.name === 'AbortError'
      if (element === audio && !isPause) fail()
    })
  }

  /** Ends the sound and the download. */
  function stop() {
    const element = audio
    audio = undefined
    element?.pause()
    element?.removeAttribute('src')
    element?.load() // without an address, this ends the download
    state.value = 'ready'
  }

  return { state, toggle, stop }
}
