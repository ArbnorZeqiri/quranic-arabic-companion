import { ref } from 'vue'

/** True when every page is saved on this device. */
export const isSaved = ref(false)

/** Starts the service worker, which saves the app (see apps/web/offline/service-worker.js). */
export function saveForOffline() {
  // Only the finished build has the file, and only secure pages may use it.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      await navigator.serviceWorker.ready
      isSaved.value = true
    } catch (error) {
      console.warn('The app could not be saved for use without a connection.', error)
    }
  })
}
