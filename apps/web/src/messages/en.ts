/**
 * Every text of the app's own, in English. The text of the books is in `content/books/`.
 *
 * - A message with a number or a name in it is a function, so each language can use its own plurals.
 * - A tag such as `<report>…</report>` marks a link. `MessageText.vue` gives it to the page, so a
 *   translation can put the link anywhere in the sentence.
 * - `Messages` at the end is the type of this object. A translation has that type, so TypeScript
 *   reports every text that it leaves out.
 */

const count = (number: number, unit: string) => `${number} ${unit}${number === 1 ? '' : 's'}`

const books = 'six free books on the grammar of the Qur’an'

export const en = {
  /** "24 December 2026", for a day without a time. JavaScript reads that as midnight in UTC. */
  date: (day: Date) => day.toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' }),
  weekday: (day: Date) => day.toLocaleDateString('en-GB', { weekday: 'long' }),
  weekdayLetter: (day: Date) => day.toLocaleDateString('en-GB', { weekday: 'narrow' }),
  /** "2, 3 and 4" */
  list: (items: string[]) => new Intl.ListFormat('en-GB').format(items),
  siteName: 'Qur’anic Arabic Companion',
  siteDescription:
    'Learn the grammar of the Qur’an word by word: six books, an āyah explorer and practice drills, built around Sūrat al-Kahf.',

  /** "Chapter 3" or "Introduction". The appendix and afterword already say it in their title. */
  chapter: (number: string) => `Chapter ${number}`,
  chapters: (numbers: string) => `Chapters ${numbers}`,
  introduction: 'Introduction',
  /** The parts of a book without a number, inside a sentence. */
  partNames: { introduction: 'introduction', appendix: 'appendix', afterword: 'afterword' } as Record<string, string>,
  book: (number: number) => `Book ${number}`,
  bookTitle: (number: number, title: string) => `Book ${number}: ${title}`,
  /** Before the title of a section. */
  bookPrefix: (number: number) => `Book ${number}: `,
  /** `place` is a chapter or a list of them. */
  bookPlace: (number: number, place: string) => `Book ${number}, ${place}`,
  ayahTitle: (ayah: number) => `Sūrat al-Kahf, āyah ${ayah}`,

  /** The title and description of each page, for the browser tab, search engines and shared links. */
  pages: {
    kahf: {
      title: 'Sūrat al-Kahf, āyah by āyah',
      description: `What ${books} say about each of the 110 āyāt of Sūrat al-Kahf.`,
    },
    ayah: (ayah: number) => `The words and grammar of Sūrat al-Kahf 18:${ayah}, as far as six free books explain them.`,
    chapter: (chapter: string, book: string) => `${chapter} of ${book}, a free book on the grammar of the Qur’an.`,
    reference: {
      title: 'Reference tables',
      description: `Tables of pronouns, verb families, endings and more, from ${books}.`,
    },
    topic: (topic: string) => `${topic}: reference tables from ${books}.`,
    practice: {
      title: 'Practise',
      description: `Short drills on the words of Sūrat al-Kahf and flashcards, made from ${books}.`,
    },
    drill: (description: string) => `${description} A drill on the words of Sūrat al-Kahf.`,
    deckTitle: (deck: string) => `${deck}: flashcards`,
    deck: (description: string) => `${description} Flashcards from ${books}.`,
    search: {
      title: 'Search',
      description: 'Search the six books and Sūrat al-Kahf: in Arabic with or without vowel marks, by root, and in English.',
    },
    privacy: {
      title: 'Privacy',
      description: 'What this app saves on your device, and what others can see when you use it.',
    },
    notFound: 'Page not found',
    failed: 'This page couldn’t be loaded',
  },

  frame: {
    /** The link to the same page in the other language, in that language. */
    otherLanguage: 'Shqip',
    skip: 'Skip to content',
    loading: 'Loading…',
    failed: 'Check your internet connection, then <again>try again</again>.',
    mainMenu: 'Main',
    books: 'Books',
    kahf: 'Al-Kahf',
    practice: 'Practise',
    reference: 'Reference',
    search: 'Search',
    aboutMenu: 'About this site',
    roadmap: 'Roadmap',
    sources: 'Sources',
    fonts: 'Fonts: Amiri, Amiri Quran and Literata, under the SIL Open Font License.',
    code: 'Source code on GitHub',
    saved: 'Every page is now saved on this device, so you can read without a connection. Only the PDFs need one.',
    newVersion: 'A new version of the app is ready.',
    update: 'Update now',
    needsConnection: '(needs a connection)',
    wideTable: 'Table, scrolls sideways',
  },

  /** The first words of every notice about the books. */
  unchecked: 'Written by AI, not checked by a teacher yet.',
  /** The title of an issue on GitHub. `page` is the title of the page. */
  mistakeIn: (page: string) => `Mistake in ${page}`,

  settings: {
    title: 'Reading settings',
    arabicSize: 'Arabic text size',
    textSize: 'English text size',
    sizes: { normal: 'Normal', large: 'Large', larger: 'Larger', largest: 'Largest' },
    colours: 'Colours',
    themes: { device: 'Same as my device', light: 'Light', dark: 'Dark' },
    reset: 'Restore the defaults',
    preview: '<ar>كِتَابٌ</ar> means <em>a book</em>.',
  },

  progress: {
    notSaved: 'Your progress isn’t saved, because this browser doesn’t let the app store it.',
    stays: 'Your progress stays on this device.',
    reset: 'Reset progress',
    wasReset: 'Your progress has been reset.',
    question: 'Reset your progress?',
    warning:
      'This removes your place in all six books, the marks of the chapters you have read, your results in the drills, what you know of the flashcards, and your days in a row. You can’t undo it.',
    cancel: 'Cancel',
    continue: 'Continue reading:',
    section: 'Section:',
  },

  home: {
    title: 'Understand the grammar of the Qur’an, one word at a time.',
    lead: 'Six free books take you from your first noun to the irregular verb, and each one ends in Sūrat al-Kahf. Try it on the āyah below: select any word to see what it is and why its ending looks the way it does.',
    readFirst: 'Read Book 1',
    seeAll: 'See all six books',
    review: 'AI wrote the books, and <status>no teacher has checked them yet</status>.',
    booksTitle: 'Six books, one sūrah',
    booksLead:
      'The books follow a fixed path: words, then their patterns, then sentences, then the harder forms of each. Every book closes with a stretch of Sūrat al-Kahf read with only what that book has taught, so by the end of Book 6 you have read all 110 āyāt.',
    notice:
      'AI wrote the books and the word analyses, and no one who teaches Arabic has checked them. They were also reviewed with AI, which can miss mistakes, so compare anything important with a teacher or a trusted grammar book. The mistakes that this review found <corrected>are corrected</corrected>, but PDFs without an edition date on the cover still contain them. Found another mistake? <report>Report it on GitHub</report>.',
    roadmapTitle: 'What the app does, and what comes next',
    roadmapLead: 'The app is being built around the books in three stages.',
    stage: (number: number, isReady: boolean) => `Stage ${number}, ${isReady ? 'ready now' : 'planned'}`,
    stages: [
      {
        name: 'Read',
        isReady: true,
        text: 'All six books in a clean reader that works offline, with an āyah explorer that shows what the books say about each āyah of Sūrat al-Kahf, search that ignores vowel marks, and the reference tables a click away.',
      },
      {
        name: 'Practise',
        isReady: true,
        text: 'Drills built from the books: name a word’s status, find its root, weigh it on the scale فَعَلَ, fill a verb’s row. Flashcards come back when you are about to forget them, and a daily goal keeps you going.',
      },
      {
        name: 'Ask',
        isReady: false,
        text: 'An account that keeps your progress on every device, and a tutor that answers questions about a word only from the books, with a link to the chapter it came from.',
      },
    ],
    sourcesTitle: 'Where the text comes from',
    quranTitle: 'The Qur’an',
    quran:
      'Every āyah on this page is shown exactly as published by the King Fahd Complex for the Printing of the Holy Qur’an (Madinah muṣḥaf, riwāyah of Ḥafṣ), via <quranenc>QuranEnc.com</quranenc>. The text is checked automatically on every build and is never written or edited by AI. The PDFs are made from the same text.',
    quranCopy:
      'The stored text is an unmodified copy from <json>quran-json 3.1.2</json> by Risan Bagja Pradana, licensed under <licence>CC BY-SA 4.0</licence>.',
    translationId: 'english_saheeh',
    translationTitle: 'The translation',
    translation:
      'The pages of Sūrat al-Kahf show the English translation of the Noor International Center, version 1.1.2, from <quranenc>QuranEnc.com</quranenc>. It is shown unchanged and with its footnotes.',
    recitationTitle: 'The recitation',
    recitation: (reciter: string) =>
      `On the same pages you can listen to each āyah, recited by ${reciter}. The recordings come from the <foundation>Quran Foundation</foundation> and play from its server, so your browser connects to it when you press “Listen”.`,
    aboutBooksTitle: 'The books',
    aboutBooks:
      'AI wrote the books. The English meanings of āyāt in them are its own plain renderings, to explain the grammar. They are not a published translation.',
    aboutPhrases:
      'In the explanations and tables, AI also wrote out many phrases from āyāt, instead of copying them from the checked text.',
  },

  /** The books on the landing page. */
  shelf: {
    label: 'The six books',
    kahf: 'Sūrat al-Kahf',
    length: 'Length',
    pages: (number: number) => `${number} pages`,
    read: (book: number) => `Read Book ${book}`,
    download: (book: number) => `Download Book ${book} (PDF)`,
    books: {
      1: {
        title: 'Foundations',
        summary:
          'The three kinds of words, the four properties of every noun, pronouns and pointing words, the particles, a first look at the verb, word combinations and the first sentences.',
        kahf: 'Āyāt 1–10, every word described',
      },
      2: {
        title: 'Morphology',
        summary:
          'Root letters and the scale فَعَلَ, full conjugation, the ten verb families and the nouns derived from them, the passive, and a method for taking any word apart.',
        kahf: 'Āyāt 11–20, root by root',
      },
      3: {
        title: 'Sentences',
        summary:
          'The nominal and the verbal sentence, the seven details in naṣb, sentences inside sentences, إِنَّ and its sisters, negation, questions and emphasis.',
        kahf: 'Āyāt 21–31, sentence by sentence',
      },
      4: {
        title: 'Extension',
        summary:
          'Hidden endings, numbers, comparison and praise, pronoun puzzles, the shades of tense, the many meanings of the particles, followers and the vocative.',
        kahf: 'Āyāt 32–59, the parables and the Last Day',
      },
      5: {
        title: 'Advanced grammar',
        summary: 'كَانَ and its sisters, the verbs of thinking, relative pronouns, maṣdar clauses, conditional sentences and restriction.',
        kahf: 'Āyāt 60–82, Mūsā and al-Khiḍr',
      },
      6: {
        title: 'Irregular morphology',
        summary:
          'Roots with weak, hamzated and doubled letters, the five sound-change rules, verbs with two irregularities, and how to recover a missing letter.',
        kahf: 'Āyāt 83–110 and an afterword',
      },
    },
  },

  /** The words of an āyah, and what the books say about one of them. */
  words: {
    explorer: 'Āyah explorer: Sūrat al-Kahf, āyah 1',
    explorerNote:
      'Sūrat al-Kahf 18:1. Select a word to see how it works. AI wrote the meaning and the analysis, and <status>no teacher has checked them yet</status>.',
    exploreAll: 'Explore all 110 āyāt of Sūrat al-Kahf',
    pronoun: 'ism (pronoun)',
    toolbar: (ayah: number) => `Words of Sūrat al-Kahf, āyah ${ayah}. Use the arrow keys to move between words.`,
    root: 'Root',
    family: 'Verb family',
  },
  /** The columns of the books' word tables. The keys are their names in the English books. */
  columns: { Kind: 'Kind', Status: 'Status', Number: 'Number', Gender: 'Gender', Type: 'Type' },
  /** What those columns can say. The keys are what the English books say. */
  values: {
    ism: 'ism',
    fiʿl: 'fiʿl',
    ḥarf: 'ḥarf',
    rafʿ: 'rafʿ',
    naṣb: 'naṣb',
    jarr: 'jarr',
    singular: 'singular',
    dual: 'dual',
    plural: 'plural',
    masculine: 'masculine',
    feminine: 'feminine',
    flexible: 'flexible',
    'partly flexible': 'partly flexible',
    'non-flexible': 'non-flexible',
  },

  bookPage: {
    start: 'Start reading',
    restart: 'Start from the beginning',
    download: 'Download the PDF',
    notice:
      'AI wrote this book, and no one who teaches Arabic has checked it. Compare anything important with a teacher or a trusted grammar book. Did you download the PDF before? If its cover shows no edition date, it contains <corrected>mistakes that are corrected now</corrected>.',
    contents: 'Contents',
    read: 'Read',
  },

  chapterPage: {
    sections: 'In this chapter',
    notice:
      'AI wrote this book, and no one who teaches Arabic has checked it. Compare anything important with a teacher or a trusted grammar book. Found a mistake? <report>Report it on GitHub</report>.',
    done: 'I have read this chapter',
    pager: 'Previous and next chapter',
    previous: 'Previous',
    next: 'Next',
    nextBook: 'Next book',
    end: 'End of the last book',
    contentsOf: (book: string) => `Contents of ${book}`,
  },

  kahfPage: {
    lead: 'Each of the six books ends with a part of this sūrah. Choose an āyah to read a published translation and see what the books say about it. The first books explain more words than the later ones.',
    notice:
      'AI wrote the books’ renderings and the analyses, and no one who teaches Arabic has checked them. It did not write the translation. Compare anything important with a teacher or a trusted grammar book. Found a mistake? <report>Report it on GitHub</report>.',
    ayat: (first: number, last: number) => `Āyāt ${first}–${last}`,
    explains: (coverage: string) => `<book></book> explains ${coverage}.`,
    ayah: 'Āyah',
    /** What each book explains. They get harder, so they explain less. */
    coverage: {
      1: 'every word',
      2: 'the verbs and nouns, without particles and pronouns',
      3: 'the sentences, not each word',
      4: 'some of the words and phrases',
      5: 'some of the words and phrases',
      6: 'the important words',
    } as Record<number, string>,
  },

  ayahPage: {
    all: 'All āyāt',
    ayah: 'The āyah',
    word: 'The selected word',
    noCard: 'The books don’t analyse this word on its own.',
    noCardNotes: 'The notes below may still mention it.',
    noCardHint: 'Words with a line under them have a card.',
    whatBookSays: (book: number) => `What Book ${book} says`,
    explains: (coverage: string) => `For this part of the sūrah, <book></book> explains ${coverage}.`,
    together: 'It explains this āyah together with <others></others>.',
    and: 'and',
    other: (ayah: number) => `āyah ${ayah}`,
    noWord: 'Its table has no word from this āyah.',
    rendering: 'The book’s own rendering, written by AI:',
    notice:
      'AI wrote the book’s rendering and the analysis, and no one who teaches Arabic has checked them. It did not write the translation under the āyah. Compare anything important with a teacher or a trusted grammar book. Found a mistake? <report>Report it on GitHub</report>, or <quranenc>tell QuranEnc</quranenc> if it is in the translation.',
    pager: 'Previous and next āyah',
    previous: 'Previous',
    next: 'Next',
    neighbour: (ayah: number) => `Āyah ${ayah}`,
  },

  translation: {
    footnote: (number: number) => `Footnote ${number}`,
    footnotes: 'Footnotes of the translation',
    back: (number: number) => `Footnote ${number}, back to the text`,
    source: (publisher: string, version: string) => `Translation: ${publisher}, version ${version}, from <quranenc>QuranEnc.com</quranenc>`,
  },

  /** The button that plays an āyah. */
  recitation: {
    labels: { ready: 'Listen', loading: 'Loading…', playing: 'Pause', paused: 'Continue', failed: 'Try again' },
    credit: (reciter: string) => `Recitation: ${reciter}, played from the server of the <foundation>Quran Foundation</foundation>`,
    failed: 'The recording didn’t load. Check your connection, and try again.',
  },

  practicePage: {
    lead: 'Short drills and flashcards, made from the tables of the six books. What you got wrong comes back later.',
    drills: 'Drills',
    drillsLead: 'Ten questions at a time, most of them on the words of Sūrat al-Kahf.',
    cards: 'Flashcards',
    cardsLead:
      'Say the answer to yourself, look, and tell the app how well you knew it. It shows a card again just before you are likely to forget it.',
    from: (places: string) => `From ${places}`,
    right: (number: number) => `${number} right so far`,
    toRepeat: (number: number) => `${number} to repeat`,
    started: (number: number) => `${number} started`,
    notice:
      'AI wrote the books that the answers come from, and no one who teaches Arabic has checked them. Compare anything important with a teacher or a trusted grammar book.',
  },

  goal: {
    title: 'Your day',
    label: 'Daily goal',
    minutes: (minutes: number) => `${minutes} minutes`,
    none: 'No goal',
    hint: 'Drills, flashcards, chapters, āyāt and reference tables all count. The time stops when you do nothing for three minutes, and a day ends at four in the morning.',
    today: 'Today',
    dayReached: 'goal reached',
    dayNotYet: 'goal not reached yet',
    dayMissed: 'goal not reached',
    reached: (minutes: number) => `Goal reached: ${count(minutes, 'minute')} today`,
    soFar: (minutes: number, goal: number) => `${minutes} of ${goal} minutes today`,
    inARow: (days: number) => `${count(days, 'day')} in a row`,
  },

  drill: {
    explainedIn: 'Explained in',
    inBook: (number: number) => `Book ${number}:`,
    question: (number: number, total: number) => `Question ${number} of ${total}`,
    next: 'Next question',
    seeResult: 'See your result',
    check: 'Check',
    right: 'Right.',
    wrong: 'Not quite.',
    incomplete: 'Fill every place first.',
    result: (right: number, total: number) => `${right} of ${total} right`,
    missed: 'These come back in the next rounds:',
    again: 'Another round',
    all: 'All drills',
    notice:
      'AI wrote the books that the answers come from, and no one who teaches Arabic has checked them. Found a mistake? <report>Report it on GitHub</report>.',
    rightAnswer: '(right answer)',
    wrongAnswer: '(your answer, wrong)',
    empty: 'empty',
    isEmpty: (place: string) => `${place} is empty`,
    takeOut: 'take it out',
    rightPlace: '(right)',
    wrongPlace: '(wrong)',
    solution: 'Right answer:',
    letters: ['First letter', 'Second letter', 'Third letter', 'Fourth letter'],
    pattern: 'Pattern',
    /** The Arabic comes after each of these three, and a full stop after the first two. */
    itsRoot: 'Its root is',
    itMeans: 'It means',
    otherRoot: 'Some derive it from the root',
    otherRootToo: ', so that is right too. See',
    aboutAyah: (ayah: number) => `What the book says about āyah ${ayah}`,
    ayah: (ayah: number) => `āyah ${ayah}`,
  },
  /** The question has a word between `before` and `after`. */
  drills: {
    kind: {
      title: 'Ism, fiʿl or ḥarf?',
      description: 'Tell the three kinds of words apart.',
      before: 'What kind of word is ',
      after: '?',
    },
    describe: {
      title: 'Describe an ism',
      description: 'Name its status, number, gender and type.',
      before: 'Describe ',
      after: '',
    },
    root: {
      title: 'Find the root',
      description: 'Pick out the letters that carry the meaning.',
      before: 'What is the root of ',
      after: '?',
    },
    pattern: {
      title: 'Weigh a noun',
      description: 'Find the pattern that a noun is built on.',
      before: 'On which pattern is ',
      after: '?',
    },
    'verb-row': {
      title: 'Fill a verb’s row',
      description: 'Put the forms of a verb in their places: present, verbal noun, doer and the rest.',
      before: 'Put the forms of ',
      after: ' in their places',
    },
  },

  cards: {
    explainedIn: (book: number) => `Explained in Book ${book}:`,
    left: (number: number) => `${count(number, 'card')} to go`,
    show: 'Show the answer',
    howWell: 'How well did you know it?',
    keys: 'The keys 1 to 4 work too.',
    ratings: { Again: 'Again', Hard: 'Hard', Good: 'Good', Easy: 'Easy' },
    comesBackIn: ', comes back in',
    minutes: (number: number) => `${number} min`,
    days: (number: number) => count(number, 'day'),
    months: (number: number) => count(number, 'month'),
    years: (number: number) => count(number, 'year'),
    done: 'Nothing more to repeat now',
    next: (days: number) =>
      `The next card comes back ${days === 0 ? 'later today' : days === 1 ? 'tomorrow' : `in ${days} days`}.`,
    unseen: (number: number) =>
      `${number} ${number === 1 ? 'card is' : 'cards are'} still new to you. Ten a day is a good pace, because each new card comes back several times.`,
    more: 'Learn more now',
    all: 'All drills and cards',
    notice:
      'AI wrote the books that the cards come from, and no one who teaches Arabic has checked them. Found a mistake? <report>Report it on GitHub</report>.',
    effect: 'Effect',
  },
  decks: {
    terms: { title: 'Grammar terms', description: 'The Arabic names that all six books use.' },
    pronouns: { title: 'Pronouns and pointing words', description: 'From English to Arabic: he, she, this, those.' },
    particles: { title: 'Particles', description: 'What each one means, and how it changes the next word, if it does.' },
    'verb-families': { title: 'The ten verb families', description: 'Know a family by its past form, with its meaning.' },
    'noun-patterns': { title: 'Noun patterns', description: 'What a pattern tells you about a word.' },
    'sentence-parts': { title: 'Parts of a sentence', description: 'The Arabic name of each part, and its status.' },
    negation: { title: 'Negation', description: 'The words for “not”: what follows them, and what they change.' },
  },
  /** What the cards of each table ask. */
  asks: {
    term: 'What does this term mean?',
    pronouns: 'What are the pronouns for this person?',
    pointing: 'What are the words for “this” and “that” here?',
    beforeIsm: 'What does this particle mean, and what does it do to the ism after it?',
    beforeVerb: 'What does this particle mean before a present verb, and what does it do to the verb?',
    joining: 'What does this particle mean when it joins two words or sentences?',
    use: 'What is this particle used for?',
    family: 'Which verb family is this, and what does it add to the meaning?',
    pattern: 'What does this pattern mean?',
    part: 'Which part of a sentence is this, and what is its status?',
    negation: 'What follows this word for “not”, and what does it do?',
  },
  /** What a particle does, as Book 1 says it in table F of its appendix. */
  effects: {
    jarr: 'Jarr on the next ism',
    nasb: 'Naṣb on the next ism',
    copy: 'Copy the status (joining)',
  },

  referencePage: {
    lead: 'The tables from the back of the six books, sorted by subject. Each one links to the chapter that explains it.',
    glossary: 'Look up a grammar term, in Arabic or in English',
    books: (numbers: number[]) => `${numbers.length > 1 ? 'Books' : 'Book'} ${numbers.join(' and ')}`,
    notice:
      'AI wrote the books that these tables come from, and no one who teaches Arabic has checked them. Compare anything important with a teacher or a trusted grammar book.',
  },
  topicPage: {
    notice:
      'AI wrote the books that these tables come from, and no one who teaches Arabic has checked them. Compare anything important with a teacher or a trusted grammar book. Found a mistake? <report>Report it on GitHub</report>.',
    find: 'Find a term',
    findHint: 'In English, in Arabic or in Latin letters. You can leave out capitals, vowel marks and the signs on letters.',
    noMatch: 'No term matches.',
    matches: (found: number, total: number) => `${found} of ${total} entries`,
    from: 'From',
    explainedIn: 'Explained in',
  },
  topicGroups: {
    nouns: 'Nouns',
    particles: 'Pronouns and particles',
    verbs: 'Verbs',
    sentences: 'Sentences',
  },
  topics: {
    glossary: 'Glossary',
    'noun-properties': 'The properties of a noun',
    'noun-endings': 'Noun endings',
    'noun-patterns': 'Noun patterns',
    'broken-plurals': 'Broken plurals',
    numbers: 'Numbers',
    comparison: 'Comparison, wonder, praise and blame',
    pronouns: 'Pronouns',
    'pointing-words': 'Pointing words',
    'relative-words': 'Relative words',
    particles: 'Particles and their effect',
    'masdar-particles': 'Particles that form a maṣdar',
    'verb-families': 'The ten verb families',
    'verb-endings': 'Verb endings',
    'weak-verbs': 'Weak and doubled verbs',
    'sound-changes': 'Sound changes',
    'sentence-parts': 'The parts of a sentence',
    'inner-sentences': 'Sentences inside sentences',
    'kana-and-inna': 'Kāna, inna and their sisters',
    negation: 'Negation',
    emphasis: 'Emphasis and the emphatic nūn',
    conditions: 'Conditions',
    followers: 'Followers',
    vocative: 'The vocative',
  },

  searchPage: {
    label: 'Search the six books and Sūrat al-Kahf',
    button: 'Search',
    tooShort: 'Type at least two letters.',
    loading: 'Loading…',
    /** `query` can be Arabic. The two invisible characters keep it from moving the quotation marks. */
    results: (number: number, query: string) =>
      `${number === 1 ? '1 result' : `${number || 'No'} results`} for “\u2068${query}\u2069”`,
    quotesFailed: 'The āyāt that the books quote couldn’t be loaded, so some may be missing.',
    loadingMore: 'Loading more…',
    failed: 'The search couldn’t be loaded. Check your internet connection, then <again>try again</again>.',
    notice: 'This is about the books. The āyāt come from the published Qur’an text.',
    withRoot: 'Words with the root <root></root>',
    withRootNote: (words: number) =>
      `Only words whose root a book states. The books do that for ${words} words, so other words can have this root too.`,
    mentions: 'Where the books mention <root></root>',
    byRoot: 'This is the search by root. You can also <word>search for <ar></ar> as a word</word>.',
    noRoot:
      'The books don’t say that any word has this root. Other words can still have it, so <word>search for <ar></ar> as a word</word>.',
    ayat: 'Āyāt of Sūrat al-Kahf',
    ayah: (ayah: number) => `Al-Kahf 18:${ayah}`,
    goToAyah: (ayah: number) => `Go to al-Kahf 18:${ayah}`,
    arabicInBooks: 'Arabic in the books',
    textInBooks: 'English in the books',
    more: (number: number) => `Show ${number} more`,
    tips: 'Three ways to search',
    otherTips: 'Try it another way',
    inText: 'In English',
    inTextTip:
      'Words from the explanations, or an Arabic term in Latin letters. Capitals and the signs on letters don’t matter: “irab” finds <em>i‘rāb</em>. Try fewer words, or only the start of one.',
    examples: ['mudaf', 'irab', 'verbal noun'],
    inArabic: 'In Arabic',
    inArabicTip:
      'With or without vowel marks. The forms of alif count as one letter, and so do <ar>ى</ar> and <ar>ي</ar>, and <ar>ة</ar> and <ar>ه</ar>. Āyāt of other sūrahs are found only if a book quotes them.',
    rootTitle: 'By root',
    rootTip:
      'Type the three or four root letters with spaces or hyphens between them. This finds only words whose root a book states, so try the word itself too.',
  },

  // Every sentence here must be true. If the app saves something new or contacts another server,
  // change this text and the date in PrivacyPage.vue. `test/privacy.test.ts` notices most such changes.
  privacyPage: {
    lead: 'This app has no accounts, no cookies, no advertisements and no tracking.',
    changed: 'Last changed on',
    device: 'What stays on your device',
    deviceLead: 'The app saves these things in your browser and doesn’t send them to anyone:',
    saved: [
      'your place in each book, and the chapters you have marked as read',
      'which drill questions you got right or wrong, how well you know each flashcard, when you first and last saw it, and when it comes back',
      'your daily goal, when you last studied and for how long on that day, and the days on which you reached the goal',
      'your text sizes, your choice of light or dark, and the language you chose',
      'a copy of the app, so that you can read without a connection',
    ],
    reset:
      'When you have made progress, the <practice>Practise page</practice> has a button “Reset progress”. It deletes your places and the marks of the chapters you have read, your results in the drills and flashcards, and your study days. It keeps your daily goal, your settings and the copy of the app. To remove everything, delete the data of this site in the settings of your browser.',
    history: 'Your browser’s own history and cache can also keep your searches and the recordings you played.',
    others: 'What others can see',
    github:
      '<name>GitHub</name> hosts this site. Your browser contacts GitHub when you open the site, and when you come back to it, to look for a new version. GitHub can see which page you open, and <address>records your IP address</address> for security. See <statement>GitHub’s privacy statement</statement>.',
    searches:
      '<name>Your searches</name> run on your device. But the words are part of the page’s address. So GitHub receives them when your browser loads that address, for example when you reload a search or open a link to one.',
    foundation:
      '<name>The Quran Foundation</name> has the recordings of the recitation. Your browser contacts its server only when you press “Listen” on the page of an āyah. The server can then see your IP address, the kind of browser you use, which āyah you play, and that you came from this site. See <policy>the Foundation’s privacy policy</policy>.',
    websites: '<name>Other websites</name> that this app links to have their own rules.',
    questions: 'Questions',
    ask: '<issue>Ask on GitHub</issue>. You need an account there, and everyone can read what you write, so leave out anything personal.',
  },

  notFound: {
    text: 'There is no page, book or chapter at this address.',
    goTo: 'Go to <book>the contents of Book 1</book> or <home>the home page</home>.',
  },
}

export type Messages = typeof en
