// All text of the app's own is in src/messages/, so that a page works in every language.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parse } from 'vue/compiler-sfc'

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
