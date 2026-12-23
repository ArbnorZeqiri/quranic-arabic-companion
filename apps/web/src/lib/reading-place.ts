import { onBeforeUnmount, onMounted, watch } from 'vue'
import type { RouteLocationNormalized } from 'vue-router'
import { chapterPath } from '@/content/pages'
import type { Chapter } from '@/content/schema'
import { findPlace, rememberPlace } from '@/lib/progress'

const CONTINUE = '#continue-reading'

/** Address of a chapter that opens where the reader stopped, not at the start. */
export function continuePath(book: number, chapter: string): string {
  return chapterPath(book, chapter) + CONTINUE
}

/** The part of the page that the `#…` of an address stands for. */
export function findTarget(to: RouteLocationNormalized): HTMLElement | null {
  if (to.hash !== CONTINUE) return document.getElementById(to.hash.slice(1))
  const { chapter } = to.meta
  const place = chapter && findPlace(chapter.book)
  // At block 0 the page opens at the very top, with the title in view.
  if (!place || place.chapter !== chapter.id || place.block === 0) return null
  return textBlocks()[place.block] ?? null
}

/**
 * Remembers the place in a chapter while the reader scrolls. The place is a block of text and
 * not a distance in pixels, so it is still right on a narrower screen or with larger text.
 */
export function useReadingPlace(chapter: () => Chapter) {
  const remember = (block: number) =>
    rememberPlace({ book: chapter().book, chapter: chapter().id, block })

  // At most one look at the page every 300 ms: scrolling fires many events per second.
  let timer: number | undefined
  const onScroll = () => {
    timer ??= window.setTimeout(() => {
      timer = undefined
      remember(blockAtTop())
    }, 300)
  }

  onMounted(() => {
    remember(0)
    window.addEventListener('scroll', onScroll, { passive: true })
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    window.clearTimeout(timer)
  })
  // Vue keeps the same page component when a link leads from one chapter to another.
  watch(chapter, () => remember(0))
}

/** The paragraphs, tables, boxes and so on of the open chapter, in reading order. */
function textBlocks(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('article > :not(section), article > section > *')]
}

function blockAtTop(): number {
  const blocks = textBlocks()
  const index = blocks.findIndex((block) => block.getBoundingClientRect().bottom > 16)
  return index < 0 ? blocks.length - 1 : index // below the text, at the links to other chapters
}
