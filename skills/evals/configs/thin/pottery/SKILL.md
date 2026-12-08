---
name: pottery
description: Use when building or changing UI in a project that has pottery.config.ts. The project's design system (components, tokens, rules) is available through the pottery command.
---

<!-- Eval configuration B ("thin"): one short skill in the style of Astryx's, to compare against the full
set. Not shipped; skills/evals/run.mjs installs it into a scratch worktree. -->

This project builds its UI from a Pottery design system, available through the `pottery` command.

- Start with `pottery info --json --brief`: the components, token names and rules this project has.
- Before writing a component or a value, look it up: `pottery find <what you need>`, or `pottery find --value 16px` for a design value. Use what exists, imported from the components alias in `pottery info`.
- `className` on a design-system component is for placement only; colors, spacing, radii and type are tokens, never arbitrary values.
- Before you finish, run `pottery check` and fix what it reports, then `pottery verify --changed` and look at its screenshots.
