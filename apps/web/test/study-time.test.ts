// Which time counts for the daily goal. The clock and the page are replaced with simple stand-ins.
import assert from 'node:assert/strict'
import { after, afterEach, beforeEach, mock, test } from 'node:test'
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
const { resetStudy, study } = (await vite.ssrLoadModule('/src/lib/daily-goal.ts')) as {
  resetStudy(): void
  study: { seconds: number }
}
const { followStudyTime } = (await vite.ssrLoadModule('/src/lib/study-time.ts')) as {
  followStudyTime(router: { currentRoute: { value: { name: string } } }): void
}

const SECOND = 1000
const MINUTE = 60 * SECOND

/** In small steps, because `tick` sets the clock to the end before it runs the timers. */
function pass(time: number) {
  for (let done = 0; done < time; done += SECOND) mock.timers.tick(SECOND)
}

const page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
const route = { name: 'chapter' }

beforeEach(() => {
  Object.assign(globalThis, { document: page })
  page.visibilityState = 'visible'
  route.name = 'chapter'
  mock.timers.enable({ apis: ['setInterval', 'Date'], now: new Date(2027, 2, 10, 12).getTime() })
  resetStudy()
  followStudyTime({ currentRoute: { value: route } })
})

afterEach(() => {
  mock.timers.reset()
  Reflect.deleteProperty(globalThis, 'document')
})

test('time counts on a page to study, and not on another page', () => {
  pass(MINUTE)
  assert.equal(study.seconds, 60)
  route.name = 'home'
  pass(MINUTE)
  assert.equal(study.seconds, 60)
  route.name = 'deck'
  pass(30 * SECOND)
  assert.equal(study.seconds, 90)
})

test('two windows side by side count once', () => {
  pass(4 * SECOND)
  followStudyTime({ currentRoute: { value: { name: 'drill' } } })
  pass(5 * MINUTE - 4 * SECOND)
  page.dispatchEvent(new Event('scroll'))
  assert.ok(study.seconds >= 170 && study.seconds <= 190, `${study.seconds} seconds`)
})

test('time stops while the page is out of view', () => {
  page.visibilityState = 'hidden'
  pass(MINUTE)
  assert.equal(study.seconds, 0)
})

test('time stops three minutes after the last sign of life, and goes on with the next one', () => {
  pass(10 * MINUTE)
  const alone = study.seconds
  assert.ok(alone > 160 && alone <= 180, `${alone} seconds`)
  page.dispatchEvent(new Event('scroll'))
  pass(MINUTE)
  assert.equal(study.seconds, alone + 60)
})
