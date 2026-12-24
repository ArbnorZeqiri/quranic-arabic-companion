# API (planned)

The backend arrives in Stage 3 of the [roadmap](../../docs/ROADMAP.md), for accounts and progress sync. An account is optional: without one, the app stays fully static.

## Planned stack

- NestJS with TypeScript (strict)
- PostgreSQL at [Neon](https://neon.com), with Prisma 7 and Neon's driver (`@prisma/adapter-neon`). The app uses the pooled connection, and migrations the direct one ([guide](https://neon.com/docs/guides/prisma))
- Deployed on [Vercel](https://vercel.com/docs/frameworks/backend/nestjs), which finds `src/main.ts` and runs the whole app as one function. So nothing may rely on memory or files that stay between two requests
- Separate from the static web app on GitHub Pages, so the API has to allow requests from that address

## Planned modules

| Module | Purpose |
|---|---|
| `auth` | accounts: sign in with Google or with a link by email, see [ACCOUNTS.md](../../docs/ACCOUNTS.md) |
| `progress` | sync reading progress, drill results and flashcard schedules across devices |
| `reviews` (later) | error reports and the draft → reviewed → published workflow |
| `tutor` (later) | answers questions using only passages from `content/books/`, cites chapters, labels answers as AI, declines tafsīr and rulings |

## Rules

Everything in `AGENTS.md` applies here too. In particular the API never stores its own copy of Qurʾānic text: it reads from `content/quran/` (or a database seeded from it and checked against `SHA256SUMS`). Model API keys stay on the server and in environment variables, never in the repository.

To start it: `npx @nestjs/cli new apps/api --package-manager npm --strict`, then add it to the root workspaces and to CI.
