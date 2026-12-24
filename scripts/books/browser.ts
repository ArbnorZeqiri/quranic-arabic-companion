/**
 * Drives an installed Chrome, Edge or Chromium through its DevTools protocol, which is JSON over
 * a WebSocket. A library such as Puppeteer does the same, but this needs only a few commands.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PLACES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export interface Page {
  open: (url: string) => Promise<void>
  /** Runs JavaScript in the page and returns its result. */
  run: <T>(expression: string) => Promise<T>
  pdf: () => Promise<Buffer>
}

/** Opens a page in a browser without a window, and closes the browser when `work` is done. */
export async function withPage(work: (page: Page) => Promise<void>) {
  const browser = process.env.BROWSER_PATH ?? PLACES.find((path) => existsSync(path))
  if (!browser) throw new Error('No Chrome, Edge or Chromium found. Set BROWSER_PATH to its program file.')
  // An empty profile, so that nothing from the browser of the person who runs this gets in.
  const profile = mkdtempSync(join(tmpdir(), 'print-books-'))
  const child = spawn(
    browser,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'],
    { stdio: 'ignore' },
  )
  const ended = new Promise((resolve) => child.once('exit', resolve).once('error', resolve))
  const failed = new Promise<never>((_, reject) => child.once('error', reject))
  try {
    const send = await Promise.race([connect(join(profile, 'DevToolsActivePort')), failed])
    await work({
      open: async (url) => void (await send('Page.navigate', { url })),
      run: async <T>(expression: string) => {
        const answer = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
        if (answer.exceptionDetails) throw new Error(JSON.stringify(answer.exceptionDetails))
        return (answer.result as { value: T }).value
      },
      pdf: async () => {
        const { stream: handle } = await send('Page.printToPDF', {
          printBackground: true,
          preferCSSPageSize: true,
          // Chrome 159 never finishes a long book with tags. The accessible version is the site.
          generateTaggedPDF: false,
          transferMode: 'ReturnAsStream',
        })
        const pieces: Buffer[] = []
        for (let last = false; !last; ) {
          const { data, eof } = await send('IO.read', { handle })
          pieces.push(Buffer.from(data as string, 'base64'))
          last = eof as boolean
        }
        return Buffer.concat(pieces)
      },
    })
  } finally {
    child.kill()
    await ended
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
}

type Answer = Record<string, unknown>

async function connect(portFile: string) {
  // The browser writes the port that it chose into this file.
  for (let i = 0; !existsSync(portFile) || !readFileSync(portFile, 'utf8').includes('\n'); i++) {
    if (i === 100) throw new Error('The browser did not start.')
    await sleep(100)
  }
  const port = readFileSync(portFile, 'utf8').split('\n')[0]
  const targets = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]
  const socket = new WebSocket(targets.find(({ type }) => type === 'page')!.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = () => reject(new Error('No connection to the browser.'))
  })

  const waiting = new Map<number, { resolve: (answer: Answer) => void; reject: (error: Error) => void }>()
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data as string) as { id?: number; result: Answer; error?: { message: string } }
    const call = id === undefined ? undefined : waiting.get(id)
    if (error) call?.reject(new Error(error.message))
    else call?.resolve(result)
  }
  // Without this, a call would wait forever when the browser crashes.
  socket.onclose = () => waiting.forEach(({ reject }) => reject(new Error('The browser closed.')))
  let count = 0
  return (method: string, params: object) =>
    new Promise<Answer>((resolve, reject) => {
      waiting.set(++count, { resolve, reject })
      socket.send(JSON.stringify({ id: count, method, params }))
    })
}
