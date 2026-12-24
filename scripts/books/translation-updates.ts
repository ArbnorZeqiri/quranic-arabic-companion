// Finds out whether QuranEnc has another version of a stored translation than the one we have.
import type { TranslationFile } from './translation.ts'

/** Every translation that QuranEnc offers, with its version. It needs no key. */
const LIST = 'https://quranenc.com/api/v1/translations/list'
const TIMEOUT = 30_000

type Stored = Pick<TranslationFile, 'id' | 'publisher' | 'version' | 'url'>

export interface Result {
  isCurrent: boolean
  message: string
}

/** The tests pass their own `request`, so they need no network. */
export async function checkVersions(stored: Stored[], request: typeof fetch = fetch): Promise<Result[]> {
  let versions: Map<string, string>
  try {
    versions = await loadVersions(request)
  } catch (error) {
    return [{ isCurrent: false, message: `The check couldn't be made: ${reasonOf(error)}` }]
  }
  return stored.map(({ id, publisher, version, url }) => {
    const latest = versions.get(id)
    if (!latest) {
      return { isCurrent: false, message: `The check couldn't be made: QuranEnc doesn't list "${id}". See ${url}` }
    }
    if (latest === version) return { isCurrent: true, message: `${id} (${publisher}) is up to date: version ${version}` }
    return {
      isCurrent: false,
      message:
        `${id} (${publisher}): QuranEnc has version ${latest}, and we have version ${version}. ` +
        `See ${url} and content/translations/README.md`,
    }
  })
}

async function loadVersions(request: typeof fetch): Promise<Map<string, string>> {
  const response = await request(LIST, { signal: AbortSignal.timeout(TIMEOUT) })
  if (!response.ok) throw new Error(`QuranEnc answered with status ${response.status}`)
  // `unknown` and not a type of our own: nothing guarantees what another server sends.
  const answer: unknown = await response.json()
  const list = isObject(answer) && Array.isArray(answer.translations) ? (answer.translations as unknown[]) : []
  const versions = new Map<string, string>()
  for (const item of list) {
    if (isObject(item) && typeof item.key === 'string' && typeof item.version === 'string') versions.set(item.key, item.version)
  }
  if (!versions.size) throw new Error('QuranEnc sent an answer without any translations')
  return versions
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function reasonOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  if (error.name === 'TimeoutError') return `QuranEnc didn't answer within ${TIMEOUT / 1000} seconds`
  // `fetch` only says "fetch failed", and its cause says why.
  return error.cause instanceof Error ? `${error.message} (${error.cause.message})` : error.message
}
