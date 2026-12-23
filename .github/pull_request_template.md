## What changed and why

<!-- Describe the change only. Explain any TypeScript, Vue or CSS choice that isn't obvious. Link the issue if there is one. -->

## How it was tested

<!-- Commands you ran, pages you looked at, browsers and widths. -->

## Checklist

- [ ] Does one thing, and only what the issue or plan asked for
- [ ] `npm run verify:quran`, `npm run typecheck` and `npm run build` pass
- [ ] `content/quran/` is unchanged, including `SHA256SUMS`, or only adds a sūrah as its README describes
- [ ] Docs updated if behaviour or structure changed

If the UI changed:

- [ ] Checked at 390px and desktop widths, and with the keyboard
- [ ] Logical CSS properties only

If Arabic is involved:

- [ ] No Qurʾānic text typed by hand; āyāt come from `lib/quran.ts`
- [ ] Other Arabic has full vowel marks, and analyses come from `content/books/`
- [ ] New word-analysis files are registered in `scripts/verify-quran.mjs`
- [ ] Reviewer: ran the `arabic-content-reviewer` sub-agent
