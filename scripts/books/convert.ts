// Turns the Markdown of one book into the types in apps/web/src/content/schema.ts.
// It knows only the syntax listed in docs/CONTENT.md and stops on anything else, so a
// mistake in a source file breaks the build instead of showing up on the page.
import type { Block, Book, BoxKind, Chapter, ExampleRow, Inline, Section } from '../../apps/web/src/content/schema.ts'
import { parseInline, plainText, splitOutsideBraces, type ChapterNumbers } from './inline.ts'
import { english, type BookLanguage } from './languages.ts'
import { findQuote, type QuranText } from './quran.ts'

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

function unnumberedId(title: string, { unnumbered }: BookLanguage): string {
  const known = unnumbered.find((chapter) => chapter.title.test(title))
  if (!known) throw new Error(`no address is defined for the unnumbered chapter "${title}"`)
  return known.id
}

const hasArabic = (nodes: Inline[]): boolean =>
  nodes.some((node) => {
    if (typeof node === 'string') return false
    return 'content' in node ? hasArabic(node.content) : true
  })

/** How many numbered chapters a book has. A "*" marks the ones without a number. */
export function countChapters(files: SourceFile[]): number {
  return files.flatMap((file) => file.text.match(/^# [^*]/gm) ?? []).length
}

class ChapterParser {
  readonly chapter: Chapter
  private readonly quran: QuranText
  private readonly numbers: ChapterNumbers
  private readonly ids = new Set<string>()
  /** Index of the line being read, for error messages. */
  current = 0

  constructor(id: string, title: Inline[], quran: QuranText, numbers: ChapterNumbers) {
    this.chapter = { book: numbers.book, id, title, opening: [], sections: [] }
    this.quran = quran
    this.numbers = numbers
  }

  /** The list that the next block belongs to. */
  private get blocks(): Block[] {
    return this.chapter.sections.at(-1)?.blocks ?? this.chapter.opening
  }

  private inline = (text: string) => parseInline(text, this.quran, this.numbers)

  private uniqueId(title: Inline[]): string {
    const base = slug(plainText(title)) || 'section'
    let id = base
    for (let n = 2; this.ids.has(id); n++) id = `${base}-${n}`
    this.ids.add(id)
    return id
  }

  /**
   * Reads one block that starts at `lines[start]` and returns the index of the line after it.
   * Every block but a heading must be followed by an empty line, the end of its box or the
   * end of the file. Otherwise a line that was wrapped by accident would become its own block.
   */
  read(lines: string[], start: number, into?: Block[]): number {
    this.current = start
    const next = this.readBlock(lines, start, into ?? this.blocks, into !== undefined)
    const isHeading = lines[start]?.startsWith('#')
    const after = lines[next] ?? ''
    if (!isHeading && after !== '' && !(into && after === ':::')) {
      this.current = next
      throw new Error(`an empty line is missing before: ${after.slice(0, 60)}`)
    }
    return next
  }

  private readBlock(lines: string[], start: number, into: Block[], inBox: boolean): number {
    const line = lines[start] ?? ''
    /** Reads the consecutive lines that match, starting here. */
    const readLines = <T>(matches: (line: string) => boolean, read: (line: string) => T): T[] => {
      const results: T[] = []
      for (let i = start; i < lines.length && matches(lines[i] ?? ''); i++) {
        this.current = i
        results.push(read(lines[i] ?? ''))
      }
      return results
    }

    if (line.startsWith(':::')) {
      const [, kind = '', title = ''] = /^:::(\w+) (.+)$/.exec(line) ?? []
      if (!BOX_KINDS.includes(kind)) throw new Error(`unknown box: ${line}`)
      if (inBox) throw new Error('a box inside a box')
      const box: Block = { type: 'box', kind: kind as BoxKind, title: this.inline(title), blocks: [] }
      let next = start + 1
      while (lines[next] !== ':::') {
        if (next >= lines.length) throw new Error('the box is never closed')
        next = lines[next] === '' ? next + 1 : this.read(lines, next, box.blocks)
      }
      if (!box.blocks.length) throw new Error('the box is empty')
      into.push(box)
      return next + 1
    }

    const heading = /^(#{2,4}) (.+)$/.exec(line)
    if (heading) {
      if (inBox) throw new Error('a heading inside a box')
      const [, marks = '', text = ''] = heading
      const title = parseInline(text, this.quran)
      const id = this.uniqueId(title)
      if (marks.length === 2) this.chapter.sections.push({ id, title, blocks: [] })
      else into.push({ type: 'heading', level: marks.length === 3 ? 3 : 4, id, content: title })
      return start + 1
    }

    if (line.startsWith('|')) {
      if (!TABLE_RULE.test(lines[start + 1] ?? '')) throw new Error('the second line of a table must be |---|')
      let width = 0
      const rows = readLines((l) => l.startsWith('|'), (row) => {
        if (!row.endsWith('|')) throw new Error(`the table row has no closing "|": ${row}`)
        const cells = splitOutsideBraces(row.slice(1, -1), '|')
        width ||= cells.length
        if (cells.length !== width) throw new Error(`the table row has ${cells.length} cells, but the header has ${width}`)
        return cells.map(this.inline)
      })
      const [header = [], , ...body] = rows // the second row is |---|
      if (!body.length) throw new Error('the table has no rows')
      into.push({ type: 'table', header, rows: body })
      return start + rows.length
    }

    if (line.startsWith('EX: ')) {
      const rows = readLines((l) => l.startsWith('EX: '), (row): ExampleRow => {
        const cells = splitOutsideBraces(row.slice(4), '|')
        if (cells.length < 2 || cells.length > 3 || cells.includes('')) throw new Error(`an EX line needs 2 or 3 parts: ${row}`)
        const [arabic = [], ...rest] = cells.map(this.inline)
        if (!hasArabic(arabic)) throw new Error(`an EX line starts with the Arabic: ${row}`)
        const english = rest.at(-1) ?? []
        return rest.length === 2 ? { arabic, transliteration: rest[0], english } : { arabic, english }
      })
      into.push({ type: 'examples', rows })
      return start + rows.length
    }

    if (line.startsWith('AR: ')) {
      const [arabic = '', english, ...rest] = splitOutsideBraces(line.slice(4), '||')
      if (rest.length || english === '') throw new Error(`an AR line has at most 2 parts: ${line}`)
      const content = this.inline(arabic)
      if (!hasArabic(content)) throw new Error(`an AR line starts with the Arabic: ${line}`)
      into.push({ type: 'arabic-line', arabic: content, ...(english && { english: this.inline(english) }) })
      return start + 1
    }

    if (line.startsWith('AYAH: ')) {
      const [, surah, ayah] = /^AYAH: (\d+):(\d+)$/.exec(line) ?? []
      const [, meaning] = /^MEAN: (\S.*)$/.exec(lines[start + 1] ?? '') ?? []
      if (!surah || !ayah || !meaning) throw new Error(`an AYAH line needs a reference and a MEAN line after it: ${line}`)
      const ref = findQuote(this.quran, Number(surah), Number(ayah))
      this.current = start + 1
      into.push({ type: 'ayah', ref, meaning: this.inline(meaning) })
      return start + 2
    }

    const marker = [/^- /, /^\d+\. /].find((pattern) => pattern.test(line))
    if (marker) {
      const first = parseInt(line) // NaN for a list with dashes
      const items = readLines((l) => marker.test(l), (item) => {
        if (first && parseInt(item) !== first + this.current - start) throw new Error('the list numbers do not count up by one')
        return this.inline(item.replace(marker, ''))
      })
      into.push({ type: 'list', ...(first && { start: first }), items })
      return start + items.length
    }

    const lead = /^<p class="lead">(.+)<\/p>$/.exec(line)
    if (lead) {
      into.push({ type: 'paragraph', lead: true, content: this.inline(lead[1] ?? '') })
      return start + 1
    }

    // Anything else is a paragraph of one line. A line that looks like other syntax isn't.
    if (/^(\s|[-+>#:<|]|\*\s|\d+[.)]|[A-Z]{2,}:|(EX|AR|AYAH|MEAN)\b)/.test(line)) {
      throw new Error(`unknown syntax: ${line.slice(0, 60)}`)
    }
    into.push({ type: 'paragraph', content: this.inline(line) })
    return start + 1
  }
}

export interface ConvertedBook {
  book: Book
  chapters: Chapter[]
}

/** `chapterCounts` holds the result of `countChapters` for every book, by book number. */
export function convertBook(
  meta: BookMeta,
  files: SourceFile[],
  quran: QuranText,
  chapterCounts: Map<number, number>,
  language = english,
): ConvertedBook {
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
          const id = star ? unnumberedId(plainText(title), language) : String(++number)
          if (chapters.some((chapter) => chapter.id === id)) throw new Error(`the book has two chapters "${id}"`)
          parser = new ChapterParser(id, title, quran, { book: meta.num, counts: chapterCounts, language })
          chapters.push(parser.chapter)
          i++
        } else if (line === '') i++
        else if (parser) i = parser.read(lines, i)
        else throw new Error('text before the first chapter title')
      } catch (error) {
        const at = line.startsWith('# ') || !parser ? i : parser.current
        throw new Error(`${file.name}:${at + 1}: ${error instanceof Error ? error.message : error}`)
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
