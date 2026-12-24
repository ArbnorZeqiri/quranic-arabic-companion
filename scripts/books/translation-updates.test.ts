// Run: npm test. Checks the comparison with QuranEnc's versions, without a network.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkVersions } from './translation-updates.ts'

const stored = {
  id: 'english_saheeh',
  publisher: 'Noor International Center',
  version: '1.1.2',
  url: 'https://quranenc.com/en/browse/english_saheeh',
}
/** What QuranEnc sends, with only the fields that matter here. */
const listed = (version: string, key = stored.id) => ({ translations: [{ key: 'other', version: '9.9.9' }, { key, version }] })
const answer = (body: unknown, status = 200) => async () => Response.json(body, { status })

test('the same version is up to date', async () => {
  assert.deepEqual(await checkVersions([stored], answer(listed('1.1.2'))), [
    { isCurrent: true, message: 'english_saheeh (Noor International Center) is up to date: version 1.1.2' },
  ])
})

test('another version is reported with both numbers and the page of the translation', async () => {
  const [result, ...others] = await checkVersions([stored], answer(listed('1.1.10')))
  assert.equal(others.length, 0)
  assert.equal(result!.isCurrent, false)
  for (const part of ['version 1.1.10', 'version 1.1.2', stored.url]) assert.ok(result!.message.includes(part), part)
  assert.doesNotMatch(result!.message, /couldn't be made/)
})

test('a check that could not be made says so, and why', async () => {
  const failing = (error: Error) => async () => Promise.reject(error)
  const cases: [string, typeof fetch, RegExp][] = [
    ['no connection', failing(new TypeError('fetch failed', { cause: new Error('getaddrinfo ENOTFOUND') })), /fetch failed \(getaddrinfo ENOTFOUND\)/],
    ['no answer in time', failing(new DOMException('aborted', 'TimeoutError')), /didn't answer within 30 seconds/],
    ['an error at QuranEnc', answer({}, 503), /status 503/],
    ['a page instead of data', async () => new Response('<!DOCTYPE html>'), /JSON/],
    ['an empty list', answer({ translations: [] }), /without any translations/],
    ['another format', answer([{ id: 1 }]), /without any translations/],
    ['no answer at all', answer(null), /without any translations/],
    ['a translation that is not listed', answer(listed('1.1.2', 'english_other')), /doesn't list "english_saheeh"/],
  ]
  for (const [what, request, reason] of cases) {
    const results = await checkVersions([stored], request)
    assert.equal(results.length, 1, what)
    assert.equal(results[0]!.isCurrent, false, what)
    assert.match(results[0]!.message, /^The check couldn't be made: /, what)
    assert.match(results[0]!.message, reason, what)
  }
})
