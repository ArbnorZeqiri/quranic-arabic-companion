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
