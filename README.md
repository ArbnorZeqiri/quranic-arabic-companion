# Qur’anic Arabic Companion

Learn the grammar of the Qurʾān one word at a time. The project has two parts:

1. **Six books** of Qurʾānic Arabic grammar, from the three kinds of words to irregular verbs. Each book ends with a stretch of Sūrat al-Kahf analysed using only what that book has taught, so the six books cover all 110 āyāt. The PDFs are in `apps/web/public/books/` and their sources in `content/books/`. AI wrote the books, and [no Arabic teacher has checked them yet](docs/CONTENT.md#written-by-ai-not-checked-by-a-teacher).
2. **An app** built around the books: a reader, an āyah explorer (what the books say about each āyah of al-Kahf, word by word where they analyse the words), practice drills and flashcards, soon also in Albanian. Later perhaps accounts and a grounded tutor.

## Status

| Part | State |
|---|---|
| Books 1–6 (PDF) | Done |
| Landing page with a working āyah explorer for al-Kahf 18:1 | Done |
| Reader for all six books | Done |
| A page for every āyah of al-Kahf | Done |
| Reference tables and glossary | Done |
| Remembers your place; text sizes and dark mode | Done |
| Works without a connection | Done |
| Search in Arabic, by root and in English | Done |
| Drills on the words of al-Kahf | Done |
| Flashcards that come back when you need them | Done |
| Daily goal and days in a row | Done |
| Albanian: interface, books, āyah pages, drills and search | In progress |
| Accounts, sync, tutor (NestJS API) | Later, not planned now |

## Stack

- **Web:** Vue 3.5 with `<script setup>`, TypeScript, Vite. No UI framework: hand-written CSS is part of the learning goal.
- **API (later, not planned now):** NestJS, PostgreSQL, Prisma. See `apps/api/README.md`.
- **Content:** Markdown book sources and typed JSON, validated in CI.
- **Hosting:** GitHub Pages via GitHub Actions.

## Getting started

```bash
nvm use            # Node 22.18+
npm install
npm run dev        # http://localhost:5173
npm test           # tests the book converter and the reader
npm run print      # makes the PDFs again (needs Chrome or Edge)
npm run build      # verifies the Quran text, tests, type-checks and builds
```

## Repository layout

```
apps/
  web/              Vue app: reader, āyah pages, reference tables, search
  api/              NestJS API (an idea for later)
content/
  quran/            Verified Quran text. Read-only. See content/quran/README.md
  translations/     Published translations. Read-only. See content/translations/README.md
  books/            Markdown sources of the six books
docs/               Architecture, roadmap, content rules, agent workflow
scripts/            the Quran check and the book converter
.claude/            Claude Code commands and sub-agents
.github/            CI, Pages deploy, Copilot instructions, templates
```

## Working with AI agents

Claude Code is the lead agent: it plans, implements and reviews. GitHub Copilot takes small, well-specified issues. The rules every agent follows are in [AGENTS.md](AGENTS.md); the workflow is in [docs/AGENTIC-WORKFLOW.md](docs/AGENTIC-WORKFLOW.md).

The one rule that never bends: **no agent writes, edits or "fixes" Qurʾānic text.** It comes only from `content/quran/`, and `npm run verify:quran` fails the build if it changes.

## Sources and licences

See [docs/ATTRIBUTIONS.md](docs/ATTRIBUTIONS.md). In short: the Qurʾān text is the King Fahd Complex Uthmani text via QuranEnc (redistributed in the `quran-json` package under CC BY-SA 4.0); the fonts are under the SIL Open Font License.

A licence for the code and the books has not been chosen yet.
