# Agentic workflow

Claude Code is the lead agent. GitHub Copilot is a helper for well-scoped tasks. The owner decides, reviews and merges.

## Roles

| Who | Does |
|---|---|
| Owner | sets direction, approves plans, reviews and merges every PR |
| Claude Code (lead) | breaks features into plans and issues, implements most work, reviews all PRs, keeps docs current |
| Copilot coding agent | takes issues labelled `agent:copilot` that have a complete spec |
| Copilot in the editor | completions and quick edits while the owner codes |

## The loop

1. **Plan.** In Claude Code, run `/plan-feature <name>`. Claude writes a short plan and proposes issues.
2. **Approve.** The owner edits or approves the plan.
3. **Split the work.** Issues that touch Arabic content, the Quran pipeline or architecture are labelled `agent:claude`. Self-contained tasks with a complete spec are labelled `agent:copilot` and assigned to Copilot.
4. **Build.** Each issue becomes one branch and one PR.
5. **Review.** Claude reviews every PR, including Copilot's, against `AGENTS.md`, and uses the `arabic-content-reviewer` sub-agent when Arabic is involved. CI must be green. By default, GitHub holds the workflows on Copilot's PRs until someone with write access presses **Approve and run workflows**. Read the diff first, especially `.github/`, `scripts/` and any `package.json`, then approve the run.
6. **Merge.** The owner merges.

## Writing an agent-ready issue

Use `.github/ISSUE_TEMPLATE/agent-task.md`. A good issue has:

- **Goal:** one sentence, from the user's point of view.
- **Context:** the files involved and links to the relevant docs.
- **Spec:** props, data shapes, states (empty, loading, error), keyboard behaviour.
- **Acceptance criteria:** a checklist that a reviewer can tick off.
- **Out of scope:** what the agent must not touch.

A vague issue gives a vague PR. If an issue can't be written precisely, it isn't ready for an agent.

## Reviewing agent PRs

- Does it do only what the issue asked?
- Does `npm run build` pass, and did the author run it?
- Is any Arabic typed by hand? Is any Qurʾānic text not coming from `lib/quran.ts`?
- Are logical CSS properties used? Does it work at 390px wide and with the keyboard?
- Would you be able to maintain this code without the agent?

## Reviews on GitHub

`.github/workflows/claude-review.yml` reviews a pull request when it is opened and after each push. The review comes from `claude[bot]`, so the reviewer is not the author. It posts comments and a verdict. It isn't allowed to approve, push or merge, and the owner still merges.

It needs two things, set up once by the owner:

1. The [Claude GitHub App](https://github.com/apps/claude), installed on this repository only.
2. A repository secret named `CLAUDE_CODE_OAUTH_TOKEN`, made with `claude setup-token`. Reviews then count towards the owner's Claude subscription. The token lasts one year. After that, reviews stop until it is replaced.

What it doesn't cover:

- **Drafts, forks and runs started by a bot are skipped.** Forks don't receive the secret, and the action refuses bots. A Copilot pull request is reviewed when the owner marks it ready, but not after Copilot's own pushes, so review those in Claude Code, as in step 5.
- **It doesn't use the `arabic-content-reviewer` sub-agent.** Run that in Claude Code when Arabic is involved.
- **A pull request that changes this workflow may not be reviewed, even though its check passes.** Look for the verdict comment, not only the green check.
