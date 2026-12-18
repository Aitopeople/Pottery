---
name: pottery-shape
description: Use when a request in a Pottery project names a goal or a problem but leaves open what to build ("make returns easier", "operators spend too long on refunds"), or when the user asks for a brief or plan first. Turns it into a written brief (the job, a time budget, a breadboard, the states, what is not being done) and stops for the user's approval. Not for a request that already says what the person does and what results; build that directly.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Shape

> Decide what to build before how it looks: a brief in words, the agreed constraints, and the things we will not do.

For an open request to deliver a working screen, start `pottery-flow` when available and write this brief at its shape stage. The brief is the first decision point. Nothing is built before a person approves it. `pottery-states` starts from its list of states. A request concrete enough to build needs no brief (S6).

## Inputs

- The request, in the user's words.
- Screens it touches, if any exist (pages under `preview.pages`, components in `config.components.dir`).
- Known constraints: deadline, platforms, languages, data that exists or does not.

## Rules

- Base panel layouts on available width. Pair Grid container with GridItem containerSpan and decide whether adjacent cards should stretch.

- **S1** Describe places, actions and outcomes in words. Keep explicit design choices as constraints. Leave open choices for variants or build.
- **S2** Respect a stated time budget. If the job does not fit, identify the trade-off and ask before cutting a requested outcome. With no agreed limit, preserve the requested scope and label estimates as assumptions. Record one working task and the local choices it depends on before changing an existing screen. Keep its vocabulary and authority boundaries.
- **S3** "Not doing" lists at least one thing, and always the dark patterns: no consent or promotion sheet on entry, no screen without a way out or a way to decline, no fake or duplicate buttons.
- **S4** Derive the breadboard from the task. For each affordance name the component or composition under `pottery` P1, or write "none". Record any requested template as a constraint under `pottery-build` B5.
- **S5** Show the brief and ask for approval of the whole draft separately from its open questions. If the reply only settles a detail, even one you recommended, update the affected actor, actions, outcomes and exclusions. Remove settled questions, show the revised `status: draft` and stop for approval before making variants or editing the product. Mark it `approved` when the user accepts the brief or explicitly asks to proceed with it.
- **S6** A named action, object and result can go straight to build within the current workflow. First resolve any missing business facts under `pottery-build` B6. A concrete request can still need independent review. Shape an open goal, competing solutions, work spanning several screens or flows, or a requested brief.
- **S7** Write the observable constraint alongside the task. For reading, decide what must remain in order. For comparison, name the values that must share a line. For an action, specify which item changes and where the person returns. Use the caller's words. Only ask if the answer changes the task.
- **S8** For an immersive section identify what motion explains, what remains without it and where the person can pause or skip it. Keep the task possible with the poster alone.

## Steps

1. **Open or not.** Check S6 first. If the request is concrete, stop using this skill and build.
2. **Job.** Restate the request as a job: when (situation), I want to (motivation), so I can (outcome). Ask when the situation or the outcome is not clear; do not invent them.
3. **Context.** Who does this, how often, on which device and input, in which languages.
4. **Existing.** Inspect the affected screens. Note available, installed and missing parts under S4.
5. **Breadboard.** List the places, the affordances in each, and where each leads, in words (S4).
6. **Budget and cuts.** Record the time budget and any agreed cuts (S2). Write the cuts and the dark patterns under Not doing (S3).
7. **States.** Seed the list of states the screen must handle: empty (first use and no results), loading, errors, long or missing data, success.
8. **Done means.** Write outcomes someone can observe, not features.
9. **Write and stop.** Fill [the template](references/brief-template.md) at `.pottery/work/<task>/brief.md`. When more than one way to surface or complete the same action would fit the job, name the design question and the trade-off for the user. Show the brief and wait (S5). When the user wants the working screen, resume `pottery-flow` if available. Carry any open design question into `pottery-variants` after approval. A request limited to the brief ends with the brief.

## Done when

- `.pottery/work/<task>/brief.md` exists with every section filled in, or marked as an open question.
- Not doing has at least one item and the dark-pattern line.
- Every affordance names a component or "none".
- The user has seen it. It is `approved` only when they said so.

## Before you finish

| Look for | Fix |
| --- | --- |
| A layout sketch standing in for a task | Describe the actions and keep the user’s constraints (S1) |
| "Should take about…" with no budget, or a budget that grew | Separate estimates, agreed limits and approved cuts (S2) |
| An empty Not doing, or one without the dark-pattern line | Add them (S3) |
| An affordance with no component and no "none" | Apply P1 and write the result (S4) |
| A breadboard copied from a page example | Keep only places and actions grounded in the job (S4) |
| Work started on a screen while the brief says `draft` | Stop, and ask for approval (S5) |
| A brief written for a request that already said what to build, and nothing built | Build it, and list the assumptions in the report (S6) |
| A brief says only “align the cards” | State what must align when one title wraps and what may flow independently (S7) |
