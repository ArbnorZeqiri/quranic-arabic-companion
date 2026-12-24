# Albanian

The app and the six books in Albanian (shqip), next to the English. This page has the rules for the translation and the list of terms. Every translator, human or AI, follows it.

## Where things are

| What | English | Albanian |
|---|---|---|
| Address | `/books/1/3` | `/sq/books/1/3` |
| Books | `content/books/b1/03-number.md` | `content/books/b1/sq/03-number.md` |
| Title and blurb of a book | `content/books/b1/meta.json` | `content/books/b1/sq/meta.json` |
| Interface | `apps/web/src/messages/en.ts` | `apps/web/src/messages/sq.ts` |
| Published translation of the Quran | `content/translations/english_saheeh.csv` | `content/translations/albanian_rwwad.csv` |

English is the source. A correction goes into the English book first and then into the Albanian one.

`content/books/b1/sq/02-status.md` is the model chapter: it shows how the rules below look in a text.

## What must stay the same

`npm run content` compares every Albanian chapter with the English one, line by line, and stops at the first difference. So links, drills, flashcards and the saved reading place work in both languages. `npm run check:books` lists all differences, and `npm run check:books content/books/b1/sq/02-status.md` those of one chapter.

- The same blocks in the same order: headings, paragraphs, list items, boxes, table rows and columns. One line stays one line.
- Every Arabic word, letter for letter, with all its vowel marks. Copy it; never type it again.
- Every token: `AYAH: 18:5`, `{q:2:255}` and `{q:2:255|…}`.
- The transliteration in an `EX:` line.
- Every number written in digits, and every mention of a chapter or a book.
- The Arabic terms in each line. *Rafʿ* instead of *naṣb* would be a wrong rule. If the English says *particle of jarr*, the Albanian says *jarr* too.

The order of words **inside** a sentence, a cell or a list item is free. Bold and italic go on the words that mean the same.

## Language

- **Standard Albanian** with *ë* and *ç*. Plain, short sentences, as in a good school book.
- **Address the reader as *ju*:** *Lexoni*, *Provoni*. In translations of Arabic, *ti* is for one person and *ju* for more, because the Arabic makes that difference.
- **Translate the meaning, not the English words.** Nothing is added to the grammar and nothing is left out. If the English seems wrong, translate it as it is and report it.
- **Quotation marks:** “…”, as in the English.

### Arabic terms in Latin letters

They stay as in the English books: *ism*, *fiʿl*, *ḥarf*, *rafʿ*, *naṣb*, *jarr*, *jazm*, *mubtadaʾ*, *khabar*, *muḍāf*, *muḍāf ilayhi*, *marfūʿ*, *manṣūb*, *majrūr*, *iʿrāb*, *maṣdar*, *ṣilah*, *ḥāl*, *tamyīz*, *tanwīn*, *hamzah*, *fatḥah* and so on.

Albanian endings follow after a hyphen, so that the term can still be recognised and searched for:

- masculine: *ism-i, ism-it, ism-in, një ism, dy ism-e, ism-et, ism-eve*; the same for *rafʿ-i, khabar-i, mubtadaʾ-i, muḍāf-i, maṣdar-i, tanwīn-i*
- feminine, for terms in *-ah*: *iḍāfah-ja, iḍāfah-s, iḍāfah-n*; the same for *ṣilah-ja, hamzah-ja, kasrah-ja*
- a plural in *-e* takes feminine words, as *male* does in *malet e larta*: *ism-et e pandryshueshme*, *dy ism-e majrūr*
- the English book writes some Arabic plurals. They get the Albanian plural: *ḥurūf* is *ḥarf-et*
- *marfūʿ*, *manṣūb* and *majrūr* are used like adjectives without an ending: *fjala është marfūʿ*

### Where the English book explains Arabic by means of English

About a dozen places compare Arabic with English, and many more rely on English without saying so (*of*, *the*, *-ed*, *you all*). Compare with **Albanian** there. The statement about Arabic stays the same. Often Albanian is closer to Arabic than English is:

| English book | In Albanian |
|---|---|
| Word order shows the job of a word: *the man saw the dog* | Albanian shows it with endings too: *burri pa qenin*, *burrin e pa qeni*. Arabic does the same with the last vowel. |
| *nominative, accusative, genitive* | *emërore, kallëzore, gjinore*. Albanian has five cases, Arabic three. After a preposition Albanian uses several cases, and Arabic always jarr. |
| the word after *of*; the “of” fragment | *fjala në gjinore*, after *i/e/të/së*: *Libri **i Allahut***; *togfjalëshi me gjinore* |
| *the* | the definite ending: *libër*, *libri* |
| English needs *is*, Arabic does not | Albanian needs *është* |
| Unlike English, the adjective comes after the noun | As in Albanian, the adjective comes after the noun: *shpërblim i mirë* |
| English has no dual | Albanian has none either |
| *child → children* | plurals that change the word: *dorë → duar*, *njeri → njerëz* |
| *you* for one or more people | Albanian has *ti* and *ju*, but only one *ti* for a man and a woman |
| *he* and *she* in the verb | the ending of the Albanian verb shows the person too: *shkova*, *shkove* |
| sounds: *th* in “think”, *th* in “this”, *sh*, *j*, rolled *r* | *th* as in *thikë*, *dh* as in *dhomë*, *sh*, *xh*, *rr*; Latin *y* sounds like Albanian *j*, *w* like a short *u* |

### Names and religious words

| English book | Albanian |
|---|---|
| Allah | *Allahu, Allahun, Allahut* |
| Qurʾān, Qurʾānic | *Kurani, i Kuranit* |
| sūrah, āyah, āyāt | *sureja (një sure), ajeti (një ajet), ajetet* |
| Sūrat al-Kahf, Kahf 10 | *Sureja El-Kehf*, *El-Kehf 10* |
| other sūrahs | *El-Fatiha, El-Bekare, El-Ihlas* and so on, as Albanian readers know them |
| the Prophet ﷺ | *Pejgamberi ﷺ* |
| muṣḥaf | *mushafi* |
| Mūsā, al-Khiḍr, Dhū al-Qarnayn, Yaʾjūj and Maʾjūj | *Musai, Hidri, Dhul-Karnejni, Jexhuxhi dhe Mexhuxhi* |
| Iblīs, Ibrāhīm, Nūḥ, ʿĪsā, Yūsuf | *Iblisi, Ibrahimi, Nuhu, Isai, Jusufi* |

A name stays in transliteration where the text is about its **form** as an Arabic word.

### The meanings of āyāt

`MEAN:` lines and quoted meanings are plain renderings that serve the grammar, not a published translation. Translate them as literally as the English does, and use dignified words. Do not copy them from a published translation. The published one stands on the page of each āyah, unchanged and with its source.

## Terms

### Words and their properties

| English | Albanian |
|---|---|
| word; letter | *fjala*; *shkronja* |
| noun; verb; particle | *emri*; *folja*; *pjesëza* |
| kind (of word) | *lloji* |
| property | *vetia* |
| status | *statusi* |
| number: singular, dual, plural | *numri: njëjës, dyjës, shumës* |
| gender: masculine, feminine (masc., fem.) | *gjinia: mashkullore, femërore (mashk., fem.)* |
| type: flexible, partly flexible, non-flexible | *tipi: i ndryshueshëm, pjesërisht i ndryshueshëm, i pandryshueshëm* |
| (naṣb) in place | *(naṣb) në vend* |
| sound masculine plural, sound feminine plural (sound m., sound f.) | *shumësi i rregullt mashkullor, shumësi i rregullt femëror (i rregullt m., i rregullt f.)* |
| broken plural (broken) | *shumësi i thyer (i thyer)* |
| definite, indefinite; proper, common | *i shquar, i pashquar; i përveçëm, i përgjithshëm* |
| nominative, accusative, genitive, jussive | *emërore, kallëzore, gjinore, jusive* |
| heavy, light | *e rëndë, e lehtë* |
| ending, sign, prefix | *mbaresa, shenja, parashtesa* |
| vowel, long vowel, consonant | *zanorja, zanorja e gjatë, bashkëtingëllorja* |
| pronoun: attached, detached, hidden | *përemri: i bashkuar, i ndarë, i fshehur* |
| the separating pronoun | *përemri ndarës* |
| person | *veta* |
| pointing word; near, far | *fjala dëftore; afër, larg* |
| relative word, relative pronoun | *fjala lidhore, përemri lidhor* |
| the link (in a ṣilah) | *lidhësi* |
| the definite article الْ | *nyja shquese الْ* |
| sun letters, moon letters | *shkronjat diellore, shkronjat hënore* |

### Fragments and sentences

| English | Albanian |
|---|---|
| fragment | *togfjalëshi* |
| the owned word, the owner word | *fjala e zotëruar, fjala zotëruese* |
| described, description | *i përshkruari, përshkrimi* |
| pointer, pointed-to | *dëftori, i dëftuari* |
| particle of jarr, of naṣb | *pjesëza e jarr-it, e naṣb-it* |
| sentence; nominal, verbal | *fjalia; fjalia emërore, fjalia foljore* |
| semi-sentence | *gjysmëfjalia* |
| subject; information | *kryefjala; njoftimi* |
| doer; stand-in doer | *vepruesi; zëvendësuesi i vepruesit* |
| object | *kundrinori* |
| backbone | *shtylla* |
| position (of a sentence) | *pozicioni* |
| detail | *plotësimi* |
| time and place word, reason, companion, state, specifier, excepted | *fjala e kohës dhe e vendit, arsyeja, shoqëruesi, gjendja, sqaruesi, i përjashtuari* |
| emphasising verbal noun | *emri prejfoljor përforcues* |
| followers: description, emphasiser, substitute, joined word | *pasuesit: përshkrimi, përforcuesi, zëvendësimi, fjala e lidhur* |
| joining particle | *pjesëza lidhëse* |
| emphasis, emphatic nūn | *përforcimi, nūn-i përforcues* |
| negation, prohibition, question, wonder, oath | *mohimi, ndalimi, pyetja, habia, betimi* |
| condition, conditional sentence, answer | *kushti, fjalia kushtore, përgjigjja* |
| restriction | *kufizimi* |
| the vocative, the called noun | *thirrja, emri i thirrur* |
| the cancellers | *anuluesit* |
| referent | *referuesi* |

### Roots, patterns and verbs

| English | Albanian |
|---|---|
| root, root letters | *rrënja, shkronjat e rrënjës* |
| pattern, sub-pattern | *modeli, nënmodeli* |
| scale, to weigh, weight | *peshorja, peshoj, pesha* |
| family (I–X), verb family | *familja (I–X), familja e foljes* |
| form | *forma* |
| model verb | *folja shembull* |
| past, present, command | *e shkuara, e tashmja, urdhërorja* |
| active, passive | *veprore, pësore* |
| verbal noun | *emri prejfoljor* |
| doer noun; done-to noun; Doer, Done-to in tables | *emri i vepruesit; emri i pësuesit; Vepruesi, Pësuesi* |
| quality noun, intensive noun | *emri i cilësisë, emri i intensitetit* |
| comparative, superlative | *krahasorja, sipërorja* |
| noun of place, of time, of instrument | *emri i vendit, i kohës, i mjetit* |
| relational adjective | *mbiemri i përkatësisë* |
| transitive, intransitive | *kalimtare, jokalimtare* |
| bare, augmented (verb) | *e zhveshur, e shtuar* |
| weak letter; sound | *shkronja e dobët; e shëndoshë* |
| hamzated, doubled, assimilated, hollow, defective, doubly weak | *me hamzah, e dyfishuar, e asimiluar, e zbrazët, e mangët, dyfish e dobët* |
| sound change; to merge; to drop | *ndryshimi tingullor; shkrihet; bie* |

### Added while reviewing the books

| English | Albanian |
|---|---|
| in the place of rafʿ (naṣb, jarr, jazm) | *në vendin e rafʿ-it*, never *në vend të*, which means “instead of” |
| agreement, to agree | *përshtatja, përshtatet* |
| ṣilah sentence | *fjalia lidhëse* |
| maṣdar sentence; particle that forms a maṣdar | *fjalia-maṣdar; pjesëza që formon maṣdar* |
| joining hamzah | *hamzah lidhëse* |
| لَا of the whole kind | *لَا e gjithë llojit* |
| the five nouns | *pesë emrat* |
| noun with a shortened alif | *emër me alif të shkurtër* |
| incomplete verb, complete verb | *folje e paplotë, folje e plotë* |
| lightened | *e lehtësuar* |
| nūn of protection | *nūn-i mbrojtës* |
| emptied exception | *përjashtim i zbrazur* |
| verbs of becoming | *foljet e shndërrimit* |
| throat letter | *shkronjë e fytit* |
| parable | *shëmbëlltyrë* |

### Parts of a book

| English | Albanian |
|---|---|
| Book 2, Chapter 4 | *Libri 2, Kapitulli 4* (also *Librin, Librit, Kapitullin, Kapitullit*) |
| Chapters 4–5; Books 1 and 2 | *Kapitujt 4–5* (*Kapitujve*); *Librat 1 dhe 2* (*Librave*) |
| Before You Begin | *Para se të filloni* |
| Appendix, Afterword | *Shtojcë, Pasthënie* |
| Chapter summary | *Përmbledhja e kapitullit* |
| Reflection | *Reflektim* |
| Word, Meaning, Example, Note, Use, Effect | *Fjala, Kuptimi, Shembulli, Shënim, Përdorimi, Ndikimi* |
| glossary, reference table | *fjalorthi, tabela e referencës* |

## Written and translated by AI

AI wrote the books and AI translated them. No teacher has checked either. The app says both things wherever it shows the Albanian text (see `docs/CONTENT.md`).
