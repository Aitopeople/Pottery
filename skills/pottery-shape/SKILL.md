---
name: pottery-shape
description: Use when a request in a Pottery project is a problem or a feature rather than a finished design ("make returns easier", "add a refund flow"), before anything is built. Turns it into a written brief (the job, a time budget, a breadboard, the states, what is not being done) and stops for the user's approval.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Shape

> Decide what to build before how it looks: a brief in words, a fixed time budget, and the things we will not do.

The brief is the first decision point: nothing is built until a person approves it. `pottery-build` takes only an approved brief; `pottery-states` starts from its list of states.

## Inputs

- The request, in the user's words.
- Screens it touches, if any exist (pages under `preview.pages`, components in `config.components.dir`).
- Known constraints: deadline, platforms, languages, data that exists or does not.

## Rules

- **S1** A brief is words, not pixels. It names places, actions and outcomes; it does not choose colors, sizes or layouts, which come from the design system when the screen is built.
- **S2** Fix the time budget and cut scope to fit it. When the job does not fit, say what is cut, not that the budget grows.
- **S3** "Not doing" lists at least one thing, and always the dark patterns: no consent or promotion sheet on entry, no screen without a way out or a way to decline, no fake or duplicate buttons.
- **S4** Every affordance in the breadboard names the component that will carry it (`pottery find`), or says "none" so the gap is visible before building.
- **S5** Stop after writing the brief. It stays `status: draft` until the user approves it; only then does it become `approved` and work moves on.

## Steps

1. **Job.** Restate the request as a job: when (situation), I want to (motivation), so I can (outcome). Ask when the situation or the outcome is not clear; do not invent them.
2. **Context.** Who does this, how often, on which device and input, in which languages.
3. **Existing.** Look at the screens it touches and run `pottery find <need>` for each part it needs. Note what exists, what is installed and what is missing.
4. **Breadboard.** List the places, the affordances in each, and where each leads, in words (S4).
5. **Budget and cuts.** Set the time budget and cut what does not fit (S2). Write the cuts and the dark patterns under Not doing (S3).
6. **States.** Seed the list of states the screen must handle: empty (first use and no results), loading, errors, long or missing data, success.
7. **Done means.** Write outcomes someone can observe, not features.
8. **Write and stop.** Copy [the template](references/brief-template.md) to `.pottery/work/<task>/brief.md`, fill it in, show it to the user with the open questions, and wait (S5).

## Done when

- `.pottery/work/<task>/brief.md` exists with every section filled in, or marked as an open question.
- Not doing has at least one item and the dark-pattern line.
- Every affordance names a component or "none".
- The user has seen it. It is `approved` only when they said so.

## Before you finish

| Look for | Fix |
| --- | --- |
| Colors, pixel sizes, fonts or a layout sketch in the brief | Remove them; describe places and actions (S1) |
| "Should take about…" with no budget, or a budget that grew | A fixed budget and the cuts that fit it (S2) |
| An empty Not doing, or one without the dark-pattern line | Add them (S3) |
| An affordance with no component and no "none" | Run `pottery find` and write the result (S4) |
| Work started on a screen while the brief says `draft` | Stop, and ask for approval (S5) |
