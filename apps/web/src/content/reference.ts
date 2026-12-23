/**
 * The reference pages. A page shows tables from the books, mostly from their appendices. The
 * tables stay in the books: this file only says where each one is and which chapters explain it.
 * The tests check that all these places exist and that no table of an appendix is left out.
 */

export interface ChapterPlace {
  book: number
  chapter: string
}

/** A section of a chapter that holds a table (or a short list). */
export interface TablePlace extends ChapterPlace {
  section: string
  /** The chapters that explain what the table sums up. */
  taughtIn: ChapterPlace[]
}

export interface Topic {
  /** The last part of the page's address. */
  id: string
  title: string
  tables: TablePlace[]
}

export interface TopicGroup {
  title: string
  topics: Topic[]
}

function chapters(book: number, ...numbers: number[]): ChapterPlace[] {
  return numbers.map((number) => ({ book, chapter: String(number) }))
}

function appendix(book: number, section: string, taughtIn: ChapterPlace[]): TablePlace {
  return { book, chapter: 'appendix', section, taughtIn }
}

export const glossary: Topic = {
  id: 'glossary',
  title: 'Glossary',
  tables: [
    // The terms come from the whole book, so no single chapter explains them. The table in the
    // introduction has terms that the glossary leaves out, such as the names of the statuses.
    { book: 1, chapter: 'introduction', section: 'key-terms-you-will-meet', taughtIn: [] },
    appendix(1, 'h-glossary', []),
  ],
}

export const topicGroups: TopicGroup[] = [
  {
    title: 'Nouns',
    topics: [
      {
        id: 'noun-properties',
        title: 'The properties of a noun',
        tables: [appendix(1, 'a-the-four-properties-of-the-ism', chapters(1, 2, 3, 4, 5, 6))],
      },
      {
        id: 'noun-endings',
        title: 'Noun endings',
        tables: [
          appendix(1, 'b-how-each-kind-of-ism-shows-its-status', chapters(1, 3, 5, 11)),
          appendix(4, 'a-nouns-with-hidden-endings', chapters(4, 1)),
        ],
      },
      {
        id: 'noun-patterns',
        title: 'Noun patterns',
        tables: [appendix(2, 'd-noun-patterns-and-their-meanings', chapters(2, 6))],
      },
      {
        id: 'broken-plurals',
        title: 'Broken plurals',
        tables: [appendix(2, 'e-common-broken-plural-patterns', chapters(1, 3))],
      },
      {
        id: 'numbers',
        title: 'Numbers',
        tables: [appendix(4, 'b-numbers', chapters(4, 2))],
      },
      {
        id: 'comparison',
        title: 'Comparison, wonder, praise and blame',
        tables: [appendix(4, 'c-evaluating-constructions', chapters(4, 3))],
      },
    ],
  },
  {
    title: 'Pronouns and particles',
    topics: [
      {
        id: 'pronouns',
        title: 'Pronouns',
        tables: [appendix(1, 'd-pronouns', chapters(1, 7))],
      },
      {
        id: 'pointing-words',
        title: 'Pointing words',
        tables: [appendix(1, 'e-pointing-words', chapters(1, 8))],
      },
      {
        id: 'relative-words',
        title: 'Relative words',
        tables: [appendix(5, 'b-relatives', chapters(5, 4))],
      },
      {
        id: 'particles',
        title: 'Particles and their effect',
        tables: [appendix(1, 'f-particles-by-effect', chapters(1, 9))],
      },
      {
        id: 'masdar-particles',
        title: 'Particles that form a maṣdar',
        tables: [appendix(5, 'c-masdar-forming-particles', chapters(5, 5))],
      },
    ],
  },
  {
    title: 'Verbs',
    topics: [
      {
        id: 'verb-families',
        title: 'The ten verb families',
        tables: [
          appendix(2, 'a-the-ten-families-full-rows', chapters(2, 3, 4, 5)),
          appendix(2, 'b-family-i-sub-patterns', chapters(2, 3)),
        ],
      },
      {
        id: 'verb-endings',
        title: 'Verb endings',
        tables: [
          appendix(2, 'c-past-and-present-endings', chapters(2, 2)),
          appendix(1, 'g-the-present-verb-status-signs', chapters(1, 10)),
        ],
      },
      {
        id: 'weak-verbs',
        title: 'Weak and doubled verbs',
        tables: [
          appendix(6, 'a-past-tense', chapters(6, 3, 5, 6)),
          appendix(6, 'b-present-tense-in-three-statuses', chapters(6, 3, 4, 5, 6, 7, 8)),
          appendix(6, 'c-derived-nouns-of-weak-verbs', chapters(6, 3, 4, 5, 6)),
        ],
      },
      {
        id: 'sound-changes',
        title: 'Sound changes',
        tables: [appendix(6, 'd-the-five-sound-change-rules', chapters(6, 1))],
      },
    ],
  },
  {
    title: 'Sentences',
    topics: [
      {
        id: 'sentence-parts',
        title: 'The parts of a sentence',
        tables: [
          appendix(1, 'c-jobs-of-each-status', chapters(1, 2)),
          appendix(3, 'a-the-parts-of-a-sentence-and-their-status', chapters(3, 1, 2, 3, 5)),
        ],
      },
      {
        id: 'inner-sentences',
        title: 'Sentences inside sentences',
        tables: [appendix(3, 'b-sentences-with-and-without-a-position', chapters(3, 4))],
      },
      {
        id: 'kana-and-inna',
        title: 'Kāna, inna and their sisters',
        tables: [
          appendix(5, 'a-the-cancellers', [...chapters(5, 1, 2, 3), ...chapters(3, 1, 5)]),
        ],
      },
      {
        id: 'negation',
        title: 'Negation',
        tables: [appendix(3, 'c-negation-at-a-glance', chapters(3, 6))],
      },
      {
        id: 'emphasis',
        title: 'Emphasis and the emphatic nūn',
        tables: [
          appendix(3, 'd-signs-of-emphasis', [...chapters(3, 6), ...chapters(5, 7)]),
          appendix(4, 'd-the-heavy-emphatic-nun', chapters(4, 5)),
        ],
      },
      {
        id: 'conditions',
        title: 'Conditions',
        tables: [
          appendix(5, 'd-conditional-words', chapters(5, 6)),
          appendix(5, 'e-when-the-answer-takes', chapters(5, 6)),
        ],
      },
      {
        id: 'followers',
        title: 'Followers',
        tables: [appendix(4, 'e-followers', chapters(4, 7))],
      },
      {
        id: 'vocative',
        title: 'The vocative',
        tables: [appendix(4, 'f-the-vocative', chapters(4, 8))],
      },
    ],
  },
]

export const topics: Topic[] = [glossary, ...topicGroups.flatMap((group) => group.topics)]
