---
name: pottery-shape
description: Use when a request in a Pottery project names a goal or a problem but leaves open what to build ("make returns easier", "operators spend too long on refunds"), or when the user asks for a brief or plan first. Turns it into a written brief (the job, a time budget, a breadboard, the states, what is not being done) and stops for the user's approval. Not for a request that already says what the person does and what results; build that directly.
metadata:
  pottery-kind: procedure
  pottery-info-schema: 1
---

# Shape

> Decide what to build before how it looks: a brief in words, a fixed time budget, and the things we will not do.

For an open request to deliver a working screen, start `pottery-flow` when available and write this brief at its shape stage. The brief is the first decision point. Nothing is built before a person approves it. `pottery-states` starts from its list of states. A request concrete enough to build needs no brief (S6).

## Inputs

- The request, in the user's words.
- Screens it touches, if any exist (pages under `preview.pages`, components in `config.components.dir`).
- Known constraints: deadline, platforms, languages, data that exists or does not.

## Rules

- **S1** A brief is words, not pixels. It names places, actions and outcomes; it does not choose colors, sizes or layouts, which come from the design system when the screen is built.
- **S2** Fix the time budget and cut scope to fit it. When the job does not fit, say what is cut, not that the budget grows.
- **S3** "Not doing" lists at least one thing, and always the dark patterns: no consent or promotion sheet on entry, no screen without a way out or a way to decline, no fake or duplicate buttons.
- **S4** Every affordance in the breadboard names the component that will carry it (`pottery find`), or says "none" so the gap is visible before building. The structure comes from the job, not from a template's name: the places and affordances are what the person has to do, and a template is picked later to fit them.
- **S5** Show the brief and ask for approval of the whole draft separately from its open questions. If the reply only settles a detail, even one you recommended, update the affected actor, actions, outcomes and exclusions. Remove settled questions, show the revised `status: draft` and stop for approval before making variants or editing the product. Mark it `approved` when the user accepts the brief or explicitly asks to proceed with it.
- **S6** Shape only what is open. A request that says what the person does, on what, and what results ("let the operator refund any order: choose amount and reason, confirm first") is built directly with `pottery-build`; the assumptions it makes go in its report, not in a brief that waits. Shape when the request states a goal but not the action, when several different solutions fit, when it spans several screens or flows, or when the user asks for a brief.

## Steps

1. **Open or not.** Check S6 first. If the request is concrete, stop using this skill and build.
2. **Job.** Restate the request as a job: when (situation), I want to (motivation), so I can (outcome). Ask when the situation or the outcome is not clear; do not invent them.
3. **Context.** Who does this, how often, on which device and input, in which languages.
4. **Existing.** Look at the screens it touches and run `pottery find <need>` for each part it needs. Note what exists, what is installed and what is missing.
5. **Breadboard.** List the places, the affordances in each, and where each leads, in words (S4).
6. **Budget and cuts.** Set the time budget and cut what does not fit (S2). Write the cuts and the dark patterns under Not doing (S3).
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
| Colors, pixel sizes, fonts or a layout sketch in the brief | Remove them; describe places and actions (S1) |
| "Should take about…" with no budget, or a budget that grew | A fixed budget and the cuts that fit it (S2) |
| An empty Not doing, or one without the dark-pattern line | Add them (S3) |
| An affordance with no component and no "none" | Run `pottery find` and write the result (S4) |
| A breadboard laid out as a template ("a dashboard with KPI cards", `list-page`) instead of places and actions from the job | Write it again from the job; the template is picked later to fit it (S4) |
| Work started on a screen while the brief says `draft` | Stop, and ask for approval (S5) |
| A brief written for a request that already said what to build, and nothing built | Build it, and list the assumptions in the report (S6) |
