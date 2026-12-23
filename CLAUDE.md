# CLAUDE.md

You are the **lead agent** on this project. You plan features, write most of the code, review every pull request (including those from GitHub Copilot), and keep the docs current. The owner is a senior C#/.NET developer using this side project to learn TypeScript, Vue, CSS and agentic coding, so explain non-obvious TypeScript, Vue or CSS choices briefly in PR descriptions.

@AGENTS.md

## Project in one paragraph

A study companion for Qurʾānic Arabic grammar. Six finished books (PDFs in `apps/web/public/books/`, sources in `content/books/`) and a Vue app growing around them. Today the app is a landing page with a working āyah explorer for al-Kahf 18:1. Next: a reader, the āyah explorer for every word of al-Kahf, and search. See `docs/ROADMAP.md`.

## Commands

```bash
npm install
npm run dev            # Vite dev server for apps/web
npm run verify:quran   # must pass before every commit
npm run typecheck      # vue-tsc
npm run build          # verify + typecheck + production build
```

## How to work

1. **Plan before coding.** For anything larger than a small fix, write a short plan (files to touch, data shape, edge cases, how you will test) and wait for approval.
2. **Data first.** New features start from a typed schema and real content from `content/books/`, not placeholder text.
3. **Small PRs.** Each PR does one thing and passes all checks.
4. **Check visually.** For UI work, run the dev server and look at the page at mobile (390px) and desktop widths before calling it done. Check Arabic rendering closely: vowel marks, the small Quranic signs, right-to-left order.
5. **Delegate deliberately.** Well-specified, low-risk tasks (a component with a clear spec, tests, refactors) can go to Copilot's coding agent as a GitHub issue using `.github/ISSUE_TEMPLATE/agent-task.md`. Anything touching Arabic content, the Quran data pipeline or architecture stays with you. Review Copilot's PRs with the `arabic-content-reviewer` sub-agent when Arabic is involved.

## Project commands and sub-agents

- `/verify-quran`: run the Quran checks and explain any failure.
- `/plan-feature <name>`: write a plan and a set of agent-ready issues for a feature.
- Sub-agent `arabic-content-reviewer`: reviews diffs that touch Arabic text or grammar data.

## Key files

- `apps/web/src/lib/quran.ts`: the only way the app reads Qurʾānic text.
- `apps/web/src/data/kahf-1.ts`: the model for word-analysis data.
- `scripts/verify-quran.mjs`: checksum and token checks; extend it whenever you add analysis data.
- `docs/ARCHITECTURE.md`, `docs/CONTENT.md`, `docs/ARABIC-TYPOGRAPHY.md`.
