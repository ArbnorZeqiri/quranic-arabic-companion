// All text of the app's own is in src/messages/, so that a page works in every language.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parse } from 'vue/compiler-sfc'
import { kahf1 } from '../src/data/kahf-1.ts'
import { kahf1Sq } from '../src/data/kahf-1-sq.ts'
import { en } from '../src/messages/en.ts'
import { sq } from '../src/messages/sq.ts'

const src = fileURLToPath(new URL('../src/', import.meta.url))
const components = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.vue'))

/** The parts of Vue's syntax tree that the test reads. */
interface Node {
  /** 1 is an element, 2 is plain text. */
  type: number
  content?: unknown
  children?: Node[]
  /** 6 is an attribute with a fixed text, and 7 one with code, such as `:title`. */
  props?: { type: number; name: string; value?: { content: string } }[]
}

const READ_ALOUD = ['aria-label', 'alt', 'title', 'placeholder']
const hasWords = (text: string) => /\p{L}{2}/u.test(text)

function fixedTexts(node: Node): string[] {
  const own = node.type === 2 && typeof node.content === 'string' ? [node.content] : []
  const attributes = (node.props ?? []).flatMap(({ type, name, value }) => (type === 6 && READ_ALOUD.includes(name) ? [value?.content ?? ''] : []))
  return [...own, ...attributes, ...(node.children ?? []).flatMap(fixedTexts)].map((text) => text.trim()).filter(hasWords)
}

test('no template has text of its own', () => {
  assert.ok(components.length > 30)
  for (const name of components) {
    const template = parse(readFileSync(src + name, 'utf8')).descriptor.template?.ast
    // "Aa" is the picture on the button for the text size.
    const texts = fixedTexts(template as unknown as Node).filter((text) => text !== 'Aa')
    assert.deepEqual(texts, [], `${name} has text that belongs in src/messages/`)
  }
})

test('no space stands alone between a tag and a text in braces', () => {
  // Vue removes such a space, and two words run together. It has to be part of the text in braces.
  for (const name of components) {
    const template = parse(readFileSync(src + name, 'utf8')).descriptor.template?.content ?? ''
    const found = template.match(/<(?:span|template|em|strong|a)\b[^>]*> +\{\{|\}\} +<\/(?:span|template|em|strong|a)>/g) ?? []
    assert.deepEqual(found, [], name)
  }
})

/** The tags that `MessageText` fills in, such as `<report>`. */
const tagsIn = (text: string) => [...text.matchAll(/<\/?[a-z]+>/g)].map(([tag]) => tag).sort()

test('every Albanian text has the same tags as the English one', () => {
  const compare = (english: unknown, albanian: unknown, place: string) => {
    if (typeof english === 'object' && english !== null) {
      assert.deepEqual(Object.keys(albanian as object), Object.keys(english), place)
      for (const [key, value] of Object.entries(english)) compare(value, (albanian as Record<string, unknown>)[key], `${place}.${key}`)
    } else {
      // A function is compared by its code, which holds its texts.
      assert.deepEqual(tagsIn(String(albanian)), tagsIn(String(english)), place)
    }
  }
  compare(en, sq, 'messages')
})

test('the Albanian analysis of 18:1 uses the same Arabic as the English one', () => {
  const arabicIn = (text: string) => (text.match(/[\u0600-\u06FF]+/g) ?? []).sort()
  assert.deepEqual(kahf1Sq.map(({ token }) => token), kahf1.map(({ token }) => token))
  kahf1.forEach(({ parts }, word) =>
    parts.forEach((part, i) => {
      const albanian = kahf1Sq[word]!.parts[i]!
      assert.equal(albanian.label, part.label)
      assert.deepEqual(arabicIn(albanian.role), arabicIn(part.role), `the role of ${part.label}`)
    }),
  )
})

test('dates and lists are Albanian too, although Chrome has none', () => {
  const christmas = new Date('2026-12-25') // a Friday
  assert.deepEqual([en.date(christmas), sq.date(christmas)], ['25 December 2026', '25 dhjetor 2026'])
  // Noon, so that it is the same day in every time zone where the test may run.
  const noon = new Date('2026-12-25T12:00')
  assert.deepEqual([sq.weekday(noon), sq.weekdayLetter(noon)], ['e premte', 'P'])
  assert.deepEqual([['2'], ['2', '3'], ['2', '3', '4']].map(sq.list), ['2', '2 dhe 3', '2, 3 dhe 4'])
  const code = components.map((name) => readFileSync(src + name, 'utf8')).join('\n')
  assert.doesNotMatch(code, /toLocale|Intl\./, 'the browser may not know the language: use a message')
})

test('only files that are ready before the app starts wait outside a function', () => {
  // In a file that a page loads later, older versions of Safari get this wrong: see language.ts.
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((name) => /\.(ts|vue)$/.test(name) && !name.includes('generated'))
  const waiting = files.filter((name) => /^(?:export )?(?:const|let)\b.*\bawait\b|^await\b|^if .*\bawait\b/m.test(readFileSync(src + name, 'utf8')))
  assert.deepEqual(waiting.map((name) => name.replaceAll('\\', '/')).sort(), ['lib/books.ts', 'lib/language.ts', 'main.ts'])
  const main = readFileSync(`${src}main.ts`, 'utf8')
  assert.match(main, /from '\.\/lib\/language'/)
  assert.ok(main.indexOf("await import('./lib/books')") > 0 && main.indexOf("await import('./lib/books')") < main.indexOf('createApp(App)'))
})
