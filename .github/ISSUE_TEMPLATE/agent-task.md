---
name: Agent task
about: A small, fully specified task for Claude Code or Copilot
title: ''
labels: ''
assignees: ''
---

<!--
Add one label:
- agent:claude   Arabic content, the Quran data pipeline or architecture
- agent:copilot  a self-contained task with a complete spec

If a section can't be filled in precisely, the task isn't ready for an agent.
See docs/AGENTIC-WORKFLOW.md.
-->

## Goal

<!-- One sentence, from the user's point of view. -->

## Context

<!-- The files involved, and links to the relevant docs. -->

## Spec

<!-- Props, data shapes, states (empty, loading, error) and keyboard behaviour. -->

## Acceptance criteria

- [ ] <!-- Something a reviewer can check -->
- [ ] Works at 390px and desktop widths, and with the keyboard
- [ ] `npm run verify:quran`, `npm run typecheck` and `npm run build` pass

## Out of scope

<!-- What the agent must not touch. -->

- `content/quran/`
