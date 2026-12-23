# content/quran (read-only)

`18-al-kahf.json` is an unmodified copy of `dist/chapters/18.json` from the npm package `quran-json@3.1.2`: the King Fahd Complex Uthmani text, riwāyah of Ḥafṣ, via QuranEnc (CC BY-SA 4.0). See `docs/ATTRIBUTIONS.md`.

**Do not edit these files**, by hand or with an AI agent. `SHA256SUMS` records their checksums, and `npm run verify:quran` fails the build if anything changes. If you think the text has an error, open an issue with the āyah and a reference to the printed muṣḥaf.

To add another sūrah: copy its file from the same package version unchanged, add its line to `SHA256SUMS` (`sha256sum content/quran/<file> >> content/quran/SHA256SUMS`), and add a count check to `scripts/verify-quran.mjs`.
