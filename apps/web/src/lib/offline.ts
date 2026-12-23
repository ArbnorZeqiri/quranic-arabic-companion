import { ref } from 'vue'

/** True when every page is saved on this device. */
export const isSaved = ref(false)
/** True when a newer version of the app is saved and waits to be used. */
export const hasUpdate = ref(false)
/** False when the device has no connection. Then the PDFs can't be downloaded. */
export const isOnline = ref(true)

let registration: ServiceWorkerRegistration | undefined

/** Starts the service worker, which saves the app (see apps/web/offline/service-worker.js). */
export function saveForOffline() {
  const checkConnection = () => (isOnline.value = navigator.onLine)
  checkConnection()
  window.addEventListener('online', checkConnection)
  window.addEventListener('offline', checkConnection)

  // Only the finished build has the file, and only secure pages may use it.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // After the page has loaded, so that saving the other pages doesn't slow it down.
  window.addEventListener('load', async () => {
    try {
      registration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      watchForUpdates(registration)
      await navigator.serviceWorker.ready
      isSaved.value = true
    } catch (error) {
      console.warn('The app could not be saved for use without a connection.', error)
    }
  })
}

function watchForUpdates(registration: ServiceWorkerRegistration) {
  // The very first version doesn't wait. Any other one waits until someone chooses it, or until
  // no page of the app is open, so a page never changes while someone reads it.
  const check = () => (hasUpdate.value = Boolean(registration.waiting && registration.active))
  check()
  registration.addEventListener('updatefound', () => {
    registration.installing?.addEventListener('statechange', check)
  })
  // The browser looks for a new version when a page loads, but an installed app can stay open
  // for days. So look again when someone comes back to it.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registration.update().catch(() => {})
  })
}

/** Starts the new version, and loads this page again with it. */
export function update() {
  const waiting = registration?.waiting
  // Another tab may have started the new version already. Then this page only has to load again.
  if (!waiting) return window.location.reload()
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
  waiting.postMessage('start')
}
