# API (later, not planned now)

The app works without a server, and the owner decided on 24 December 2026 to keep it that way for now: see “Later” in the [roadmap](../../docs/ROADMAP.md). This page keeps the ideas for the day when that changes.

## Planned stack

- NestJS with TypeScript (strict)
- PostgreSQL with Prisma
- Deployed separately from the static web app

## Planned modules

| Module | Purpose |
|---|---|
| `auth` | accounts (email link or OAuth) |
| `progress` | sync reading progress, drill results and flashcard schedules across devices |
| `reviews` | error reports and the draft → reviewed → published workflow |
| `tutor` | answers questions using only passages from `content/books/`, cites chapters, labels answers as AI, declines tafsīr and rulings |

## Rules

Everything in `AGENTS.md` applies here too. In particular the API never stores its own copy of Qurʾānic text: it reads from `content/quran/` (or a database seeded from it and checked against `SHA256SUMS`). Model API keys stay on the server and in environment variables, never in the repository.

To start it: `npx @nestjs/cli new apps/api --package-manager npm --strict`, then add it to the root workspaces and to CI.
