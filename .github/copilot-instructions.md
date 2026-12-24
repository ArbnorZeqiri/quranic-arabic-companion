# Copilot instructions

Read [AGENTS.md](../AGENTS.md) before changing anything. It holds the full rules for this repository, and it wins if anything here differs.

The project is a study companion for Qurʾānic Arabic grammar: a Vue 3 and TypeScript app in `apps/web`, with its content in `content/`.

## Never

- Type, generate, re-vowel or "correct" Qurʾānic text anywhere, including tests and docs. It comes only from `content/quran/`, through `apps/web/src/lib/quran.ts`.
- Edit anything in `content/quran/`, including `SHA256SUMS`. If the text looks wrong, stop and open an issue; a human decides.
- Edit anything in `content/translations/`, or change the words of a published translation where the app shows it.
- Invent grammar analyses or tafsīr. Analyses come from `content/books/`. If something is missing, say so and open an issue.
- Add a dependency that the issue does not ask for.

If you can't open an issue yourself, describe the problem in the pull request so a human can open it.

## Always

- Use `<script setup lang="ts">`, strict TypeScript and scoped CSS with the custom properties from `apps/web/src/styles/main.css`.
- Use logical CSS properties (`margin-inline-start`, `padding-block`), never `left` or `right`.
- Put `lang="ar"` and `dir="rtl"` on Arabic elements. Use the `quran` class for āyāt and `ar` for other Arabic.
- Make every control work with the keyboard, with visible focus and a label.
- Do only what the issue asks, on its own branch, in one pull request.

## Before you finish

```bash
npm ci
npm run verify:quran
npm run typecheck
npm run build
```

All of them must pass. If `verify:quran` fails, undo the change that caused it. Never edit the text or the checksums to make it pass.
