# content/translations (read-only)

Published translations of the meanings of the Quran, exactly as their publishers issued them.

| File | Publisher | Downloaded from | On |
|---|---|---|---|
| `english_saheeh.csv` | Noor International Center | [QuranEnc.com](https://quranenc.com/en/browse/english_saheeh), [version 1.1.2 as CSV](https://quranenc.com/downloads/csv/english_saheeh_v1.1.2-csv.1.csv) | 24 December 2026 |
| `albanian_rwwad.csv` | Rowwad Translation Center | [QuranEnc.com](https://quranenc.com/en/browse/albanian_rwwad), [version 1.0.5 as CSV](https://quranenc.com/downloads/csv/albanian_rwwad_v1.0.5-csv.1.csv) | 24 December 2026 |

**Do not edit these files**, by hand or with an AI agent, not even to correct a typing mistake or to change the line endings. QuranEnc allows a translation to be republished only without changes. `SHA256SUMS` records the checksums, and `npm run verify:quran` fails the build if anything changes. If you think a translation has a mistake, tell QuranEnc. The terms are in `docs/ATTRIBUTIONS.md`.

To store a newer version: replace the whole file with the new download, update its line in `SHA256SUMS` (`sha256sum content/translations/<file>`) and the table above, and the version on the landing page (`apps/web/src/messages/`) and in `scripts/books/translation.test.ts`. Then run `npm run verify:quran` and `npm test`. Read the diff before you commit it.

The files hold the whole Quran. The app gets only the sūrahs that it shows.
