// Saves the whole app on the device, so that every page opens without a connection. The browser
// runs this file beside the pages, and every request of the pages goes through it.
// It is plain JavaScript because nothing compiles it: `plugin.ts` only fills in the two values.

/** Every file of the app with the checksum of its content. @type {Record<string, string>} */
const FILES = __FILES__
const PREFIX = 'quranic-arabic-companion-'
const CACHE = PREFIX + __VERSION__
/** After this time, a page that is saved opens from the device instead of the network. */
const PATIENCE = 3000

const addressOf = (path) => new URL(path, self.registration.scope).href
/** The checksum is part of the name, so a file that hasn't changed is not downloaded again. */
const nameOf = (path) => addressOf(`${path}?${FILES[path]}`)

self.addEventListener('install', (event) => event.waitUntil(saveFiles()))

async function saveFiles() {
  const cache = await caches.open(CACHE)
  await Promise.all(
    Object.entries(FILES).map(async ([path, integrity]) => {
      const name = nameOf(path)
      const known = await caches.match(name)
      if (known) return cache.put(name, known)
      // With `integrity`, the browser refuses a file whose content doesn't fit the checksum, for
      // example an old copy. Then nothing changes for now, and the next visit tries again.
      const response = await fetch(addressOf(path), { integrity, cache: 'no-cache' })
      if (!response.ok) throw new Error(`${path}: ${response.status}`)
      await cache.put(name, response)
    }),
  )
}

// A new version waits until no page of the old one is open, or until someone chooses to update
// (see src/lib/offline.ts). Only then can the files of the old one go.
self.addEventListener('message', (event) => {
  if (event.data === 'start') self.skipWaiting()
})
self.addEventListener('activate', (event) => event.waitUntil(removeOldFiles()))

async function removeOldFiles() {
  // Other sites on the same domain share this storage, so look at the prefix.
  const old = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE)
  await Promise.all(old.map((name) => caches.delete(name)))
  await self.clients.claim() // the page of the first visit works offline too, without a reload
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const address = request.url.replace(/[?#].*/, '')
  const scope = self.registration.scope
  // The browser itself handles everything else, such as the PDFs, which are not saved.
  if (request.method !== 'GET' || !address.startsWith(scope)) return
  if (request.mode === 'navigate') {
    if (!address.endsWith('.pdf')) event.respondWith(openPage(request))
    return
  }
  const path = decodeURI(address.slice(scope.length))
  if (Object.hasOwn(FILES, path)) event.respondWith(openFile(path, request))
})

async function openFile(path, request) {
  return (await caches.match(nameOf(path))) ?? fetch(request)
}

/** The newest version when there is a connection, and otherwise the saved one. */
async function openPage(request) {
  const network = fetch(request)
  // Every address has the same HTML apart from its title, which the app sets as well.
  const saved = await caches.match(nameOf('index.html'))
  if (!saved) return network
  const patience = new Promise((resolve) => setTimeout(resolve, PATIENCE, saved))
  // From 500 on, the server itself has a problem. A page that doesn't exist is a 404.
  const answer = network.then(
    (response) => (response.status >= 500 ? saved : response),
    () => saved,
  )
  return Promise.race([answer, patience])
}
