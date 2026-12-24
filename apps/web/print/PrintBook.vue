<script setup lang="ts">
import ReviewNotice from '@/components/ReviewNotice.vue'
import BlockList from '@/components/reader/BlockList.vue'
import InlineText from '@/components/reader/InlineText.vue'
import { bookTitle, chapterLabel } from '@/content/pages'
import type { Book, Chapter } from '@/content/schema'
import { latinForDisplay } from '@/lib/latin'
import { chapterAnchor, sectionAnchor } from './anchors'

const { book } = defineProps<{
  book: Book
  chapters: Chapter[]
  /** Page numbers by anchor. Empty the first time. */
  pages: Record<string, number>
  site: string
  edition: string
}>()

// CSS can't read a variable inside `@page`, so the line at the foot of each page is written here.
const footer = `@page { @bottom-left { content: '${bookTitle(book)}'; } }`
</script>

<template>
  <component :is="'style'">{{ footer }}</component>
  <div class="accent" :style="{ '--book': book.accent }">
    <div class="cover">
      <div class="card">
        <p class="series">Qur’anic Arabic Companion</p>
        <p class="number">Book {{ book.number }}</p>
        <p class="arabic-title" lang="ar" dir="rtl">{{ book.arabicTitle }}</p>
        <p class="title">{{ latinForDisplay(book.title) }}</p>
        <p class="subtitle">{{ latinForDisplay(book.subtitle) }}</p>
        <p class="topics">
          <template v-for="(topic, i) in book.topics" :key="i">{{ i ? ' · ' : '' }}<InlineText :content="topic" /></template>
        </p>
        <p class="by"><strong>Written by AI, not checked by a teacher.</strong><br />Edition of {{ edition }}</p>
      </div>
    </div>

    <div class="about">
      <ReviewNotice>
        AI wrote this book, and no one who teaches Arabic has checked it. Compare anything important
        with a teacher or a trusted grammar book.
      </ReviewNotice>
      <p>
        <strong>Edition of {{ edition }}.</strong> The newest edition, all six books and a page for
        every āyah of Sūrat al-Kahf are at <a :href="site">{{ site.replace(/^https:\/\/|\/$/g, '') }}</a>.
      </p>
      <p>
        <strong>The Qur’an.</strong> The āyāt are the Uthmani text of the King Fahd Complex, taken from
        The Noble Qur’an Encyclopedia (<a href="https://quranenc.com">quranenc.com</a>) through
        quran-json 3.1.2 by Risan Bagja Pradana (CC BY-SA 4.0). Their English meanings are plain renderings
        written by AI for the grammar, not a published translation. In the explanations and tables, AI
        also wrote out many phrases from āyāt itself, in standard spelling. Read those in a muṣḥaf.
      </p>
      <p><strong>Fonts.</strong> Amiri and Amiri Quran by Khaled Hosny, and Literata by TypeTogether (SIL Open Font License 1.1).</p>
    </div>

    <nav id="contents" class="contents">
      <h1>Contents</h1>
      <div v-for="chapter in chapters" :key="chapter.id" class="entry">
        <a class="entry-chapter" :href="`#${chapterAnchor(chapter.id)}`">
          <span class="label">{{ /^\d+$/.test(chapter.id) ? chapterLabel(chapter.id) : '' }}</span>
          <span><InlineText :content="chapter.title" /></span>
          <span class="page">{{ pages[chapterAnchor(chapter.id)] ?? '000' }}</span>
        </a>
        <a
          v-for="section in chapter.sections"
          :key="section.id"
          :href="`#${sectionAnchor(chapter.id, section.id)}`"
        >
          <span class="label"></span>
          <span><InlineText :content="section.title" /></span>
          <span class="page">{{ pages[sectionAnchor(chapter.id, section.id)] ?? '000' }}</span>
        </a>
      </div>
    </nav>

    <article v-for="chapter in chapters" :key="chapter.id">
      <header :id="chapterAnchor(chapter.id)">
        <p class="label">
          <span>{{ chapterLabel(chapter.id) }}</span>
          <a href="#contents">Contents</a>
        </p>
        <h1><InlineText :content="chapter.title" /></h1>
      </header>
      <BlockList :blocks="chapter.opening" />
      <section v-for="section in chapter.sections" :key="section.id">
        <h2 :id="sectionAnchor(chapter.id, section.id)"><InlineText :content="section.title" /></h2>
        <BlockList :blocks="section.blocks" />
      </section>
    </article>
  </div>
</template>

<!-- Not scoped, because these rules also change the components of the reader for paper. -->
<style>
/* The site has one Literata file for every weight and size. In a PDF such a font becomes many small
   ones that some programs draw badly, so here are four with a fixed weight. */
@font-face {
  font-family: 'Literata Print';
  src: url('./fonts/Literata-Regular.woff2') format('woff2');
}
@font-face {
  font-family: 'Literata Print';
  src: url('./fonts/Literata-Bold.woff2') format('woff2');
  font-weight: 500 900;
}
@font-face {
  font-family: 'Literata Print';
  src: url('./fonts/Literata-Italic.woff2') format('woff2');
  font-style: italic;
}
@font-face {
  font-family: 'Literata Print';
  src: url('./fonts/Literata-BoldItalic.woff2') format('woff2');
  font-style: italic;
  font-weight: 500 900;
}

/* The italic files have no arrows, so these come from the upright one. */
@font-face {
  font-family: 'Literata Print';
  src: url('./fonts/Literata-Regular.woff2') format('woff2');
  font-style: italic;
  unicode-range: U+2190-2193;
}

@page {
  size: A4;
  margin: 16mm 22mm 24mm;
  /* Three boxes of the same width, so that the middle one is in the middle. */
  @bottom-left {
    width: 33%;
    font: 7.5pt 'Literata Print';
    color: #46546a;
  }
  @bottom-center {
    width: 34%;
    content: 'Written by AI, not checked by a teacher';
    font: 7.5pt 'Literata Print';
    color: #46546a;
  }
  @bottom-right {
    width: 33%;
    content: counter(page);
    font: 8.5pt 'Literata Print';
    color: #14233a;
  }
}

/* The name comes from `page: cover` below. */
@page cover {
  margin: 0;
  @bottom-left {
    content: none;
  }
  @bottom-center {
    content: none;
  }
  @bottom-right {
    content: none;
  }
}

:root {
  color-scheme: light;
  --paper: white;
  --measure: none;
  --h3: 1.2rem;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

html {
  font-size: 9.6pt;
}

body {
  font-family: 'Literata Print', serif;
}

/* Amiri has no "…" and no arrows. Without a second font here, the browser takes any that it finds. */
:lang(ar),
.ar,
.ar-inline {
  font-family: 'Amiri', 'Literata Print', serif;
}

.quran {
  font-family: 'Amiri Quran', 'Amiri', 'Literata Print', serif;
}

#app {
  display: block;
}

p {
  orphans: 2;
  widows: 2;
}

/* ---- cover */

.cover {
  page: cover;
  position: relative;
  block-size: 297mm;
  background-color: var(--book);
  /* A tile of the pattern: two squares, one turned by 45 degrees, make a star with eight points. */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='76' height='76' fill='none' stroke='white' stroke-opacity='.13'%3E%3Cpath d='M20 20h36v36H20zM38 12.5 63.5 38 38 63.5 12.5 38zM38 0v12.500M38 63.500V76M0 38h12.500M63.500 38H76M0 0l20 20M76 0 56 20M0 76l20-20M76 76 56 56'/%3E%3Ccircle cx='38' cy='38' r='9'/%3E%3C/svg%3E");
}

.card {
  position: absolute;
  inset-block: 46mm auto;
  inset-inline: 22mm;
  min-block-size: 200mm;
  display: flex;
  flex-direction: column;
  padding: 20mm 18mm 14mm;
  border-radius: 1mm;
  background: #fbf8f1;
}

.series {
  font-size: 9pt;
  letter-spacing: 0.08em;
  color: #7a5c14;
}

.number {
  margin-block-start: 6mm;
  font-size: 13pt;
  font-weight: 600;
  color: var(--accent);
}

.arabic-title {
  font-size: 40pt;
  line-height: 1.7;
  color: var(--accent);
}

.title {
  font-size: 27pt;
  font-weight: 600;
  line-height: 1.2;
  text-wrap: balance;
}

.subtitle {
  margin-block-start: 4mm;
  font-size: 13pt;
  font-style: italic;
  color: var(--ink-soft);
}

.topics {
  margin-block-start: 8mm;
  padding-block-start: 8mm;
  border-block-start: 0.6mm solid var(--gold);
  font-size: 10pt;
}

.by {
  margin-block-start: auto;
  padding-block-start: 8mm;
  font-size: 10pt;
}

/* ---- the page behind the cover, and the contents */

.about,
.contents,
article {
  break-before: page;
}

.about > * + * {
  margin-block-start: 1rem;
}

.contents a {
  display: grid;
  grid-template-columns: 6.2rem minmax(0, 1fr) 2.5rem;
  align-items: baseline;
  padding-block: 0.1rem;
  font-size: 0.92rem;
  line-height: 1.5;
  text-decoration: none;
  break-inside: avoid;
}

.contents .ar-inline {
  line-height: 1.6;
}

.contents a + a {
  color: var(--ink-soft);
}

.contents .entry-chapter {
  margin-block-start: 0.9rem;
  font-size: 1.02rem;
  font-weight: 600;
  break-after: avoid;
}

.contents .page {
  text-align: end;
}

.label {
  font-size: 0.85rem;
  font-weight: 400;
  color: var(--accent);
}

/* ---- chapters */

header .label {
  display: flex;
  justify-content: space-between;
}

article {
  line-height: 1.7;
}

h1 {
  font-size: 2.1rem;
  padding-block-end: 0.6rem;
  border-block-end: 0.5mm solid var(--accent);
  color: var(--accent);
}

h2 {
  font-size: 1.5rem;
  line-height: 1.3;
  color: var(--accent);
}

h1,
h2,
h3,
h4,
.box-title {
  break-after: avoid;
}

/* A line such as "Examples:" stays with the list, table or box that it introduces. */
.accent p:has(+ :is(ul, ol, .frame, .arabic-line, .box)) {
  break-after: avoid;
}

/* The marks above an Arabic word can reach over the top of its line. In the first line of a page they
   would show at the bottom of the page before. `clone` repeats this padding on every page that the
   element covers, so there is always room for them. The page margin is 4mm smaller for it. */
.contents,
.accent article {
  box-decoration-break: clone;
  padding-block-start: 4mm;
}

/* The reader spaces its blocks with a grid. Blocks with margins break over pages more reliably. */
.accent article > * + *,
.accent section > * + * {
  margin-block-start: 0.95rem;
}

.accent article > section {
  margin-block-start: 2rem;
}

.box,
.ayah,
.arabic-line,
.examples li,
li,
tr {
  break-inside: avoid;
}

/* A table starts with its headings and at least one row, and repeats them on the next page. */
thead {
  display: table-header-group;
}

.frame.is-wide {
  overflow: visible;
}

table :is(th, td) {
  position: static !important;
}
</style>
