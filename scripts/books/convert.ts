// Turns the Markdown of one book into the types in apps/web/src/content/schema.ts.
// It knows only the syntax listed in docs/CONTENT.md and stops on anything else, so a
// mistake in a source file breaks the build instead of showing up on the page.
import type { Block, Book, BoxKind, Chapter, ExampleRow, Inline, Section } from '../../apps/web/src/content/schema.ts'
import { parseInline, plainText, splitOutsideBraces } from './inline.ts'
import type { QuranText } from './quran.ts'

export interface SourceFile {
  /** Used in error messages. */
  name: string
  text: string
}

/** content/books/bN/meta.json */
export interface BookMeta {
  num: number
  title: string
  short: string
  subtitle: string
  ar_title: string
  accent: string
  file: string
  blurb: string
}

const BOX_KINDS: readonly string[] = ['rule', 'note', 'tip', 'warn', 'quran', 'summary'] satisfies BoxKind[]
const TABLE_RULE = /^\|(?:\s*:?-+:?\s*\|)+$/

/** "Status: The First Property" becomes "status-the-first-property". */
export function slug(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '') // the dots and lines of ḥ, ā and so on
    .toLowerCase()
    .replace(/[ʾʿ'’‘]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function unnumberedId(title: string): string {
  if (/^(Before You Begin|Introduction)\b/.test(title)) return 'introduction'
  if (title.startsWith('Appendix')) return 'appendix'
  if (title.startsWith('Afterword')) return 'afterword'
  throw new Error(`no address is defined for the unnumbered chapter "${title}"`)
}

class ChapterParser {
  readonly chapter: Chapter
  private readonly quran: QuranText
  private readonly ids = new Set<string>()

  constructor(book: number, id: string, title: Inline[], quran: QuranText) {
    this.chapter = { book, id, title, opening: [], sections: [] }
    this.quran = quran
  }

  /** The list that the next block belongs to. */
  private get blocks(): Block[] {
    return this.chapter.sections.at(-1)?.blocks ?? this.chapter.opening
  }

  private inline = (text: string) => parseInline(text, this.quran)

  private uniqueId(title: Inline[]): string {
    const base = slug(plainText(title)) || 'section'
    let id = base
    for (let n = 2; this.ids.has(id); n++) id = `${base}-${n}`
    this.ids.add(id)
    return id
  }

  /** Reads one block that starts at `lines[start]` and returns the index of the line after it. */
  read(lines: string[], start: number, into: Block[] = this.blocks): number {
    const line = lines[start] ?? ''
    const inBox = into !== this.blocks
    /** Takes the consecutive lines that match, starting here. */
    const take = (matches: (line: string) => boolean) => {
      let end = start
      while (end < lines.length && matches(lines[end] ?? '')) end++
      return lines.slice(start, end)
    }

    if (line.startsWith(':::')) {
      const [, kind = '', title = ''] = /^:::(\w+) (.+)$/.exec(line) ?? []
      if (!BOX_KINDS.includes(kind)) throw new Error(`unknown box: ${line}`)
      if (inBox) throw new Error('a box inside a box')
      const blocks: Block[] = []
      let next = start + 1
      while (lines[next] !== ':::') {
        if (next >= lines.length) throw new Error('the box is never closed')
        next = lines[next] === '' ? next + 1 : this.read(lines, next, blocks)
      }
      into.push({ type: 'box', kind: kind as BoxKind, title: this.inline(title), blocks })
      return next + 1
    }

    const heading = /^(#{2,4}) (.+)$/.exec(line)
    if (heading) {
      if (inBox) throw new Error('a heading inside a box')
      const [, marks = '', text = ''] = heading
      const title = this.inline(text)
      const id = this.uniqueId(title)
      if (marks.length === 2) this.chapter.sections.push({ id, title, blocks: [] })
      else into.push({ type: 'heading', level: marks.length === 3 ? 3 : 4, id, content: title })
      return start + 1
    }

    if (line.startsWith('|')) {
      const rows = take((l) => l.startsWith('|'))
      if (!TABLE_RULE.test(rows[1] ?? '')) throw new Error('the second line of a table must be |---|')
      const [header = [], ...body] = rows
        .filter((_, i) => i !== 1)
        .map((row) => {
          if (!row.endsWith('|')) throw new Error(`the table row has no closing "|": ${row}`)
          return splitOutsideBraces(row.slice(1, -1), '|').map(this.inline)
        })
      const uneven = body.find((row) => row.length !== header.length)
      if (uneven) throw new Error(`a table row has ${uneven.length} cells, but the header has ${header.length}`)
      into.push({ type: 'table', header, rows: body })
      return start + rows.length
    }

    if (line.startsWith('EX: ')) {
      const rows = take((l) => l.startsWith('EX: ')).map((row): ExampleRow => {
        const cells = splitOutsideBraces(row.slice(4), '|').map(this.inline)
        const [arabic, english] = [cells.at(0), cells.at(-1)]
        if (!arabic || !english || cells.length < 2 || cells.length > 3) throw new Error(`an EX line needs 2 or 3 parts: ${row}`)
        const transliteration = cells.length === 3 ? cells[1] : undefined
        return { arabic, ...(transliteration && { transliteration }), english }
      })
      into.push({ type: 'examples', rows })
      return start + rows.length
    }

    if (line.startsWith('AR: ')) {
      const [arabic = '', english, ...rest] = splitOutsideBraces(line.slice(4), '||')
      if (rest.length) throw new Error(`an AR line has at most 2 parts: ${line}`)
      into.push({ type: 'arabic-line', arabic: this.inline(arabic), ...(english && { english: this.inline(english) }) })
      return start + 1
    }

    if (line.startsWith('AYAH: ')) {
      const [, surah, ayah] = /^AYAH: (\d+):(\d+)$/.exec(line) ?? []
      const [, meaning] = /^MEAN: (.+)$/.exec(lines[start + 1] ?? '') ?? []
      if (!surah || !ayah || !meaning) throw new Error(`an AYAH line needs a reference and a MEAN line after it: ${line}`)
      const ref = { surah: Number(surah), ayah: Number(ayah) }
      if (!this.quran.get(ref.surah)?.[ref.ayah - 1]) throw new Error(`${surah}:${ayah} is not in content/quran/`)
      into.push({ type: 'ayah', ref, meaning: this.inline(meaning) })
      return start + 2
    }

    const marker = [/^- /, /^\d+\. /].find((pattern) => pattern.test(line))
    if (marker) {
      const items = take((l) => marker.test(l))
      const first = parseInt(line) // NaN for a list with dashes
      if (first && items.some((item, i) => parseInt(item) !== first + i)) throw new Error('the list numbers do not count up by one')
      into.push({ type: 'list', ...(first && { start: first }), items: items.map((item) => this.inline(item.replace(marker, ''))) })
      return start + items.length
    }

    const lead = /^<p class="lead">(.+)<\/p>$/.exec(line)
    if (lead) {
      into.push({ type: 'paragraph', lead: true, content: this.inline(lead[1] ?? '') })
      return start + 1
    }

    // Anything else is a paragraph of one line. A line that looks like other syntax isn't.
    if (/^(\s|[-+>#:<|]|\*\s|\d+[.)]|[A-Z]{2,}:|MEAN)/.test(line)) throw new Error(`unknown syntax: ${line.slice(0, 60)}`)
    if (/^[^|:#\-<]/.test(lines[start + 1] ?? '') && !/^([A-Z]{2,}: |\d+\. )/.test(lines[start + 1] ?? '')) {
      throw new Error('a paragraph must be on one line')
    }
    into.push({ type: 'paragraph', content: this.inline(line) })
    return start + 1
  }
}

export function convertBook(meta: BookMeta, files: SourceFile[], quran: QuranText): { book: Book; chapters: Chapter[] } {
  const chapters: Chapter[] = []
  let number = 0

  for (const file of files) {
    const lines = file.text.split(/\r?\n/)
    let parser: ChapterParser | undefined
    let i = 0
    while (i < lines.length) {
      const line = lines[i] ?? ''
      try {
        const [, star, text] = /^# (\*?)(.+)$/.exec(line) ?? []
        if (text) {
          const title = parseInline(text, quran)
          const id = star ? unnumberedId(plainText(title)) : String(++number)
          if (chapters.some((chapter) => chapter.id === id)) throw new Error(`the book has two chapters "${id}"`)
          parser = new ChapterParser(meta.num, id, title, quran)
          chapters.push(parser.chapter)
          i++
        } else if (line === '') i++
        else if (parser) i = parser.read(lines, i)
        else throw new Error('text before the first chapter title')
      } catch (error) {
        throw new Error(`${file.name}:${i + 1}: ${error instanceof Error ? error.message : error}`)
      }
    }
  }

  const summary = ({ id, title }: Pick<Section, 'id' | 'title'>) => ({ id, title })
  const topics = meta.blurb.split(' · ').map((topic) => parseInline(topic.replace(/<\/?span[^>]*>/g, ''), quran))
  return {
    book: {
      number: meta.num,
      title: meta.title,
      shortTitle: meta.short,
      subtitle: meta.subtitle,
      arabicTitle: meta.ar_title,
      accent: meta.accent,
      pdf: meta.file,
      topics,
      chapters: chapters.map((chapter) => ({ ...summary(chapter), sections: chapter.sections.map(summary) })),
    },
    chapters,
  }
}
