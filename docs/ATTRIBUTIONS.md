# Attributions

## Qurʾān text

The Uthmani text of the Qurʾān (riwāyah of Ḥafṣ) as published by the King Fahd Complex for the Printing of the Holy Qurʾān, obtained from The Noble Qurʾān Encyclopedia (https://quranenc.com) through the npm package **quran-json** 3.1.2 by Risan Bagja Pradana (https://github.com/risan/quran-json/tree/v3.1.2), which is distributed under the **Creative Commons Attribution-ShareAlike 4.0** licence. The text in `content/quran/` is an unmodified copy.

Terms as read on 23 December 2026:

- **quran-json 3.1.2:** the licence file and README say CC BY-SA 4.0, and the npm package metadata says CC BY 4.0. We follow the stricter one, CC BY-SA 4.0, which the project's current `main` branch also states in its `package.json`.
- **QuranEnc** (https://quranenc.com/en/home/about) allows its **translations** to be republished if the content is not changed, the publisher and the source (QuranEnc.com) are named, the version is given, notes are reported to them, the copy is kept up to date, and no inappropriate advertisements are shown with it. No separate terms for the Arabic text were found. We name and link QuranEnc.com and keep the stored text unchanged, but it is not their latest version (see below).
- **King Fahd Complex:** its page on the digital muṣḥaf (https://qurancomplex.gov.sa/mushaf-printing, in Arabic, in the section on usage rights) allows free use, including on websites and in software. This covers vector drawings of the pages, not a digital text like ours. No terms for the text were found. The page also notes Saudi rules on printing and importing muṣḥafs.

On the same day, all 3,468 āyāt of the 51 stored sūrahs were compared with the text QuranEnc serves:

- 2,735 are identical.
- 731 differ only in spacing. QuranEnc has since removed joining strokes (tatweel, U+0640) and added no-break spaces.
- 2 differ in a sign: how the hamza is written in 2:72, where our copy also has a thin space inside the word (issue 10), and the sign for the tilted vowel (imālah) in 11:41. The books don't quote either āyah. Our copies stay as published in quran-json.

The 50 sūrahs that the books quote were added on that day, under these terms. Check them again before adding more sūrahs or any use that isn't free. The Tanzil Uthmani text (https://tanzil.net) is an alternative: it may be copied verbatim with attribution and a link to tanzil.net.

The stored files also contain an English transliteration of each āyah, which quran-json 3.1.2 took from Tanzil (https://tanzil.net/trans/en.transliteration). Tanzil offers it for non-commercial purposes only. The app doesn't use it, and the build leaves it out.

## Translations

The English translation issued by the **Noor International Center**, version 1.1.2, from The Noble Qurʾān Encyclopedia (https://quranenc.com/en/browse/english_saheeh). `content/translations/english_saheeh.csv` is QuranEnc's own file, unchanged, downloaded on 24 December 2026. On that day its text of al-Kahf was the same as the text that QuranEnc's API serves.

The Albanian translation issued by the **Rowwad Translation Center**, version 1.0.5, from the same encyclopedia (https://quranenc.com/en/browse/albanian_rwwad). QuranEnc describes it as “translated by the team of Rowwad Translation Center, in cooperation with the Rabwah Dawah Association, the Islamic Content Service Association in Languages, and the IslamHouse.com website”. `content/translations/albanian_rwwad.csv` is QuranEnc's own file, unchanged, downloaded on 24 December 2026.

Terms for both, as read on the same day at https://quranenc.com/en/home. The translation may be downloaded and republished if:

- nothing is changed, added or left out
- the publisher and the source (QuranEnc.com) are clearly named, with the version number
- QuranEnc is told about any note on the translation
- the copy is updated to the latest version
- no inappropriate advertisements are shown with it

## Recitation

Recordings of single āyāt by **Mishari Rashid al-ʿAfasy** from the **Quran Foundation** (https://quran.foundation), which runs Quran.com. The app plays them from the Foundation's server and keeps no copy.

Terms as read on 24 December 2026, dated 20 November 2026 (https://api-docs.quran.foundation/legal/developer-terms/, “Direct audio URLs”). Recordings may be played directly from the Foundation's servers if:

- the Foundation and the reciter are credited
- downloaded files are kept for a week at most, or are downloads that a reader asked for, under more conditions
- the files are not put on another server

This app doesn't use the Foundation's API, only the addresses of the recordings. The terms count these recordings as the Foundation's content all the same, and don't make clear whether two more duties apply to an app that only plays them:

- public terms of use, and a public privacy policy that covers all of the Foundation's own requirements for one (section 3.2); the short page at `/privacy` doesn't cover all of them
- for a website “built from” the Foundation's content: the content must be obtained and refreshed through its Content Sync API at least every seven days (section 2.2)

## Fonts

- **Amiri** and **Amiri Quran** by Khaled Hosny, SIL Open Font License 1.1.
- **Literata** by TypeTogether for Google, SIL Open Font License 1.1.

The woff2 files in `apps/web/public/fonts/` are subsets of the originals from the Google Fonts repository. The four in `apps/web/print/fonts/`, for the PDFs, are made from them with fontTools and have a fixed weight and size.

## Flashcards

`apps/web/src/lib/fsrs.ts` follows **FSRS-6**, an open method for spaced repetition by the Open Spaced Repetition project. The formulas, the default weights and the test values come from its reference implementation py-fsrs (https://github.com/open-spaced-repetition/py-fsrs), MIT licence. The code itself is our own.

## The books

The English meanings of āyāt in the six books (`content/books/` and `apps/web/public/books/`) are plain renderings written by AI for the grammar, not a published translation.
