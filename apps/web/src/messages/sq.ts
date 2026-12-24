/**
 * The app's own text in Albanian. The words for grammar terms are in `docs/ALBANIAN.md`. Only the
 * PDFs stay in English, so the texts about them say that.
 */
import type { Messages } from './en.ts'

/** Albanian has one form after 1 and another after every other number. */
const count = (number: number, one: string, more: string) => `${number} ${number === 1 ? one : more}`

// Chrome has no Albanian dates and lists, and would write them in English.
const MONTHS = 'janar shkurt mars prill maj qershor korrik gusht shtator tetor nëntor dhjetor'.split(' ')
const WEEKDAYS = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë']
const WEEKDAY_LETTERS = ['D', 'H', 'M', 'M', 'E', 'P', 'Sh']

const books = 'gjashtë libra falas për gramatikën e Kuranit'

const shelf: Messages['shelf']['books'] = {
  1: {
    title: 'Bazat',
    summary:
      'Tri llojet e fjalëve, katër vetitë e çdo emri, përemrat dhe fjalët dëftore, pjesëzat, një vështrim i parë te folja, togfjalëshat dhe fjalitë e para.',
    kahf: 'Ajetet 1–10, me përshkrimin e çdo fjale',
  },
  2: {
    title: 'Morfologjia',
    summary:
      'Shkronjat e rrënjës dhe peshorja فَعَلَ, zgjedhimi i plotë, dhjetë familjet e foljeve dhe emrat që rrjedhin prej tyre, pësorja dhe një metodë për të zbërthyer çdo fjalë.',
    kahf: 'Ajetet 11–20, rrënjë pas rrënje',
  },
  3: {
    title: 'Fjalitë',
    summary:
      'Fjalia emërore dhe fjalia foljore, shtatë plotësimet në naṣb, fjalitë brenda fjalive, إِنَّ dhe motrat e saj, mohimi, pyetjet dhe përforcimi.',
    kahf: 'Ajetet 21–31, fjali pas fjalie',
  },
  4: {
    title: 'Zgjerimi',
    summary:
      'Mbaresat e fshehura, numrat, krahasimi dhe lavdërimi, gjëegjëzat e përemrave, nuancat e kohëve, kuptimet e shumta të pjesëzave, pasuesit dhe thirrja.',
    kahf: 'Ajetet 32–59, shëmbëlltyrat dhe Dita e Fundit',
  },
  5: {
    title: 'Gramatikë e përparuar',
    summary: 'كَانَ dhe motrat e saj, foljet e të menduarit, përemrat lidhorë, fjalitë-maṣdar, fjalitë kushtore dhe kufizimi.',
    kahf: 'Ajetet 60–82, Musai dhe Hidri',
  },
  6: {
    title: 'Morfologjia e parregullt',
    summary:
      'Rrënjët me shkronja të dobëta, me hamzah dhe të dyfishuara, pesë rregullat e ndryshimeve tingullore, foljet me dy parregullsi dhe si gjendet një shkronjë që mungon.',
    kahf: 'Ajetet 83–110 dhe një pasthënie',
  },
}

export const sq: Messages = {
  date: (day) => `${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]} ${day.getUTCFullYear()}`,
  weekday: (day) => WEEKDAYS[day.getDay()]!,
  weekdayLetter: (day) => WEEKDAY_LETTERS[day.getDay()]!,
  list: (items) => [items.slice(0, -1).join(', '), ...items.slice(-1)].filter(Boolean).join(' dhe '),
  siteName: 'Arabishtja e Kuranit',
  siteDescription:
    'Mësoni gramatikën e Kuranit fjalë për fjalë: gjashtë libra, shpjegimi i ajeteve dhe ushtrime rreth Sures El-Kehf.',

  chapter: (number) => `Kapitulli ${number}`,
  chapters: (numbers) => `Kapitujt ${numbers}`,
  introduction: 'Hyrje',
  partNames: { introduction: 'hyrja', appendix: 'shtojca', afterword: 'pasthënia' },
  book: (number) => `Libri ${number}`,
  bookTitle: (number, title) => `Libri ${number}: ${title}`,
  bookPrefix: (number) => `Libri ${number}: `,
  bookPlace: (number, place) => `Libri ${number}, ${place}`,
  ayahTitle: (ayah) => `Sureja El-Kehf, ajeti ${ayah}`,

  pages: {
    kahf: {
      title: 'Sureja El-Kehf, ajet pas ajeti',
      description: `Çfarë thonë ${books} për secilin nga 110 ajetet e Sures El-Kehf.`,
    },
    ayah: (ayah) => `Fjalët dhe gramatika e ajetit 18:${ayah} të Sures El-Kehf, aq sa i shpjegojnë gjashtë libra falas.`,
    chapter: (chapter, book) => `${chapter} nga “${book}”, një libër falas për gramatikën e Kuranit.`,
    reference: {
      title: 'Tabelat e referencës',
      description: `Tabela për përemrat, familjet e foljeve, mbaresat dhe më shumë, nga ${books}.`,
    },
    topic: (topic) => `${topic}: tabela reference nga ${books}.`,
    practice: {
      title: 'Ushtrohuni',
      description: `Ushtrime të shkurtra me fjalët e Sures El-Kehf dhe karta për përsëritje, nga ${books}.`,
    },
    drill: (description) => `${description} Një ushtrim me fjalët e Sures El-Kehf.`,
    deckTitle: (deck) => `${deck}: karta`,
    deck: (description) => `${description} Karta nga ${books}.`,
    search: {
      title: 'Kërkimi',
      description:
        'Kërkoni në gjashtë librat dhe në Suren El-Kehf: arabisht me ose pa shenja zanoresh, sipas rrënjës dhe shqip.',
    },
    privacy: {
      title: 'Privatësia',
      description: 'Çfarë ruan ky aplikacion në pajisjen tuaj dhe çfarë mund të shohin të tjerët kur e përdorni.',
    },
    notFound: 'Faqja nuk u gjet',
    failed: 'Kjo faqe nuk u ngarkua',
  },

  frame: {
    otherLanguage: 'English',
    skip: 'Kalo te përmbajtja',
    loading: 'Po ngarkohet…',
    failed: 'Kontrolloni lidhjen me internetin, pastaj <again>provoni përsëri</again>.',
    mainMenu: 'Menyja kryesore',
    books: 'Librat',
    kahf: 'El-Kehf',
    practice: 'Ushtrime',
    reference: 'Tabela',
    search: 'Kërko',
    aboutMenu: 'Për këtë faqe',
    roadmap: 'Plani',
    sources: 'Burimet',
    fonts: 'Shkronjat: Amiri, Amiri Quran dhe Literata, me licencën SIL Open Font License.',
    code: 'Kodi burimor në GitHub',
    saved: 'Të gjitha faqet janë ruajtur tani në këtë pajisje, prandaj mund të lexoni edhe pa internet. Vetëm PDF-të kanë nevojë për të.',
    newVersion: 'Një version i ri i aplikacionit është gati.',
    update: 'Përditësoje tani',
    needsConnection: '(kërkon internet)',
    wideTable: 'Tabelë që lëviz anash',
  },

  unchecked: 'Shkruar dhe përkthyer nga IA, ende pa u kontrolluar nga një mësues.',
  mistakeIn: (page) => `Gabim te: ${page}`,

  settings: {
    title: 'Cilësimet',
    arabicSize: 'Madhësia e tekstit arabisht',
    textSize: 'Madhësia e tekstit tjetër',
    sizes: { normal: 'Normale', large: 'E madhe', larger: 'Më e madhe', largest: 'Më e madhja' },
    colours: 'Ngjyrat',
    themes: { device: 'Si pajisja ime', light: 'Të çelëta', dark: 'Të errëta' },
    reset: 'Rikthe cilësimet fillestare',
    preview: '<ar>كِتَابٌ</ar> do të thotë <em>një libër</em>.',
  },

  progress: {
    notSaved: 'Përparimi juaj nuk ruhet, sepse ky shfletues nuk e lejon aplikacionin ta ruajë.',
    stays: 'Përparimi juaj mbetet në këtë pajisje.',
    reset: 'Fshi përparimin',
    wasReset: 'Përparimi juaj u fshi.',
    question: 'Ta fshijmë përparimin tuaj?',
    warning:
      'Kështu fshihen vendi ku keni mbetur në të gjashtë librat, shenjat e kapitujve që keni lexuar, rezultatet e ushtrimeve, çfarë dini nga kartat dhe ditët tuaja radhazi. Kjo nuk mund të zhbëhet.',
    cancel: 'Anulo',
    continue: 'Vazhdoni leximin:',
    section: 'Pjesa:',
  },

  home: {
    title: 'Kuptoni gramatikën e Kuranit, një fjalë në çdo hap.',
    lead: 'Gjashtë libra falas ju çojnë nga emri i parë deri te folja e parregullt, dhe secili mbaron me Suren El-Kehf. Provojeni me ajetin më poshtë: zgjidhni një fjalë për të parë çfarë është dhe pse mbaresa e saj është ashtu.',
    readFirst: 'Lexoni Librin 1',
    seeAll: 'Shihni të gjashtë librat',
    review: 'Librat i ka shkruar dhe i ka përkthyer IA, dhe <status>asnjë mësues nuk i ka kontrolluar ende</status>.',
    booksTitle: 'Gjashtë libra, një sure',
    booksLead:
      'Librat ndjekin një rrugë të caktuar: fjalët, pastaj modelet e tyre, pastaj fjalitë, pastaj format më të vështira të secilës. Çdo libër mbyllet me një pjesë të Sures El-Kehf, të lexuar vetëm me ato që ka mësuar ai libër. Kështu, në fund të Librit 6, i keni lexuar të 110 ajetet. PDF-të janë vetëm në anglisht.',
    notice:
      'Librat dhe analizat e fjalëve i ka shkruar dhe i ka përkthyer IA, dhe askush që jep mësim arabisht nuk i ka kontrolluar. Edhe rishikimi u bë me IA, e cila mund të mos i vërejë të gjitha gabimet. Prandaj çdo gjë të rëndësishme krahasojeni me një mësues ose me një libër gramatike të besueshëm. Gabimet që gjeti ky rishikim <corrected>janë korrigjuar</corrected>, por PDF-të pa datë botimi në kopertinë i kanë ende. Gjetët një gabim tjetër? <report>Njoftoni në GitHub</report>.',
    roadmapTitle: 'Çfarë bën aplikacioni dhe çfarë vjen më pas',
    roadmapLead: 'Aplikacioni ndërtohet rreth librave, në tri faza.',
    stage: (number, isReady) => `Faza ${number}, ${isReady ? 'gati tani' : 'e planifikuar'}`,
    stages: [
      {
        name: 'Lexoni',
        isReady: true,
        text: 'Të gjashtë librat në një lexues të qartë që punon edhe pa internet, një faqe për çdo ajet të Sures El-Kehf me ato që thonë librat për të, një kërkim që nuk i merr parasysh shenjat e zanoreve, dhe tabelat e referencës një klikim larg.',
      },
      {
        name: 'Ushtrohuni',
        isReady: true,
        text: 'Ushtrime nga librat: thoni statusin e një fjale, gjeni rrënjën e saj, peshojeni në peshoren فَعَلَ, plotësoni rreshtin e një foljeje. Kartat kthehen kur jeni gati t’i harroni, dhe një synim ditor ju mban në ritëm.',
      },
      {
        name: 'Pyesni',
        isReady: false,
        text: 'Një llogari që e ruan përparimin tuaj në çdo pajisje, dhe një ndihmës që u përgjigjet pyetjeve për një fjalë vetëm nga librat, me lidhje te kapitulli nga vjen përgjigjja.',
      },
    ],
    sourcesTitle: 'Nga vjen teksti',
    quranTitle: 'Kurani',
    quran:
      'Çdo ajet në këtë faqe shfaqet pikërisht siç e ka botuar Kompleksi i Mbretit Fehd për Shtypjen e Kuranit Fisnik (mushafi i Medinës, sipas rivajetit të Hafsit), përmes <quranenc>QuranEnc.com</quranenc>. Teksti kontrollohet automatikisht në çdo ndërtim të faqes dhe IA nuk e shkruan e nuk e ndryshon kurrë. PDF-të janë bërë nga i njëjti tekst.',
    quranCopy:
      'Teksti i ruajtur është një kopje e pandryshuar nga <json>quran-json 3.1.2</json> i Risan Bagja Pradana-s, me licencën <licence>CC BY-SA 4.0</licence>.',
    translationId: 'albanian_rwwad',
    translationTitle: 'Përkthimi',
    translation:
      'Faqet e Sures El-Kehf tregojnë përkthimin shqip të Rowwad Translation Center, versioni 1.0.5, nga <quranenc>QuranEnc.com</quranenc>. Ai shfaqet i pandryshuar dhe me shënimet e tij.',
    recitationTitle: 'Leximi me zë',
    recitation: (reciter) =>
      `Në të njëjtat faqe mund ta dëgjoni çdo ajet, të lexuar nga ${reciter}. Incizimet vijnë nga <foundation>Quran Foundation</foundation> dhe luhen nga serveri i saj, prandaj shfletuesi juaj lidhet me të kur shtypni “Dëgjoni”.`,
    aboutBooksTitle: 'Librat dhe teksti shqip',
    aboutBooks:
      'Librat i ka shkruar IA në anglisht, dhe po IA i ka përkthyer në shqip. Kuptimet e ajeteve në to janë përkthime të thjeshta të vetë IA-së, për të shpjeguar gramatikën. Ato nuk janë përkthim i botuar. Edhe tekstin shqip të aplikacionit e ka shkruar IA.',
    aboutPhrases:
      'Në shpjegime dhe në tabela, IA ka shkruar vetë edhe shumë shprehje nga ajetet, në vend që t’i kopjonte nga teksti i kontrolluar.',
  },

  shelf: {
    label: 'Gjashtë librat',
    kahf: 'Sureja El-Kehf',
    length: 'Gjatësia',
    pages: (number) => `${number} faqe në PDF-në anglisht`,
    read: (book) => `Lexoni Librin ${book}`,
    download: (book) => `Shkarkoni Librin ${book} (PDF, anglisht)`,
    books: shelf,
  },

  words: {
    explorer: 'Fjalët e ajetit: Sureja El-Kehf, ajeti 1',
    explorerNote:
      'Sureja El-Kehf 18:1. Zgjidhni një fjalë për të parë si funksionon. Kuptimin dhe analizën i ka shkruar dhe i ka përkthyer IA, dhe <status>asnjë mësues nuk i ka kontrolluar ende</status>.',
    exploreAll: 'Shihni të 110 ajetet e Sures El-Kehf',
    pronoun: 'ism (përemër)',
    toolbar: (ayah) => `Fjalët e Sures El-Kehf, ajeti ${ayah}. Lëvizni mes fjalëve me shigjetat e tastierës.`,
    root: 'Rrënja',
    family: 'Familja e foljes',
  },
  columns: { Kind: 'Lloji', Status: 'Statusi', Number: 'Numri', Gender: 'Gjinia', Type: 'Tipi' },
  values: {
    ism: 'ism',
    fiʿl: 'fiʿl',
    ḥarf: 'ḥarf',
    rafʿ: 'rafʿ',
    naṣb: 'naṣb',
    jarr: 'jarr',
    singular: 'njëjës',
    dual: 'dyjës',
    plural: 'shumës',
    masculine: 'mashkullore',
    feminine: 'femërore',
    flexible: 'i ndryshueshëm',
    'partly flexible': 'pjesërisht i ndryshueshëm',
    'non-flexible': 'i pandryshueshëm',
  },

  bookPage: {
    start: 'Filloni leximin',
    restart: 'Filloni nga e para',
    download: 'Shkarkoni PDF-në (anglisht)',
    notice:
      'Këtë libër e ka shkruar dhe e ka përkthyer IA, dhe askush që jep mësim arabisht nuk e ka kontrolluar. Çdo gjë të rëndësishme krahasojeni me një mësues ose me një libër gramatike të besueshëm. E keni shkarkuar PDF-në më parë? Nëse kopertina nuk ka datë botimi, ajo përmban <corrected>gabime që tani janë korrigjuar</corrected>.',
    contents: 'Përmbajtja',
    read: 'U lexua',
  },

  chapterPage: {
    sections: 'Në këtë kapitull',
    notice:
      'Këtë libër e ka shkruar dhe e ka përkthyer IA, dhe askush që jep mësim arabisht nuk e ka kontrolluar. Çdo gjë të rëndësishme krahasojeni me një mësues ose me një libër gramatike të besueshëm. Gjetët një gabim? <report>Njoftoni në GitHub</report>.',
    done: 'E kam lexuar këtë kapitull',
    pager: 'Kapitulli i mëparshëm dhe kapitulli tjetër',
    previous: 'I mëparshmi',
    next: 'Tjetri',
    nextBook: 'Libri tjetër',
    end: 'Fundi i librit të fundit',
    contentsOf: (book) => `Përmbajtja: ${book}`,
  },

  kahfPage: {
    lead: 'Secili nga gjashtë librat mbaron me një pjesë të kësaj sureje. Zgjidhni një ajet për të lexuar një përkthim të botuar dhe për të parë çfarë thonë librat për të. Librat e parë shpjegojnë më shumë fjalë se të fundit.',
    notice:
      'Kuptimet në libra dhe analizat i ka shkruar dhe i ka përkthyer IA, dhe askush që jep mësim arabisht nuk i ka kontrolluar. Përkthimin e botuar nuk e ka shkruar IA. Çdo gjë të rëndësishme krahasojeni me një mësues ose me një libër gramatike të besueshëm. Gjetët një gabim? <report>Njoftoni në GitHub</report>.',
    ayat: (first, last) => `Ajetet ${first}–${last}`,
    explains: (coverage) => `<book></book> shpjegon ${coverage}.`,
    ayah: 'Ajeti',
    coverage: {
      1: 'çdo fjalë',
      2: 'foljet dhe emrat, pa pjesëzat dhe përemrat',
      3: 'fjalitë, jo çdo fjalë',
      4: 'disa nga fjalët dhe shprehjet',
      5: 'disa nga fjalët dhe shprehjet',
      6: 'fjalët e rëndësishme',
    },
  },

  ayahPage: {
    all: 'Të gjitha ajetet',
    ayah: 'Ajeti',
    word: 'Fjala e zgjedhur',
    noCard: 'Librat nuk e analizojnë këtë fjalë më vete.',
    noCardNotes: 'Shënimet më poshtë mund ta përmendin.',
    noCardHint: 'Fjalët me vijë poshtë kanë një kartë.',
    whatBookSays: (book) => `Çfarë thotë Libri ${book}`,
    explains: (coverage) => `Për këtë pjesë të sures, <book></book> shpjegon ${coverage}.`,
    together: 'Këtë ajet e shpjegon bashkë me <others></others>.',
    and: 'dhe',
    other: (ayah) => `ajetin ${ayah}`,
    noWord: 'Tabela e tij nuk ka asnjë fjalë nga ky ajet.',
    rendering: 'Kuptimi sipas librit, i shkruar dhe i përkthyer nga IA:',
    notice:
      'Kuptimin sipas librit dhe analizën i ka shkruar dhe i ka përkthyer IA, dhe askush që jep mësim arabisht nuk i ka kontrolluar. Përkthimin nën ajet nuk e ka shkruar IA. Çdo gjë të rëndësishme krahasojeni me një mësues ose me një libër gramatike të besueshëm. Gjetët një gabim? <report>Njoftoni në GitHub</report>, ose <quranenc>njoftoni QuranEnc</quranenc> nëse gabimi është në përkthim.',
    pager: 'Ajeti i mëparshëm dhe ajeti tjetër',
    previous: 'I mëparshmi',
    next: 'Tjetri',
    neighbour: (ayah) => `Ajeti ${ayah}`,
  },

  translation: {
    footnote: (number) => `Shënimi ${number}`,
    footnotes: 'Shënimet e përkthimit',
    back: (number) => `Shënimi ${number}, kthehu te teksti`,
    source: (publisher, version) =>
      `Përkthimi shqip: ${publisher}, versioni ${version}, nga <quranenc>QuranEnc.com</quranenc>`,
  },

  recitation: {
    labels: { ready: 'Dëgjoni', loading: 'Po ngarkohet…', playing: 'Ndalo', paused: 'Vazhdo', failed: 'Provoni përsëri' },
    credit: (reciter) => `Leximi: ${reciter}, nga serveri i <foundation>Quran Foundation</foundation>`,
    failed: 'Incizimi nuk u ngarkua. Kontrolloni lidhjen me internetin dhe provoni përsëri.',
  },

  practicePage: {
    lead: 'Ushtrime të shkurtra dhe karta, të bëra nga tabelat e gjashtë librave. Ato ku gaboni kthehen më vonë.',
    drills: 'Ushtrimet',
    drillsLead: 'Dhjetë pyetje në çdo raund, shumica me fjalët e Sures El-Kehf.',
    cards: 'Kartat',
    cardsLead:
      'Thojeni përgjigjen me vete, shikojeni, pastaj tregojini aplikacionit sa mirë e dinit. Ai jua tregon kartën përsëri pak para se ta harroni.',
    from: (places) => `Nga ${places}`,
    right: (number) => `${number} të sakta deri tani`,
    toRepeat: (number) => `${number} për përsëritje`,
    started: (number) => `${number} të filluara`,
    notice:
      'Librat nga vijnë përgjigjet i ka shkruar dhe i ka përkthyer IA, dhe askush që jep mësim arabisht nuk i ka kontrolluar. Çdo gjë të rëndësishme krahasojeni me një mësues ose me një libër gramatike të besueshëm.',
  },

  goal: {
    title: 'Dita juaj',
    label: 'Synimi ditor',
    minutes: (minutes) => `${minutes} minuta`,
    none: 'Pa synim',
    hint: 'Numërohen ushtrimet, kartat, kapitujt, ajetet dhe tabelat e referencës. Koha ndalet kur nuk bëni asgjë për tri minuta, dhe dita mbaron në orën katër të mëngjesit.',
    today: 'Sot',
    dayReached: 'synimi u arrit',
    dayNotYet: 'synimi ende nuk është arritur',
    dayMissed: 'synimi nuk u arrit',
    reached: (minutes) => `Synimi u arrit: ${count(minutes, 'minutë', 'minuta')} sot`,
    soFar: (minutes, goal) => `${minutes} nga ${goal} minuta sot`,
    inARow: (days) => (days === 1 ? '1 ditë' : `${days} ditë radhazi`),
  },

  drill: {
    explainedIn: 'Shpjegohet në',
    inBook: (number) => `Librin ${number}:`,
    question: (number, total) => `Pyetja ${number} nga ${total}`,
    next: 'Pyetja tjetër',
    seeResult: 'Shihni rezultatin',
    check: 'Kontrollo',
    right: 'E saktë.',
    wrong: 'Jo tamam.',
    incomplete: 'Plotësoni më parë çdo vend.',
    result: (right, total) => `${right} nga ${total} të sakta`,
    missed: 'Këto kthehen në raundet e ardhshme:',
    again: 'Edhe një raund',
    all: 'Të gjitha ushtrimet',
    notice:
      'Librat nga vijnë përgjigjet i ka shkruar dhe i ka përkthyer IA, dhe askush që jep mësim arabisht nuk i ka kontrolluar. Gjetët një gabim? <report>Njoftoni në GitHub</report>.',
    rightAnswer: '(përgjigjja e saktë)',
    wrongAnswer: '(përgjigjja juaj, e gabuar)',
    empty: 'bosh',
    isEmpty: (place) => `${place}: bosh`,
    takeOut: 'hiqeni',
    rightPlace: '(e saktë)',
    wrongPlace: '(e gabuar)',
    solution: 'Përgjigjja e saktë:',
    letters: ['Shkronja e parë', 'Shkronja e dytë', 'Shkronja e tretë', 'Shkronja e katërt'],
    pattern: 'Modeli',
    itsRoot: 'Rrënja e fjalës është',
    itMeans: 'Kuptimi:',
    otherRoot: 'Disa e nxjerrin nga rrënja',
    otherRootToo: ', prandaj edhe ajo është e saktë. Më shumë:',
    aboutAyah: (ayah) => `Çfarë thotë libri për ajetin ${ayah}`,
    ayah: (ayah) => `ajeti ${ayah}`,
  },
  drills: {
    kind: {
      title: 'Ism, fiʿl apo ḥarf?',
      description: 'Dalloni tri llojet e fjalëve.',
      before: 'Çfarë lloj fjale është ',
      after: '?',
    },
    describe: {
      title: 'Përshkruani një ism',
      description: 'Thoni statusin, numrin, gjininë dhe tipin e tij.',
      before: 'Përshkruani ',
      after: '',
    },
    root: {
      title: 'Gjeni rrënjën',
      description: 'Dalloni shkronjat që mbartin kuptimin.',
      before: 'Cila është rrënja e fjalës ',
      after: '?',
    },
    pattern: {
      title: 'Peshoni një emër',
      description: 'Gjeni modelin sipas të cilit është ndërtuar një emër.',
      before: 'Sipas cilit model është ndërtuar ',
      after: '?',
    },
    'verb-row': {
      title: 'Plotësoni rreshtin e një foljeje',
      description: 'Vendosni format e një foljeje në vendet e tyre: e tashmja, emri prejfoljor, vepruesi dhe të tjerat.',
      before: 'Vendosni format e foljes ',
      after: ' në vendet e tyre',
    },
  },

  cards: {
    explainedIn: (book) => `Shpjegohet në Librin ${book}:`,
    left: (number) => (number === 1 ? 'Edhe 1 kartë' : `Edhe ${number} karta`),
    show: 'Shihni përgjigjen',
    howWell: 'Sa mirë e dinit?',
    keys: 'Punojnë edhe tastet 1 deri në 4.',
    ratings: { Again: 'Përsëri', Hard: 'Vështirë', Good: 'Mirë', Easy: 'Lehtë' },
    comesBackIn: ', kthehet pas',
    minutes: (number) => `${number} min`,
    days: (number) => `${number} ditë`,
    months: (number) => `${number} muaj`,
    years: (number) => count(number, 'vit', 'vjet'),
    done: 'Nuk ka më për të përsëritur tani',
    next: (days) => `Karta tjetër kthehet ${days === 0 ? 'më vonë sot' : days === 1 ? 'nesër' : `pas ${days} ditësh`}.`,
    unseen: (number) =>
      `${number === 1 ? '1 kartë është ende e re' : `${number} karta janë ende të reja`} për ju. Dhjetë në ditë janë një ritëm i mirë, sepse çdo kartë e re kthehet disa herë.`,
    more: 'Mësoni më shumë tani',
    all: 'Të gjitha ushtrimet dhe kartat',
    notice:
      'Librat nga vijnë kartat i ka shkruar dhe i ka përkthyer IA, dhe askush që jep mësim arabisht nuk i ka kontrolluar. Gjetët një gabim? <report>Njoftoni në GitHub</report>.',
    effect: 'Ndikimi',
  },
  decks: {
    terms: { title: 'Termat e gramatikës', description: 'Emrat arabë që përdorin të gjashtë librat.' },
    pronouns: { title: 'Përemrat dhe fjalët dëftore', description: 'Nga shqipja në arabisht: ai, ajo, ky, ata.' },
    particles: { title: 'Pjesëzat', description: 'Çfarë kuptimi ka secila dhe si e ndryshon fjalën pasuese, nëse e ndryshon.' },
    'verb-families': { title: 'Dhjetë familjet e foljeve', description: 'Njihni një familje nga forma e së shkuarës, bashkë me kuptimin e saj.' },
    'noun-patterns': { title: 'Modelet e emrave', description: 'Çfarë ju tregon një model për një fjalë.' },
    'sentence-parts': { title: 'Pjesët e fjalisë', description: 'Emri arab i secilës pjesë dhe statusi i saj.' },
    negation: { title: 'Mohimi', description: 'Fjalët për “nuk”: çfarë vjen pas tyre dhe çfarë ndryshojnë.' },
  },
  asks: {
    term: 'Çfarë kuptimi ka ky term?',
    pronouns: 'Cilët janë përemrat për këtë vetë?',
    pointing: 'Cilat janë këtu fjalët për “ky” dhe “ai”?',
    beforeIsm: 'Çfarë kuptimi ka kjo pjesëz dhe çfarë i bën ism-it pas saj?',
    beforeVerb: 'Çfarë kuptimi ka kjo pjesëz para një foljeje në të tashmen dhe çfarë i bën foljes?',
    joining: 'Çfarë kuptimi ka kjo pjesëz kur lidh dy fjalë ose dy fjali?',
    use: 'Për çfarë përdoret kjo pjesëz?',
    family: 'Cila familje foljesh është kjo dhe çfarë i shton kuptimit?',
    pattern: 'Çfarë kuptimi ka ky model?',
    part: 'Cila pjesë e fjalisë është kjo dhe cili është statusi i saj?',
    negation: 'Çfarë vjen pas kësaj fjale për “nuk” dhe çfarë bën ajo?',
  },
  effects: {
    jarr: 'Jarr te ism-i pasues',
    nasb: 'Naṣb te ism-i pasues',
    copy: 'I njëjti status si fjala e parë (lidhje)',
  },

  referencePage: {
    lead: 'Tabelat nga fundi i gjashtë librave, të renditura sipas temës. Secila ka lidhje te kapitulli që e shpjegon.',
    glossary: 'Kërkoni një term gramatike, arabisht ose shqip',
    books: (numbers) => `${numbers.length > 1 ? 'Librat' : 'Libri'} ${numbers.join(' dhe ')}`,
    notice:
      'Librat nga vijnë këto tabela i ka shkruar dhe i ka përkthyer IA, dhe askush që jep mësim arabisht nuk i ka kontrolluar. Çdo gjë të rëndësishme krahasojeni me një mësues ose me një libër gramatike të besueshëm.',
  },
  topicPage: {
    notice:
      'Librat nga vijnë këto tabela i ka shkruar dhe i ka përkthyer IA, dhe askush që jep mësim arabisht nuk i ka kontrolluar. Çdo gjë të rëndësishme krahasojeni me një mësues ose me një libër gramatike të besueshëm. Gjetët një gabim? <report>Njoftoni në GitHub</report>.',
    find: 'Gjeni një term',
    findHint:
      'Shqip, arabisht ose me shkronja latine. Mund t’i lini jashtë shkronjat e mëdha, shenjat e zanoreve dhe shenjat mbi e nën shkronja.',
    noMatch: 'Asnjë term nuk përputhet.',
    matches: (found, total) => `${found} nga ${total} terma`,
    from: 'Nga',
    explainedIn: 'Ku shpjegohet',
  },
  topicGroups: {
    nouns: 'Emrat',
    particles: 'Përemrat dhe pjesëzat',
    verbs: 'Foljet',
    sentences: 'Fjalitë',
  },
  topics: {
    glossary: 'Fjalorthi',
    'noun-properties': 'Vetitë e emrit',
    'noun-endings': 'Mbaresat e emrave',
    'noun-patterns': 'Modelet e emrave',
    'broken-plurals': 'Shumësi i thyer',
    numbers: 'Numrat',
    comparison: 'Krahasimi, habia, lavdërimi dhe qortimi',
    pronouns: 'Përemrat',
    'pointing-words': 'Fjalët dëftore',
    'relative-words': 'Fjalët lidhore',
    particles: 'Pjesëzat dhe ndikimi i tyre',
    'masdar-particles': 'Pjesëzat që formojnë maṣdar',
    'verb-families': 'Dhjetë familjet e foljeve',
    'verb-endings': 'Mbaresat e foljeve',
    'weak-verbs': 'Foljet e dobëta dhe të dyfishuara',
    'sound-changes': 'Ndryshimet tingullore',
    'sentence-parts': 'Pjesët e fjalisë',
    'inner-sentences': 'Fjalitë brenda fjalive',
    'kana-and-inna': 'Kāna, inna dhe motrat e tyre',
    negation: 'Mohimi',
    emphasis: 'Përforcimi dhe nūn-i përforcues',
    conditions: 'Kushtet',
    followers: 'Pasuesit',
    vocative: 'Thirrja',
  },

  searchPage: {
    label: 'Kërkoni në gjashtë librat dhe në Suren El-Kehf',
    button: 'Kërko',
    tooShort: 'Shkruani të paktën dy shkronja.',
    loading: 'Po ngarkohet…',
    results: (number, query) =>
      `${number === 0 ? 'Asnjë rezultat' : count(number, 'rezultat', 'rezultate')} për “\u2068${query}\u2069”`,
    quotesFailed: 'Ajetet që citojnë librat nuk u ngarkuan, prandaj disa mund të mungojnë.',
    loadingMore: 'Po ngarkohen të tjera…',
    failed: 'Kërkimi nuk u ngarkua. Kontrolloni lidhjen me internetin, pastaj <again>provoni përsëri</again>.',
    notice: 'Kjo vlen për librat. Ajetet vijnë nga teksti i botuar i Kuranit.',
    withRoot: 'Fjalët me rrënjën <root></root>',
    withRootNote: (words) =>
      `Vetëm fjalët për të cilat një libër e thotë rrënjën. Librat e bëjnë këtë për ${words} fjalë, prandaj këtë rrënjë mund ta kenë edhe fjalë të tjera.`,
    mentions: 'Ku e përmendin librat <root></root>',
    byRoot: 'Ky është kërkimi sipas rrënjës. Mund ta <word>kërkoni <ar></ar> edhe si fjalë</word>.',
    noRoot:
      'Librat nuk e thonë këtë rrënjë për asnjë fjalë. Megjithatë mund ta kenë fjalë të tjera, prandaj <word>kërkoni <ar></ar> si fjalë</word>.',
    ayat: 'Ajetet e Sures El-Kehf',
    ayah: (ayah) => `El-Kehf 18:${ayah}`,
    goToAyah: (ayah) => `Shkoni te El-Kehf 18:${ayah}`,
    arabicInBooks: 'Teksti arabisht në libra',
    textInBooks: 'Teksti shqip në libra',
    more: (number) => `Shfaq edhe ${number}`,
    tips: 'Tri mënyra për të kërkuar',
    otherTips: 'Provojeni ndryshe',
    inText: 'Shqip',
    inTextTip:
      'Me fjalë nga shpjegimet, ose me një term arab me shkronja latine. Shkronjat e mëdha dhe shenjat mbi shkronja nuk kanë rëndësi: “irab” gjen <em>i‘rāb</em>. Provoni me më pak fjalë, ose vetëm me fillimin e një fjale.',
    examples: ['mudaf', 'irab', 'emri prejfoljor'],
    inArabic: 'Arabisht',
    inArabicTip:
      'Me ose pa shenja zanoresh. Format e alif-it numërohen si një shkronjë, po ashtu <ar>ى</ar> dhe <ar>ي</ar>, si dhe <ar>ة</ar> dhe <ar>ه</ar>. Ajetet e sureve të tjera gjenden vetëm nëse i citon një libër.',
    rootTitle: 'Sipas rrënjës',
    rootTip:
      'Shkruani tri ose katër shkronjat e rrënjës, të ndara me hapësira ose me vija. Kështu gjenden vetëm fjalët për të cilat një libër e thotë rrënjën, prandaj provoni edhe vetë fjalën.',
  },

  privacyPage: {
    lead: 'Ky aplikacion nuk ka llogari, nuk ka cookie, nuk ka reklama dhe nuk ju gjurmon.',
    changed: 'Ndryshuar për herë të fundit më',
    device: 'Çfarë mbetet në pajisjen tuaj',
    deviceLead: 'Aplikacioni i ruan këto në shfletuesin tuaj dhe nuk ia dërgon askujt:',
    saved: [
      'vendin ku keni mbetur në çdo libër dhe kapitujt që keni shënuar si të lexuar',
      'cilat pyetje të ushtrimeve i keni gjetur dhe cilat jo, sa mirë e dini çdo kartë, kur e keni parë për herë të parë dhe për herë të fundit, dhe kur kthehet',
      'synimin tuaj ditor, kur keni mësuar për herë të fundit dhe sa kohë atë ditë, si dhe ditët kur e keni arritur synimin',
      'madhësitë e tekstit, ngjyrat e çelëta ose të errëta, dhe gjuhën që keni zgjedhur',
      'një kopje të aplikacionit, që të mund të lexoni pa internet',
    ],
    reset:
      'Kur keni bërë përparim, <practice>faqja e ushtrimeve</practice> ka një buton “Fshi përparimin”. Ai fshin vendet ku keni mbetur dhe shenjat e kapitujve që keni lexuar, rezultatet tuaja në ushtrime dhe karta, dhe ditët kur keni mësuar. Synimi ditor, cilësimet dhe kopja e aplikacionit mbeten. Për të hequr gjithçka, fshini të dhënat e kësaj faqeje te cilësimet e shfletuesit tuaj.',
    history: 'Edhe historiku dhe memoria e përkohshme e shfletuesit tuaj mund t’i ruajnë kërkimet tuaja dhe incizimet që keni dëgjuar.',
    others: 'Çfarë mund të shohin të tjerët',
    github:
      '<name>GitHub</name> e mban këtë faqe në serverët e vet. Shfletuesi juaj lidhet me GitHub kur e hapni faqen dhe kur ktheheni te ajo, për të parë nëse ka një version të ri. GitHub mund të shohë cilën faqe hapni, dhe <address>e regjistron adresën tuaj IP</address> për arsye sigurie. Shihni <statement>deklaratën e privatësisë të GitHub</statement>.',
    searches:
      '<name>Kërkimet tuaja</name> bëhen në pajisjen tuaj. Por fjalët janë pjesë e adresës së faqes. Prandaj GitHub i merr ato kur shfletuesi juaj e ngarkon atë adresë, për shembull kur e ringarkoni një kërkim ose hapni një lidhje drejt tij.',
    foundation:
      '<name>Quran Foundation</name> i ka incizimet e leximit. Shfletuesi juaj lidhet me serverin e saj vetëm kur shtypni “Dëgjoni” në faqen e një ajeti. Serveri mund të shohë atëherë adresën tuaj IP, llojin e shfletuesit që përdorni, cilin ajet dëgjoni dhe se keni ardhur nga kjo faqe. Shihni <policy>politikën e privatësisë të fondacionit</policy>.',
    websites: '<name>Faqet e tjera</name> ku të çojnë lidhjet e këtij aplikacioni kanë rregullat e tyre.',
    questions: 'Pyetje',
    ask: '<issue>Pyesni në GitHub</issue>. Ju duhet një llogari atje, dhe çfarë shkruani mund ta lexojë kushdo, prandaj mos shkruani asgjë personale.',
  },

  notFound: {
    text: 'Në këtë adresë nuk ka asnjë faqe, libër ose kapitull.',
    goTo: 'Shkoni te <book>përmbajtja e Librit 1</book> ose te <home>faqja kryesore</home>.',
  },
}
