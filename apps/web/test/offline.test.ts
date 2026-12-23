// Runs the service worker in Node, with small stand-ins for the parts of the browser it uses.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import vm from 'node:vm'
import { filesToSave, serviceWorker } from '../offline/plugin.ts'

const SCOPE = 'https://example.org/app/'
type Caches = Map<string, Map<string, string>>

/** What the server answers for each address. `undefined` means that there is no connection. */
type Server = (address: string) => string | undefined | Promise<string>

/** Answers that stand for an error. */
const STATUS: Record<string, number> = { missing: 404, broken: 503 }

function start(files: Record<string, string>, server: Server, stored: Caches = new Map()) {
  const requests: string[] = []
  const listeners: Record<string, (event: object) => void> = {}
  const cache = (name: string) => {
    if (!stored.has(name)) stored.set(name, new Map())
    const entries = stored.get(name)!
    return { put: async (key: string, response: Response) => void entries.set(key, await response.text()) }
  }
  const context = vm.createContext({
    URL,
    // Runs the three seconds of patience at once, but after everything that is ready.
    setTimeout: (run: (value: unknown) => void, _: number, value: unknown) => setTimeout(run, 20, value),
    self: {
      registration: { scope: SCOPE },
      clients: { claim: async () => {} },
      addEventListener: (type: string, listener: (event: object) => void) => (listeners[type] = listener),
    },
    caches: {
      open: async (name: string) => cache(name),
      keys: async () => [...stored.keys()],
      delete: async (name: string) => stored.delete(name),
      match: async (key: string) => {
        const text = [...stored.values()].map((entries) => entries.get(key)).find((entry) => entry !== undefined)
        return text === undefined ? undefined : new Response(text)
      },
    },
    fetch: async (request: string | { url: string }) => {
      const address = typeof request === 'string' ? request : request.url
      requests.push(address)
      const text = await server(address)
      if (text === undefined) throw new TypeError('no connection')
      return new Response(text, { status: STATUS[text] ?? 200 })
    },
  })
  vm.runInContext(serviceWorker(files), context)

  const run = async (type: string) => {
    let work: Promise<unknown> | undefined
    listeners[type]!({ waitUntil: (promise: Promise<unknown>) => (work = promise) })
    await work
  }
  /** The text of the answer, or `undefined` when the request is left to the browser. */
  const get = async (path: string, mode = 'cors', method = 'GET') => {
    let answer: Promise<Response> | undefined
    const url = new URL(path, SCOPE).href
    listeners.fetch!({ request: { url, mode, method }, respondWith: (promise: Promise<Response>) => (answer = promise) })
    return answer && (await answer).text()
  }
  return { stored, requests, run, get }
}

const files = { 'index.html': 'sha256-1', 'assets/a.js': 'sha256-2' }
const online: Server = (address) => `server: ${address.replace(SCOPE, '')}`

test('after one visit, every page and file opens without a connection', async () => {
  let server = online
  const app = start(files, (address) => server(address))
  await app.run('install')
  await app.run('activate')
  server = () => undefined
  assert.equal(await app.get('assets/a.js'), 'server: assets/a.js')
  assert.equal(await app.get('kahf/12', 'navigate'), 'server: index.html')
  assert.equal(await app.get('books/1/3?x=1#part', 'navigate'), 'server: index.html')
})

test('with a connection the newest page opens, and a slow one does not keep a reader waiting', async () => {
  let server = online
  const app = start(files, (address) => server(address))
  await app.run('install')
  assert.equal(await app.get('kahf/12', 'navigate'), 'server: kahf/12')
  server = () => new Promise(() => {})
  assert.equal(await app.get('kahf/12', 'navigate'), 'server: index.html')
})

test('when the server has a problem the saved page opens, but a missing page stays missing', async () => {
  let server = online
  const app = start(files, (address) => server(address))
  await app.run('install')
  server = () => 'broken'
  assert.equal(await app.get('kahf/12', 'navigate'), 'server: index.html')
  server = () => 'missing'
  assert.equal(await app.get('kahf/999', 'navigate'), 'missing')
})

test('PDFs, other sites, other methods and unknown files are not answered from the device', async () => {
  const app = start(files, online)
  await app.run('install')
  assert.equal(await app.get('books/Book-1.pdf', 'navigate'), undefined)
  assert.equal(await app.get('books/Book-1.pdf'), undefined)
  assert.equal(await app.get('https://example.org/other/', 'navigate'), undefined)
  assert.equal(await app.get('assets/a.js', 'cors', 'POST'), undefined)
  assert.equal(await app.get('assets/new.js'), undefined)
})

test('a file that is missing stops the installation, and the next try keeps what is there', async () => {
  const stored: Caches = new Map()
  const broken = start(files, (address) => (address.endsWith('a.js') ? 'missing' : online(address)), stored)
  await assert.rejects(broken.run('install'), /assets\/a\.js: 404/)
  await new Promise((resolve) => setTimeout(resolve, 5))
  const again = start(files, online, stored)
  await again.run('install')
  assert.deepEqual(again.requests, [`${SCOPE}assets/a.js`])
})

test('a new version downloads only what changed, and removes only its own old files', async () => {
  const stored: Caches = new Map([['another app', new Map([['x', 'y']])]])
  await start(files, online, stored).run('install')
  const next = start({ ...files, 'index.html': 'sha256-3' }, online, stored)
  await next.run('install')
  assert.deepEqual(next.requests, [`${SCOPE}index.html`])
  assert.equal(stored.size, 3)
  await next.run('activate')
  assert.equal(stored.size, 2)
  assert.ok(stored.has('another app'))
})

test('the list has every file of the build except the PDFs and the other HTML files', () => {
  const folder = mkdtempSync(join(tmpdir(), 'offline-'))
  try {
    const paths = ['index.html', '404.html', 'sw.js', 'assets/a-1.js', 'fonts/a.woff2', 'books/A.pdf', 'books/1/index.html']
    for (const path of paths) {
      mkdirSync(dirname(join(folder, path)), { recursive: true })
      writeFileSync(join(folder, path), path)
    }
    const list = filesToSave(folder)
    assert.deepEqual(Object.keys(list), ['assets/a-1.js', 'fonts/a.woff2', 'index.html'])
    assert.match(list['index.html']!, /^sha256-[A-Za-z0-9+/]{43}=$/)
  } finally {
    rmSync(folder, { recursive: true })
  }
})
