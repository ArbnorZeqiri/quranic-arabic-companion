/**
 * The few things about a PDF that the browser doesn't do: say on which page a place is, and add
 * bookmarks. It reads only PDFs from Chrome and Edge, whose objects are plain text.
 */

/** The page number, counted from 1, of every place in the document that something links to. */
export function pagesOf(pdf: Buffer): Record<string, number> {
  const text = pdf.toString('latin1')
  const pages = listPages(text)
  const places = /\/Dests (\d+) 0 R/.exec(text)
  if (!places) throw new Error('The PDF has no links to places in it.')
  const list = objectOf(text, Number(places[1]))
  return Object.fromEntries(
    [...list.matchAll(/\/([^\s/[\]]+) \[(\d+) 0 R/g)].map(([, name, page]) => [name, pages.indexOf(Number(page)) + 1]),
  )
}

export function pageCount(pdf: Buffer): number {
  return listPages(pdf.toString('latin1')).length
}

function objectOf(text: string, number: number): string {
  const start = text.lastIndexOf(`\n${number} 0 obj\n`)
  if (start < 0) throw new Error(`The PDF has no object ${number}.`)
  return text.slice(start, text.indexOf('\nendobj', start))
}

/** The object numbers of the pages in order. They are the leaves of a tree. */
function listPages(text: string): number[] {
  const visit = (number: number): number[] => {
    const kids = /\/Kids \[([^\]]*)\]/.exec(objectOf(text, number))
    return kids ? [...kids[1]!.matchAll(/(\d+) 0 R/g)].flatMap(([, kid]) => visit(Number(kid))) : [number]
  }
  return visit(Number(/\/Type \/Catalog\s+\/Pages (\d+) 0 R/.exec(text)![1]))
}

export interface Bookmark {
  title: string
  /** The name of the place, as in `pagesOf`. */
  place: string
  children?: Bookmark[]
}

/**
 * Adds bookmarks. A PDF may be changed by adding to its end: new objects, a newer version of an
 * old object (here the catalog), and a table that says at which byte each of them starts.
 */
export function addBookmarks(pdf: Buffer, bookmarks: Bookmark[]): Buffer {
  const text = pdf.toString('latin1')
  const [, size] = /\/Size (\d+)/.exec(text.slice(text.lastIndexOf('trailer')))!
  const [, root] = /\/Root (\d+) 0 R/.exec(text.slice(text.lastIndexOf('trailer')))!
  const [, info] = /\/Info (\d+) 0 R/.exec(text.slice(text.lastIndexOf('trailer')))!
  const previous = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(text)![1]
  const catalog = objectOf(text, Number(root)).replace(/^\n\d+ 0 obj\n/, '')

  const objects = new Map<number, string>()
  let next = Number(size)
  const outline = next++
  const addAll = (list: Bookmark[], parent: number): string => {
    const numbers = list.map(() => next++)
    list.forEach(({ title, place, children }, i) => {
      const inner = children?.length ? ` ${addAll(children, numbers[i]!)} /Count -${children.length}` : ''
      const before = i > 0 ? ` /Prev ${numbers[i - 1]} 0 R` : ''
      const after = i < list.length - 1 ? ` /Next ${numbers[i + 1]} 0 R` : ''
      objects.set(numbers[i]!, `<</Title ${pdfText(title)} /Parent ${parent} 0 R /Dest /${place}${before}${after}${inner}>>`)
    })
    return `/First ${numbers[0]} 0 R /Last ${numbers.at(-1)} 0 R`
  }
  objects.set(outline, `<</Type /Outlines ${addAll(bookmarks, outline)} /Count ${bookmarks.length}>>`)
  objects.set(Number(root), catalog.replace(/>>\s*$/, `\n/Outlines ${outline} 0 R\n/PageMode /UseOutlines\n/Lang (en)>>`))

  let added = '\n'
  let table = 'xref\n'
  for (const [number, content] of [...objects].sort(([a], [b]) => a - b)) {
    // Every line of the table has exactly 20 bytes, counted with the space and the line end.
    table += `${number} 1\n${String(pdf.length + added.length).padStart(10, '0')} 00000 n \n`
    added += `${number} 0 obj\n${content}\nendobj\n`
  }
  const start = pdf.length + added.length
  const trailer = `trailer\n<</Size ${next} /Root ${root} 0 R /Info ${info} 0 R /Prev ${previous}>>\nstartxref\n${start}\n%%EOF\n`
  return Buffer.concat([pdf, Buffer.from(added + table + trailer, 'latin1')])
}

/** UTF-16 as hexadecimal digits, which holds every letter. */
function pdfText(text: string): string {
  return `<FEFF${Buffer.from(text, 'utf16le').swap16().toString('hex').toUpperCase()}>`
}
