// The player of the recitation, with a simple stand-in for the browser's audio element.
import assert from 'node:assert/strict'
import { after, afterEach, beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const web = fileURLToPath(new URL('../', import.meta.url))
const vite = await createServer({
  root: web,
  configFile: `${web}vite.config.ts`,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())

// Loaded through Vite and not imported, because the tests are checked without the browser's types.
const { createPlayer, recitationUrl } = (await vite.ssrLoadModule('/src/lib/recitation.ts')) as {
  createPlayer(url: string): { state: { value: string }; toggle(): void; stop(): void }
  recitationUrl(place: { surah: number; ayah: number }): string
}

/** Does what a browser does: it sends the events, and a pause before the first sound ends `play()`. */
class FakeAudio extends EventTarget {
  static all: FakeAudio[] = []
  currentTime = 0
  src: string
  end?: (error: Error) => void
  constructor(src: string) {
    super()
    this.src = src
    FakeAudio.all.push(this)
  }
  send(event: string) {
    this.dispatchEvent(new Event(event))
  }
  play() {
    return new Promise<void>((_, reject) => (this.end = reject))
  }
  pause() {
    this.send('pause')
    if (!this.currentTime) this.end?.(new DOMException('interrupted', 'AbortError'))
  }
  removeAttribute() {
    this.src = ''
  }
  load() {}
}

const url = recitationUrl({ surah: 18, ayah: 1 })
let player: ReturnType<typeof createPlayer>
const settled = () => new Promise((resolve) => setImmediate(resolve))
beforeEach(() => {
  Object.assign(globalThis, { Audio: FakeAudio })
  FakeAudio.all = []
  player = createPlayer(url)
})
afterEach(() => Reflect.deleteProperty(globalThis, 'Audio'))

test('the address has three digits for the sūrah and three for the āyah', () => {
  assert.equal(url, 'https://verses.quran.foundation/Alafasy/mp3/018001.mp3')
  assert.match(recitationUrl({ surah: 2, ayah: 255 }), /\/002255\.mp3$/)
  assert.match(recitationUrl({ surah: 18, ayah: 110 }), /\/018110\.mp3$/)
})

test('nothing is requested before someone wants to listen', () => {
  assert.equal(FakeAudio.all.length, 0)
  player.toggle()
  assert.deepEqual(FakeAudio.all.map((audio) => audio.src), [url])
  assert.equal(player.state.value, 'loading')
})

test('it plays, pauses, goes on and starts again after the end', () => {
  player.toggle()
  const audio = FakeAudio.all[0]!
  audio.send('playing')
  assert.equal(player.state.value, 'playing')
  audio.currentTime = 3
  player.toggle()
  assert.equal(player.state.value, 'paused')
  player.toggle()
  audio.send('playing')
  audio.send('waiting')
  assert.equal(player.state.value, 'loading')
  audio.send('playing')
  audio.send('pause') // browsers send this before `ended`
  audio.send('ended')
  assert.equal(player.state.value, 'ready')
  player.toggle()
  assert.equal(FakeAudio.all.length, 1)
})

test('a pause before the first sound is not a problem', async () => {
  player.toggle()
  player.toggle()
  await settled()
  assert.equal(player.state.value, 'ready')
})

test('after a problem, the next try loads the recording again', async () => {
  player.toggle()
  FakeAudio.all[0]!.end!(new DOMException('no connection', 'NotSupportedError'))
  await settled()
  assert.equal(player.state.value, 'failed')
  player.toggle()
  assert.equal(FakeAudio.all.length, 2)
  FakeAudio.all[1]!.send('playing')
  FakeAudio.all[1]!.send('error') // the connection breaks in the middle
  assert.equal(player.state.value, 'failed')
})

test('leaving the page ends the sound and the download', async () => {
  player.toggle()
  player.stop()
  await settled()
  assert.equal(FakeAudio.all[0]!.src, '')
  assert.equal(player.state.value, 'ready')
})
